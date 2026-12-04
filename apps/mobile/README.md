# WorkSays mobile — Phase 1

Dedicated Expo SDK 58 / React Native app for Android and iOS. This is not a WebView wrapper or the responsive Next.js website. Native views, system media picker/recording, OS-protected auth storage and expo-video playback are implemented here.

## Run and build

Use Node 24. From this directory: `npm ci`, `npm run typecheck`, `npm start`. `npm run export` bundles Android and iOS JavaScript. Bundles alone are not installable apps.

The `WorkSays native test builds` GitHub workflow generates Android and iOS native projects, builds a debug-key-signed Android test APK and an unsigned iOS simulator application. No store submission or production signing credentials are used. Android includes an emulator launch check. Download artifacts only from a successful run; an uploaded APK and a passing emulator check are distinct results.

For local native development use `npx expo prebuild`, then `npm run android` or `npm run ios` on supported tooling. iOS compilation needs macOS/Xcode. `eas.json` also defines an internal/simulator test profile; EAS account authorization is not performed automatically.

## Backend

Copy `.env.example` into a local ignored environment file, and configure the *approved WorkSays test backend* URL and publishable key. These must match the web preview's Supabase configuration. Never include a service-role key, password, OTP or production signing key. The same Supabase Auth identities, profiles, posts, connections and `worksays-posts` bucket are reused; there is no separate app-owner account.

No configured backend shows an explicit fictional demo. Demo profiles/requests remain in memory; demo cannot upload media. An unconfigured test APK is a demo artifact, not proof of live integration.

New members must choose worker or contractor/company. Existing customer accounts remain readable without changing their role. Optional rates are self-reported per day/per job. Area search does not use GPS. Private messages/contact details are not queried by the app.

Work posts require a trade; caption is optional. Recording is requested only after tapping Record. Attachments are previewed before upload. Video playback uses controls, without autoplay or swipe/Reels behavior. Members-only is the default; connections-only is available. Camera/gallery cancellation preserves the draft, and failed publication attempts remove the newly uploaded object where possible.

## Validation boundaries

The browser export is useful for UI and shared-backend integration tests, but is not a native-device test. See `docs/PHASE1.md` and the linked CI results for the exact evidence. Physical camera capture, physical iPhone playback and real email delivery require testing on approved devices/accounts.

Official implementation references: [Expo ImagePicker](https://docs.expo.dev/versions/latest/sdk/imagepicker/), [Expo Video](https://docs.expo.dev/versions/latest/sdk/video/), [Supabase React Native authentication](https://supabase.com/docs/guides/auth/quickstarts/react-native).
