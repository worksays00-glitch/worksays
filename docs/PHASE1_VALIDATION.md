# Phase 1 validation — 4 December 2026 (India)

The connected-test follow-up below supersedes the initial unconfigured artifact and access limitations. Historical results remain for traceability.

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


## Connected test environment — 4 December follow-up

- Owner approved a separate $0 WorkSays Test project in the existing organization. Project `akuiyhdsfsxmnpjjzcne` is isolated from production `excizejptfctcmoqenuj`.
- Inspected the new project's empty schemas and migration history before applying migrations 001–008 and 010. Migration 009 remains excluded. All five storage buckets are private.
- Set Supabase URL, publishable client key and site URL only for Vercel Preview on `worksays-fullstack-development`. The native test build uses the same public configuration. No service-role credentials are embedded.
- Owner explicitly approved disabling Confirm email in WorkSays Test; saved through the existing authenticated dashboard. Production Auth is unchanged. Test URL Configuration was observed still at localhost with no redirects; it was not broadened. Password-reset/email redirects remain unverified.
- Preview remains private as requested. The earlier temporary share link was revoked; no new public share link was created after the owner declined. The existing authenticated browser opened the protected preview directly.
- Hosted browser checks passed against the real test backend: contractor signup and explicit role choice; native app browser-rendered worker signup/role/minimum profile; generated WebM clip upload with members-only visibility; website trade/area search; profile video playback (currentTime advanced); website connection request accepted in the app; website-to-app and app-to-website messages visible.
- Hosted API assertions passed: shared account/post/accepted connection, two stored messages, unrelated-user message read/write denial, anonymous message/media/feed denial. These do not claim physical-device recording coverage.
- Native inbox and integration tests were committed in `55284400df179050ec0f3137513157aedce60bb7`. The isolated shared-backend workflow run 47190248411 also passed the extended messaging/privacy/Studio regression flow.
- Connected APK source/config commit: `9ce6dab06ddecea78c0987c5fa1001c6fb7800d7`. Standard CI passed. Android compilation passed; original emulator setup failed while downloading SDK components, before launching the app.
- Reused that exact APK in verification run 47228530084: installed successfully on API 35, launched, process stayed running, native UI displayed Welcome and Sign in without the unconfigured-backend notice. Screenshot, hierarchy and runtime logs were inspected. Artifact 15784797150 contains the evidence.
- Connected APK artifact: https://github.com/worksays00-glitch/worksays/actions/runs/47191066649/artifacts/15769241284 . ZIP SHA256 `9b3c15d1a43610838d33fdc6bebba8b478476ec7b4ede640e0acd7f612fd972c`; APK SHA256 `00d8bd7e8e6500e9d6f0939933d753900877633b8e6da176bd512dbdacdcb867`, 55,865,892 bytes. Saved without overwrite to `C:/Users/DELL/Downloads/WorkSays-Connected-Test-9ce6dab.apk`.
- Protected tested preview: https://worksays-hwrvvyvy1-worksays00-glitch.vercel.app . Requires authorized Vercel access.
- iOS Release simulator build passed in run 47229973237 at d25770ae2623c5761bfbf082921d39b8aa02c956. Artifact 15786742167 contains WorkSaysTest.app; downloaded and archive verified. Outer ZIP SHA256: a19d4ce2a7ce3fb0155981ca0e14fc452b891c8a73099553a06f257a7116f177. Simulator launch and physical iPhone execution remain unverified.
- Installed APK verification passed in run 47270401283 at c12016517db9ff89a748c7d5f8a19ec0724be41c: installation, launch, synthetic signup, explicit worker role, minimum profile, native gallery video selection, submission and persisted shared-backend post. Evidence artifact 15811515856 ZIP SHA256: 6723b7ffd1c18f25569fa3ff427d393834a5aa97141f030abb497179babfcfcd. Downloaded and verified. The APK binary is unchanged from 9ce6dab.
- Native upload post 962ac277-db83-4f2b-b9c3-6f1a6e25b8a4 was independently readable by the synthetic contractor account, which retrieved its valid MP4 (3,767 bytes) through an authorized signed URL from private storage. Actual browser playback of this exact clip remains unverified: browser control timed out twice. Earlier hosted profile playback passed with the browser-rendered app upload.
- Android UI test caveat: API 35 video controls prevented fresh accessibility dumps after preview. The submit check used the inspected fixed-emulator screenshot position, saved before-submit evidence, then asserted the real backend row. Physical-device camera recording and installed-APK connection/message UI are not claimed verified; connection and two-way messages passed in the app's browser-rendered UI and hosted website.
- Standard CI passed at c12016517db9ff89a748c7d5f8a19ec0724be41c (run 47270401240). No production promotion, database mutation, main merge or store release was made.

- Read-only production regression: existing authenticated owner opened `https://worksays.vercel.app/admin/content-studio`; administrator role, Overview and the two existing published posts were visible. No production mutation was performed.
