# WorkSays test report — 2026-12-02

## Latest local checks

| Check | Result |
|---|---|
| TypeScript | Passed |
| Production webpack build | Passed |
| Unit/database tests | 29 passed |
| Desktop/mobile browser tests | 18 passing cases across final runs: 16 existing cases, then 2 corrected photo-picker cases |
| Mobile composer screenshot | Inspected locally; controls fit viewport |

The two new browser cases initially failed because an alert selector also matched the framework announcer. Scoping it to the composer resolved both failures. This was a test selector correction.

PostgreSQL/PGlite tests cover ownership, private post/media visibility, unforgeable media ownership, staff roles and publishing lifecycle, closed polls, scheduling, engagement, moderation and analytics, plus core messaging, jobs, bookings and rate limits. Mock Supabase infrastructure does not certify hosted security. Browser checks cover demo interactions, responsive layout, media selection/preview/removal and preventing real uploads in demo mode.

## Production evidence

- GitHub upload verified against local files at 6f96c6ed16371f694073e3453ac9c72e4019e388; Vercel build status success.
- Owner screenshot: deployment 6oWz7kqpBAVp2ws81ZHJWkaTFzbX Ready / Production / Current for https://worksays.vercel.app.
- Direct HTTPS verification: live JavaScript contains member Photo/Video picker, private worksays-posts integration and Studio sign-in changes.
- Owner reported successful migration007 execution. Subsequent anonymous query returned permission denied rather than missing column; no anonymous SELECT grant was added.
- Screenshots show Content Studio administrator access, official text/image publishing and a member video post.
- Owner confirmed Save/Share, video playback, mobile playback after refresh, and both photo/video upload checks. Item 4 is complete on this user-reported basis.

## Skipped or deferred

- Scheduled publishing and non-admin cross-account access tests: owner explicitly skipped; not marked passed.
- Reliable signup/password-reset email delivery and custom SMTP: deferred by owner until domain purchase.
- Broader hosted cross-account security, realtime and signed verification documents remain unverified.
- Full accessibility, translations, production load testing and unfinished roadmap features remain outside completed scope.

Earlier dependency audit reported no moderate-or-higher production vulnerabilities on 2026-11-30; it was not rerun for this documentation update. The full website is not certified launch-ready solely by these tests.

