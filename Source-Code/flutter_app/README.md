# FirstPR Android app

Flutter client for discovering beginner-friendly GitHub issues. It supports
search and sort, issue-label and language filters, issue details, GitHub links,
locally saved bookmarks, GitHub OAuth device-flow login, and a GitHub profile
screen.

## Requirements

- Flutter SDK
- Android SDK and Java 17 for Android builds
- A deployed FirstPR Express API reachable over HTTPS for live data
- A GitHub OAuth App with **Enable Device Flow** turned on

## GitHub sign-in setup

1. Create an OAuth App in GitHub Developer settings and enable Device Flow.
2. Copy its public **Client ID**; do not add an OAuth client secret to the app.
3. Launch FirstPR, enter the Client ID on the login screen, and choose
   **Continue with GitHub**.
4. Approve the requested `read:user` scope in GitHub's device authorization
   page. The app stores its access token using Android secure storage.

Sign-in is handled directly with GitHub's Device Flow. The FirstPR Express API
continues to provide public issue data and does not receive the GitHub token.
Use the **Profile** tab to review your account or sign out.

Configure the API base URL from the app's **Settings** tab after installing it.
Do not include `/api` at the end of the URL.

## Verify and build

```powershell
flutter pub get
flutter analyze
flutter test
flutter build apk --release
```

The APK is at `build/app/outputs/flutter-apk/app-release.apk`. Copy it to
`../../apk/FirstPR-1.0.0.apk` from this folder if you want to distribute the
generated artifact with the repository.
