import 'dart:convert';

import 'package:http/http.dart' as http;

class GitHubDeviceAuthorization {
  const GitHubDeviceAuthorization({
    required this.deviceCode,
    required this.userCode,
    required this.verificationUri,
    required this.expiresIn,
    required this.interval,
  });

  final String deviceCode;
  final String userCode;
  final Uri verificationUri;
  final int expiresIn;
  final int interval;

  factory GitHubDeviceAuthorization.fromJson(Map<String, dynamic> json) {
    final deviceCode = json['device_code'];
    final userCode = json['user_code'];
    final verificationUri = Uri.tryParse(
      json['verification_uri'] as String? ?? '',
    );
    final expiresIn = json['expires_in'];
    final interval = json['interval'];
    if (deviceCode is! String ||
        deviceCode.isEmpty ||
        userCode is! String ||
        verificationUri == null ||
        verificationUri.host != 'github.com' ||
        expiresIn is! num ||
        interval is! num) {
      throw const GitHubAuthException(
        'GitHub returned an invalid device authorization response.',
      );
    }
    return GitHubDeviceAuthorization(
      deviceCode: deviceCode,
      userCode: userCode,
      verificationUri: verificationUri,
      expiresIn: expiresIn.toInt(),
      interval: interval.toInt(),
    );
  }
}

class GitHubProfile {
  const GitHubProfile({
    required this.login,
    required this.name,
    required this.avatarUrl,
    required this.htmlUrl,
    required this.bio,
    required this.publicRepos,
    required this.followers,
  });

  final String login;
  final String name;
  final String avatarUrl;
  final String htmlUrl;
  final String bio;
  final int publicRepos;
  final int followers;

  factory GitHubProfile.fromJson(Map<String, dynamic> json) {
    final login = json['login'];
    if (login is! String || login.isEmpty) {
      throw const GitHubAuthException('GitHub returned an invalid profile.');
    }
    return GitHubProfile(
      login: login,
      name: json['name'] as String? ?? login,
      avatarUrl: json['avatar_url'] as String? ?? '',
      htmlUrl: json['html_url'] as String? ?? 'https://github.com/$login',
      bio: json['bio'] as String? ?? '',
      publicRepos: _toInt(json['public_repos']),
      followers: _toInt(json['followers']),
    );
  }

  static int _toInt(dynamic value) =>
      value is num ? value.toInt() : int.tryParse('$value') ?? 0;
}

class GitHubAuthException implements Exception {
  const GitHubAuthException(this.message);

  final String message;

  @override
  String toString() => message;
}

class GitHubAuthService {
  GitHubAuthService({http.Client? client}) : _client = client ?? http.Client();

  final http.Client _client;

  Future<GitHubDeviceAuthorization> startDeviceAuthorization(
    String clientId,
  ) async {
    final response = await _postForm(
      Uri.https('github.com', '/login/device/code'),
      {'client_id': clientId.trim(), 'scope': 'read:user'},
    );
    return GitHubDeviceAuthorization.fromJson(response);
  }

  Future<String?> pollForAccessToken({
    required String clientId,
    required GitHubDeviceAuthorization authorization,
    required bool Function() isCancelled,
    required void Function(String message) onStatus,
  }) async {
    final expiresAt = DateTime.now().add(
      Duration(seconds: authorization.expiresIn),
    );
    var interval = authorization.interval < 1 ? 5 : authorization.interval;

    while (DateTime.now().isBefore(expiresAt)) {
      await Future<void>.delayed(Duration(seconds: interval));
      if (isCancelled()) return null;

      final response = await _postForm(
        Uri.https('github.com', '/login/oauth/access_token'),
        {
          'client_id': clientId.trim(),
          'device_code': authorization.deviceCode,
          'grant_type': 'urn:ietf:params:oauth:grant-type:device_code',
        },
      );
      final accessToken = response['access_token'];
      if (accessToken is String && accessToken.isNotEmpty) {
        return accessToken;
      }

      switch (response['error']) {
        case 'authorization_pending':
          onStatus('Waiting for GitHub authorization...');
          break;
        case 'slow_down':
          interval += 5;
          onStatus('GitHub asked us to slow down. Keep this screen open...');
          break;
        case 'expired_token':
          throw const GitHubAuthException(
            'The sign-in code expired. Please try again.',
          );
        case 'access_denied':
          throw const GitHubAuthException(
            'GitHub sign-in was denied. You can try again.',
          );
        default:
          final error =
              response['error_description'] as String? ??
              response['error'] as String?;
          throw GitHubAuthException(
            error ?? 'GitHub could not complete sign-in.',
          );
      }
    }

    throw const GitHubAuthException(
      'The sign-in code expired. Please try again.',
    );
  }

  Future<GitHubProfile> fetchProfile(String accessToken) async {
    final response = await _client
        .get(
          Uri.https('api.github.com', '/user'),
          headers: {
            'Accept': 'application/vnd.github+json',
            'Authorization': 'Bearer $accessToken',
            'X-GitHub-Api-Version': '2022-11-28',
            'User-Agent': 'FirstPR-Mobile/1.0',
          },
        )
        .timeout(const Duration(seconds: 20));
    final body = _decode(response);
    if (response.statusCode != 200) {
      throw GitHubAuthException(_errorMessage(body, response.statusCode));
    }
    return GitHubProfile.fromJson(body);
  }

  Future<Map<String, dynamic>> _postForm(
    Uri uri,
    Map<String, String> values,
  ) async {
    final response = await _client
        .post(
          uri,
          headers: const {
            'Accept': 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'FirstPR-Mobile/1.0',
          },
          body: values,
        )
        .timeout(const Duration(seconds: 20));
    final body = _decode(response);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw GitHubAuthException(_errorMessage(body, response.statusCode));
    }
    return body;
  }

  Map<String, dynamic> _decode(http.Response response) {
    dynamic payload;
    try {
      payload = jsonDecode(response.body);
    } on FormatException {
      throw const GitHubAuthException('GitHub returned an invalid response.');
    }
    if (payload is! Map<String, dynamic>) {
      throw const GitHubAuthException('GitHub returned an invalid response.');
    }
    return payload;
  }

  String _errorMessage(Map<String, dynamic> body, int statusCode) {
    final message =
        body['error_description'] as String? ?? body['message'] as String?;
    return message ?? 'GitHub request failed (HTTP $statusCode).';
  }

  void close() => _client.close();
}
