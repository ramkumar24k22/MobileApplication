import 'package:firstpr_mobile/screens/profile_page.dart';
import 'package:firstpr_mobile/services/github_auth_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('shows account details and the sign-out action', (tester) async {
    var signedOut = false;
    const profile = GitHubProfile(
      login: 'octocat',
      name: 'The Octocat',
      avatarUrl: '',
      htmlUrl: 'https://github.com/octocat',
      bio: 'Open source contributor',
      publicRepos: 8,
      followers: 12,
    );

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ProfilePage(
            profile: profile,
            onSignOut: () => signedOut = true,
            onOpenUrl: (_) {},
          ),
        ),
      ),
    );

    expect(find.text('The Octocat'), findsOneWidget);
    expect(find.text('@octocat'), findsOneWidget);
    expect(find.text('Open source contributor'), findsOneWidget);
    await tester.tap(find.text('Sign out'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(FilledButton, 'Sign out'));
    await tester.pumpAndSettle();
    expect(signedOut, isTrue);
  });
}
