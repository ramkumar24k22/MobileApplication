import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/issue.dart';

class ApiException implements Exception {
  const ApiException(this.message);

  final String message;
}

class ApiClient {
  ApiClient(String baseUrl)
    : _baseUri = Uri.parse(
        baseUrl.endsWith('/')
            ? baseUrl.substring(0, baseUrl.length - 1)
            : baseUrl,
      );

  final Uri _baseUri;

  Future<Map<String, dynamic>> _get(
    String path, [
    Map<String, String> query = const {},
  ]) async {
    final uri = _baseUri.replace(
      path: '${_baseUri.path}$path',
      queryParameters: query.isEmpty ? null : query,
    );
    http.Response response;
    try {
      response = await http
          .get(uri, headers: const {'Accept': 'application/json'})
          .timeout(const Duration(seconds: 20));
    } on Exception {
      throw ApiException(
        'Could not connect to the FirstPR API. Check the URL and your connection.',
      );
    }

    dynamic payload;
    try {
      payload = jsonDecode(response.body);
    } on FormatException {
      throw ApiException('The API returned an invalid response.');
    }
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final message = payload is Map<String, dynamic>
          ? payload['error'] as String? ??
                'Request failed (${response.statusCode}).'
          : 'Request failed (${response.statusCode}).';
      throw ApiException(message);
    }
    if (payload is! Map<String, dynamic>) {
      throw const ApiException('The API response has an unexpected format.');
    }
    return payload;
  }

  Future<List<Issue>> fetchIssues({
    String query = '',
    List<String> labels = const ['good first issue', 'help wanted'],
    List<String> languages = const [],
    String sort = 'newest',
    int page = 1,
    int perPage = 12,
  }) async {
    final result = await _get('/api/issues', {
      if (query.trim().isNotEmpty) 'q': query.trim(),
      if (labels.isNotEmpty) 'labels': labels.join(','),
      if (languages.isNotEmpty) 'languages': languages.join(','),
      'state': 'open',
      'sort': sort,
      'page': '$page',
      'perPage': '$perPage',
    });
    final items = result['items'];
    if (items is! List) {
      throw const ApiException('The API returned an invalid issue list.');
    }
    return items.whereType<Map<String, dynamic>>().map(Issue.fromJson).toList();
  }

  Future<Map<String, dynamic>> fetchStats() => _get('/api/issues/stats');
}
