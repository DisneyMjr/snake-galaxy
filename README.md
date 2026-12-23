# Snake Galaxy

Snake Galaxy is a mobile-friendly neon snake arena game built with HTML Canvas and Capacitor.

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

The browser and mobile builds share the same game entry point. The **Publish Snake Galaxy web game** workflow builds on changes to the web entry point and can also run manually. It uploads a playable **nexora-web** artifact and deploys to GitHub Pages when Pages is enabled. In **Settings → Pages**, choose **GitHub Actions** as the source.

The game repository remains private. GitHub Pages on personal accounts requires a plan that supports Pages for private repositories; otherwise use Cloudflare Pages with this private repository as the source. The website is a static client. Real-time multiplayer still needs a WebSocket room service, such as Cloudflare Workers with Durable Objects.

## Audio and appearance

The game includes three original procedural soundtracks: Pulso orbital, Maré elétrica, and Linha de fogo. Sound starts after a player interaction. The scene, soundtrack, and equipped skin persist locally, and the scene selection applies to the lobby and arena. Reduced-motion settings pause the animated preview and background motion.

## Ads

On Android, choosing **Assistir e jogar de novo** after a defeat opens a rewarded ad. A new match starts only if the native SDK confirms the reward and the ad is dismissed. Debug APKs use Google's sample ad unit. Release builds use Snake Galaxy's AdMob unit and request privacy consent through Google UMP. The web and iOS builds keep their existing replay behavior.

## Multiplayer on Cloudflare

Deploy this private repository as a Cloudflare Worker, with the project root as
the root directory and `npx wrangler deploy` as the deploy command. Wrangler
builds `www/`, serves the game, and creates one SQLite-backed Durable Object
per room. The game and WebSocket use the same Worker host. To develop locally,
run `npm install` followed by `npx wrangler dev` and open the URL it prints.

In **Jogar online**, leave the room code empty for the public arena, or enter
the same 3–20 character room code on each device. A code identifies a room
and is not a password. This mode supports up to 12 human players per room
in the classic arena, with server-controlled movement, collisions, score,
and food. It has a room leaderboard. Solo records and coins are kept
separate. The server stops ticking when its last socket disconnects.

For Android, add a `<meta name="nexora-online-host" content="https://…">`
tag to the HTML head with the deployed Worker origin before generating the
APK. Use the same endpoint as the hosted web game.
