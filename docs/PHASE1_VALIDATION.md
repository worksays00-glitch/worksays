# Phase 1 validation — 4 December 2026 (India)

Implementation commit: `1c40512c917a1a3391d766f4468d4643c470e3a7` on `worksays-fullstack-development`, draft PR [#1](https://github.com/worksays00-glitch/worksays/pull/1).

## Passed

- Website type checking and production build.
- 34 unit/database tests, including profile validation, rate units, media signatures and existing database security regressions.
- Website desktop/mobile suite: 23 passed, one desktop-inapplicable mobile-menu test skipped. After the final upload-cleanup change, focused member-media/menu checks: three passed and the same one skipped.
- Native project lint and type checking.
- Android and iOS JavaScript/Hermes bundle export. These bundles are not installable applications.
- Native app's browser-rendered navigation test: explicit role selection, minimum contractor details, trade/area search, profile and connection request. This is not a physical-device test.
- [Isolated shared-backend CI](https://github.com/worksays00-glitch/worksays/actions/runs/47174209744): real disposable Supabase Auth/Postgres/Storage, with synthetic users only. The app UI signs up a worker, chooses the role and posts a generated work clip. A separate website user signs up as a contractor, searches by trade/area, opens the worker profile, plays the video and sends a request. The worker accepts in the app UI. Assertions verify the same backend account/post/connection records, members-only defaults, anonymous and unrelated-user media denial, guest Studio redirect, non-staff denial and synthetic content-administrator access.
- [Vercel preview build](https://vercel.com/worksays00-glitch/worksays/J7N2PdnZqFw4zey5yJJrTynQLd2v) succeeded. Opening the preview from the available browser session redirects to Vercel login; hosted authenticated end-to-end behavior is not claimed verified.

## Native artifacts and boundaries

The final Android test APK compiled and passed its API 35 emulator launch check. See the artifact and hash below. The iOS source/configuration and JavaScript bundles are ready, but the macOS job was cancelled before a runner started; no compiled iOS artifact or executed iOS simulator test is claimed.

Test APKs contain no hosted backend configuration and explicitly offer a fictional demo. They are signed for testing, not store distribution. Camera/microphone permission flows and physical-device recording have not been verified.

## Hosted release gate

No production migration, production promotion, main merge, store submission, owner-account recreation or unrelated-project change was performed. Migration 010 ran only in the isolated local CI database. Migration 009 remains removed.

The remaining owner-dependent action is access to an approved, isolated WorkSays Supabase test branch/project and the existing Vercel preview configuration. Use existing accounts; do not send passwords, OTPs, signing keys or service-role tokens in chat. Configure both clients with the same test URL and publishable key, inspect migration history, apply only missing test migrations and repeat the hosted flow before a separate production-release decision.

## Final CI result

- Final website CI passed at the implementation commit: 34 unit/database tests, 23 browser tests, one desktop-inapplicable skip, typecheck and production build.
- Final Android job passed: APK built for arm64/x86_64, installed in an API 35 emulator, app process remained running and the native accessibility hierarchy contained “Welcome to WorkSays”. This is a launch smoke test, not native-device signup/video-capture coverage.
- [Android APK artifact](https://github.com/worksays00-glitch/worksays/actions/runs/47174209654/artifacts/15760431856). ZIP SHA-256: `eea78e0fe1aa10d80768f47f5c2abb4906b264f9dced1de9637a6f5b8b9eb892`. Downloaded and verified locally; extracted APK size 55,852,712 bytes.
- iOS job was cancelled before a macOS runner started (no executed steps). iOS source/configuration and JavaScript bundles are delivered; no compiled `.app`, simulator execution or physical iPhone claim.
- All final changed source files were read back from GitHub and matched local tested content.
