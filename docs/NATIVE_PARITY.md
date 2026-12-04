# Native parity inventory

Baseline: 3ced50d4a4e1c9f3e51fafed8ed9e010c5b3eae2, draft PR #1.
Website remains unchanged. Native clients reuse existing IDs, tables, RLS and storage. No production changes.

| Area | Existing website actions | Native work |
|---|---|---|
| Auth | signup/login/reset/session/settings | preserve; three explicit signup paths; native settings |
| Profiles | edit/avatar/about/portfolio/share/rate | extend existing profile |
| Feed | text/photo/video/visibility/like/comment/save/report/delete | extend native feed/post |
| Discovery/network | trade/area/profile/request/accept/reject/remove | preserve and add Network tab |
| Inbox | conversations/private messages | preserve |
| Notices | list/read | add native |
| Jobs | search/save/apply/withdraw | add native |
| Business | publish/pause/reopen/close job; candidate pipeline | add native |
| Services | publish/search/request booking | add native |
| Bookings | accept/start/complete/cancel/dispute | add native |
| Verification/admin | private upload/review/reports | add native; server role checks |
| Official | profile/follow/mute/newsletter/posts/media/polls/comments/engagement/report/message | add native |
| Studio | drafts/formats/edit/publish/schedule/archive/feature/pin/media/moderation/inbox/brand/team/audit/analytics | add native; content_role RPC gates |
| Support | support ticket/privacy/export-deletion request | add native |
| Guest | only explicitly public explore posts | preserve privacy; add native explore |

Verification is pending for new work. Existing passing evidence is in PHASE1_VALIDATION.md. No parity claim until individual actions are tested. Website-only gaps and unsupported backend actions will be documented explicitly.

## Redesign verification — 4 December 2026

Implemented native screens listed above with existing backend tables and server role checks. Three signup cards store Contractor/Company only as an employer subtype; existing customer accounts remain customer accounts. Main navigation is Home, Discover, Post, Network and Inbox, with specialist tools under More.

Passed against isolated WorkSays Test in the browser-rendered native client:
- All three explicit onboarding choices and saved role/subtype values.
- Worker MP4 upload, contractor trade/area discovery and actual video playback.
- Connection request/acceptance and two-way private messages.
- Company job publishing, worker application, employer shortlisting.
- Worker service creation, contractor booking, worker acceptance.
- Authorized Studio draft/publish and server rejection of a non-staff publish attempt.
- Legacy customer profile editing preserves account ID, customer role and existing post. Fixed editing being enabled before the profile loaded.
- Native TypeScript and source lint passed. Exported connected native web bundle.

These are browser-rendered native UI checks, not installed-APK claims. Updated Android build and installed-app flow are pending.

Remaining exact gaps to verify or implement: installed Android media/network/message flow; native camera recording; iOS runtime; native interface localization/theme preference parity; Studio member-mention picker, downloadable CSV analytics and native subtitle/thumbnail playback; detailed admin verification review, moderation and scheduling execution. Calendar is a chronological scheduled-post list, and analytics currently has a readable JSON/share view. Password reset opens the existing website flow; hosted email redirects remain unverified. No full-parity completion claim is made.

Reproduction: run core.spec.ts against the connected native export, then grant only its synthetic company account content-administrator access in WorkSays Test before continuity.spec.ts. Synthetic credentials stay in ignored .handoff/parity-users.json, never in source or APK.
- Additional focused native browser test passed: private verification image upload, authorized administrator review, unrelated-user signed-URL/update denial, and support submission.
- CI exposed two build-only issues before Android compilation: shared zod resolution in a mobile-only install and signup metadata typing in the test harness. Fixed with explicit native TypeScript resolution and Auth options.data.
