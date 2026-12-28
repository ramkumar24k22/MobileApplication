import 'package:firstpr_mobile/services/github_auth_service.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('parses GitHub device authorization response', () {
    final authorization = GitHubDeviceAuthorization.fromJson({
      'device_code': 'private-device-code',
      'user_code': 'ABCD-EFGH',
      'verification_uri': 'https://github.com/login/device',
      'expires_in': 900,
      'interval': 5,
    });

    expect(authorization.userCode, 'ABCD-EFGH');
    expect(authorization.verificationUri.host, 'github.com');
    expect(authorization.expiresIn, 900);
  });

  test('rejects a device verification URL outside GitHub', () {
    expect(
      () => GitHubDeviceAuthorization.fromJson({
        'device_code': 'device-code',
        'user_code': 'ABCD-EFGH',
        'verification_uri': 'https://attacker.example/device',
        'expires_in': 900,
        'interval': 5,
      }),
      throwsA(isA<GitHubAuthException>()),
    );
  });

  test('parses GitHub profile and uses the login when name is missing', () {
    final profile = GitHubProfile.fromJson({
      'login': 'octocat',
      'avatar_url': 'https://avatars.githubusercontent.com/u/1',
      'html_url': 'https://github.com/octocat',
      'public_repos': 8,
      'followers': 12,
    });

    expect(profile.name, 'octocat');
    expect(profile.publicRepos, 8);
    expect(profile.followers, 12);
  });
}
