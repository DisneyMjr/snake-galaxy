# Nexora Arena

Nexora Arena is a mobile-friendly neon snake arena game built with HTML Canvas and Capacitor.

## Local setup

```bash
npm install
npm run web:build
npx cap sync android
npm run android:apk
```

The Android app identifier is `com.disneymkt.nexoraarena`. To create the iOS project locally, use macOS with Xcode installed, then run `npx cap add ios` and `npm run ios:sync`.

## GitHub builds

The **Build mobile apps** workflow runs on pushes to `main`, version tags (`v*`), and manual dispatch. It publishes an Android debug APK and release AAB, plus an unsigned iOS Simulator app, as workflow artifacts.

Store-ready Android signing and iOS App Store signing require developer-owned signing credentials. The iOS workflow currently builds the simulator app for review; App Store distribution needs an Apple signing certificate, provisioning profile, and App Store Connect setup.
