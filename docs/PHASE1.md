# WorkSays Phase 1 — web and mobile

## Scope and source

Work only in `worksays00-glitch/worksays`, draft PR #1, `worksays-fullstack-development`. The containing local folder named BANR is not the target project. The starting remote commit was `b0ddff3c62acb0743b6db97806984f44a92f3634`, including the user's undo of the earlier profile redesign. That undone design was not restored.

Two clients share the same backend model:

- Website: trade/area discovery, worker profiles, recent work, availability, optional labelled rates and Connect. Existing Studio, official identity, messaging, jobs and other routes are preserved. Advanced hiring remains secondary.
- Mobile: dedicated React Native project in `apps/mobile`, with Work, Find, Post and Profile. Native media selection/recording, preview, trade tag, optional caption, ordinary video controls, connection requests and acceptance.
- Shared validation is in `packages/core/phase1.ts`. Both clients use existing Supabase profiles, roles, post media storage and connections. New role selection is explicit; worker or contractor/company, no preselected choice. Existing customer roles stay compatible.

## Database and privacy

Migration `202612030010_phase1_worker_details.sql` adds optional experience, rate amount/unit and a trade tag, plus MOV compatibility for native iOS media. It preserves existing daily rates and row/security policies. It has been prepared for isolated testing, NOT applied to production by this task. Migration 009 belongs to the undone change and must not be applied.

Migration 008 was previously uploaded but production application was not confirmed. Inspect migration history before any hosted rollout. Do not blindly replay migration files.

Legacy `posts.visibility='public'` means members-only; `everyone` is the separately opted-in guest audience from migration 008. Phase 1 clients default to members-only. Private storage buckets remain private. Guest access is limited to previously explicitly public official content and opted-in public member work. Phone, email, private messages and precise locations are not added to public discovery. Signed media URLs retain their normal expiry even after permissions change.

## Test environments

`supabase/config.jsonc` is a disposable local/CI configuration, not a hosted project link. Its project ID is `worksays-phase1-test`; email confirmation is disabled only in this local test environment. The integration runner refuses non-local Supabase URLs. No real owner or member account is seeded, changed or reused in synthetic tests.

The isolated integration workflow exercises the native app's browser-rendered UI and the real Next.js website against real local Supabase Auth/Postgres/Storage: worker signup/role/clip, contractor signup/search/profile/playback/connect, worker acceptance, shared account data, anonymous/non-connected media denial and synthetic content-admin regression. It does not claim these browser-rendered app checks are physical native tests.

Native CI separately builds a test APK and iOS simulator application, with an Android launch smoke check. Artifacts/results must be confirmed before declaring success. Native test builds contain no backend credentials by default and offer a labelled fictional demo.

## Remaining release gate

No production database change, production promotion, main merge, second owner login or store release is authorized. A hosted interactive test needs an approved WorkSays Supabase test branch/project and matching Vercel Preview/mobile environment configuration. Browser inventory reported no available browser connection, and no Supabase/Vercel management connector was available in this chat. Independent local and CI work continues without requiring the owner to copy SQL or commands.

## Known Phase 1 limits

Directory/feed currently load up to 100 accessible records; server pagination and ranking are not yet implemented. Area search is text-based, not GPS distance. Physical camera/permission behavior, iOS simulator execution, real email confirmation and live owner Studio access must not be marked passed without corresponding evidence. Build-ready iOS sources/bundles are distinct from a compiled `.app`.

Final results and artifact links: see [PHASE1_VALIDATION.md](PHASE1_VALIDATION.md).
