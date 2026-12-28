# apk/

Release APKs are copied here after a Flutter Android build. Generated artifacts — do not edit by hand.

```powershell
cd ..\Source-Code\flutter_app
flutter pub get
flutter build apk --release
Copy-Item .\build\app\outputs\flutter-apk\app-release.apk ..\..\apk\FirstPR-1.0.0.apk
```

Configure the deployed HTTPS API base URL in the app's Settings screen after installation.
The backend must be reachable from the phone for live GitHub issue data.
The current release build uses the generated debug signing config; set up a release
keystore before distributing the APK through an app store.

Install on a connected phone with:

```powershell
adb install -r ..\..\apk\FirstPR-1.0.0.apk
```

For Play Store distribution, build and copy the app bundle:

```powershell
flutter build appbundle --release
Copy-Item .\build\app\outputs\bundle\release\app-release.aab ..\..\apk\FirstPR-1.0.0.aab
```
