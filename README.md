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

## Public web build

The website is built from the same game entry point and is published through the manual **Publish Nexora web game** workflow. In GitHub, open **Settings → Pages**, choose **GitHub Actions** as the source, then run that workflow from **Actions**.

The game repository remains private. GitHub Pages on personal accounts requires a plan that supports Pages for private repositories; otherwise use Cloudflare Pages with this private repository as the source. The website is a static client. Real-time multiplayer still needs a WebSocket room service, such as Cloudflare Workers with Durable Objects.

## Ads

Interstitial ads are intended for the natural transition after a match ends. The current UI and native AdMob integration still need the AdMob app IDs and ad unit IDs for Android and iOS. Use Google test ad units during development, then replace them with the IDs created in the AdMob account before store release. The web build does not display native AdMob ads.
