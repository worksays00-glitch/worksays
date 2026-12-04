# WorkSays

A professional network and work marketplace for skilled workers, employers and customers. This branch converts the approved Google Stitch designs into a Next.js application and prepares a secure Supabase backend.

**Development build — not beta-ready or deployed.** Supabase and Vercel account authorization are pending. See [FEATURE_STATUS.md](FEATURE_STATUS.md) for implemented capabilities and remaining work.

## Run locally

Node.js 24 is used in CI. Run `npm ci`, then `npm run dev` and open http://localhost:3100.
Without Supabase environment variables the app runs an explicitly labeled, in-memory demonstration. No real emails, messages, bookings, payments or document uploads are performed. Reloading discards demo changes. No test credentials are embedded.

To use the selected WorkSays Supabase project, configure `.env.local` from `.env.example` through a secure local editor or the deployment dashboard. Never put secrets in chat or Git. Apply the tracked migrations first. Do not point this app at BANR.

## Validation

`npm run typecheck`, `npm test`, `npm run build`, `npx playwright install chromium`, `npm run test:e2e`.

The database tests run actual PostgreSQL RLS policies in PGlite with mocked Supabase authentication and storage schemas. They do not replace testing a hosted Supabase project, its email/SMS/OAuth providers, or realtime transport.

## Structure

- `src/app`: Next.js routes, callback handling and global styles.
- `src/components`: shared UI and feature screens.
- `src/lib`: Supabase clients, domain validation, demo data and language definitions.
- `supabase/migrations`: relational schema, RLS, private storage, realtime and write limits.
- `tests`: unit, database authorization and Playwright tests.
- `stitch_worksays_platform_ui_ux_design`: original design references, unchanged.

GitHub: https://github.com/worksays00-glitch/worksays. Work happens on `worksays-fullstack-development`, with a draft PR to `main`. No production merge is automatic.
