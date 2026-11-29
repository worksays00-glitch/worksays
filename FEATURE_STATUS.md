# Feature status

Status terms: Pending, In Progress, Implemented, Tested, Blocked, Completed. No live integration is marked Completed until tested against the selected account.

| Area | Status | Evidence and limits |
|---|---|---|
| Original Stitch files | Tested | 23 HTML screens inventoried in docs/design-audit.json; source directory untouched. Home feed screenshot visually inspected. |
| Next.js application and routing | Implemented | Responsive feed, network, jobs, profiles, messaging, notifications, services, bookings, employer and settings routes. |
| Demo data | Implemented | 30 fictional workers, 10 fictional employer profiles, 30 jobs, 20 posts, 15 portfolios, 10 services, sample message/invitation/notification. In-memory only. No seeded auth accounts or production data. |
| Email auth, password reset, sessions | Implemented / Blocked | Supabase client, PKCE callback and protected-route proxy; hosted provider testing pending authorization. |
| Google / phone OTP | Implemented / Blocked | Optional UI behind environment flags, off by default; credentials/SMS provider and callback configuration pending. |
| Profile editing and avatar upload | Implemented | RLS ownership and signed avatar URLs. Live file upload untested. Experience/certificates/QR/identity cards pending. |
| Feed, comments, reactions, saved posts | Implemented | Supabase operations and demo interactions. Images/video/documents, repost, poll, article and newsletter features pending. |
| Connections and invitations | Implemented | Send/respond/cancel/remove and protected acceptance policy. Follow/block database tables exist; corresponding complete UI pending. |
| Jobs and applications | Implemented | Search/filter/save/apply/withdraw; employer publishing and candidate status transitions. Closed job detail retrieval, formal interview/offer and company-team workflows pending. |
| Private direct messages | Implemented / Blocked | Membership-protected queries, atomic conversation creation, realtime subscription. Live two-account testing pending. Groups, media, receipt UI and translation pending. |
| Notifications | Implemented / Blocked | Database triggers, own-row access, read state, realtime subscription. Hosted transport and all event types pending. |
| Services and bookings | Implemented | Publish service/request booking/status workflow. No money is collected. Quotes, reviews UI, invoices, resolution and payments pending. |
| Verification | Implemented / Blocked | Private immutable document uploads and admin review. Hosted storage integration untested; no fabricated badges. |
| Admin authorization | Tested locally | Server-owned private admin role; signup metadata escalation and self-approval denied in database tests. Full admin modules pending. |
| Database permissions | Tested locally | Actual PostgreSQL RLS/constraint tests in PGlite. Hosted Supabase integration is still required. |
| Abuse prevention | Implemented | Database per-member write budgets and file size/MIME constraints. Auth/CAPTCHA/provider quotas, content scanning and platform-wide moderation pending. |
| Localization | In Progress | next-intl framework, 23 language preferences, English UI, Hindi/Marathi/Urdu navigation previews. Urdu/RTL preference persistence tested at desktop/mobile sizes. Full translations pending. |
| Theme | Implemented | Light/dark preference, persisted locally. |
| Groups/events/courses | Pending | Honest availability screen, no fake enrollments or certificates. |
| Payments/subscriptions/advertising | Pending | No provider authorization, financial flows or real transaction claims. |
| Support | Implemented | Database ticket submission and labeled demo acknowledgment. Admin support queue pending. |
| Legal/deletion/export | Pending | Legal page explicitly a draft; automated deletion/export not advertised as working. |
| Supabase project configuration | Blocked | Owner must authenticate and select/create WorkSays. No project has been modified. |
| Vercel GitHub integration / live URL | Blocked | Owner must authorize their Vercel account. No deployment or live URL exists yet. |
| GitHub branch / PR / CI | Blocked | Connector branch creation and local Git push returned 403. Local development commits are preserved in the handoff bundle. |

See TEST_REPORT.md for the exact executed checks. “Implemented” means source exists, not that the hosted integration passed.
