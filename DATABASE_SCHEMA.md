# Database schema and authorization

All public tables enable RLS and deny anonymous member-data access. `profiles` references `auth.users`. A trigger creates a minimal profile after signup. User metadata never grants administration.

| Domain | Tables | Authorization |
|---|---|---|
| Identity | profiles, private.admin_users | Members edit their own non-privileged profile fields; admin grants exist only in a private server-controlled table. |
| Network | connections, follows, blocks | Connection participants see requests; only the recipient accepts; follow/block ownership is enforced. |
| Social | posts, comments, reactions, saved_posts, portfolios | Member/connection visibility; writes tied to authenticated ownership; saved records private. |
| Recruitment | jobs, applications, saved_jobs | Employers own jobs; applicants own submissions; employers advance valid application states; duplicate applications prevented. |
| Messaging | conversations, conversation_members, messages | Conversation membership cannot be edited through the client. A security-definer RPC creates pairs atomically; only members read/send. Blocked pairs cannot open/send. |
| Activity | notifications | Only the recipient can read/mark read; database triggers write notifications. |
| Marketplace | services, bookings, reviews | Worker-owned services; participant-only bookings; worker accepts/starts, customer confirms completion; reviews require a completed owned booking. |
| Trust | verification_requests, reports, audit_logs | Private submissions; admin-only review; audit events recorded server-side. |
| Operations | support_tickets, platform_settings | Own tickets and admin review; settings writable only by admins. |

Storage buckets `worksays-avatars`, `worksays-portfolios`, and `worksays-verification` are private. Object paths start with the authenticated user UUID. Members may read shared profile media; identity/credential documents are restricted to their owner or an administrator and signed for short viewing windows. Document deletion requires a future audited retention workflow.

Realtime publication includes messages, notifications and connections, subject to the table's read policies. Foreign keys, unique connection pairs, unique job applications, valid booking/application state transitions and write budgets are implemented in SQL.

Migrations must be applied in filename order only to the explicitly chosen WorkSays project. The local PGlite harness mocks auth/storage infrastructure, strips only the pgcrypto extension statement (UUID generation is built in), and executes the remaining migration SQL. Production project settings and hosted provider behavior still need separate verification.

Remaining schema domains: company/team administration, detailed employment/certificates, post media/polls/articles, interview scheduling, quotes/invoices, payment ledgers/subscriptions/advertising, groups/events/course progress and advanced moderation/retention. These are not represented as completed.
