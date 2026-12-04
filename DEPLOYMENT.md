# WorkSays deployment and account handoff

## Official account access

- Supabase sign-in: https://supabase.com/dashboard/sign-in
- Supabase project selection: https://supabase.com/dashboard
- Vercel sign-in: https://vercel.com/login
- Vercel project import: https://vercel.com/new
- Git repository: https://github.com/worksays00-glitch/worksays

Use each existing account's own sign-in method. Different email addresses are expected. Do not create new accounts. Never enter passwords, OTPs, private tokens or database passwords into chat.

The current chat is local Windows and exposes no cloud browser. To use a cloud browser, the owner must start a chat with Cloud → Default. Share this repository branch and continue there. A login completed in a separate browser does not automatically authorize this chat or its connectors.

## Supabase (agent work after owner authorization)

1. Confirm the chosen organization and the WorkSays project. Let the owner select an existing WorkSays project or create a new one named WorkSays. Never reuse BANR. Record the selected project reference securely in local ignored configuration.
2. Confirm the project identity again before applying the three tracked SQL migrations. Inspect existing tables before migration if selecting an existing WorkSays project; these initial migrations are intended for an empty WorkSays schema.
3. Set the WorkSays Site URL and exact redirect allowlist for `/auth/callback` on production and approved preview hosts. Keep development and production projects/data separate. Do not use broad wildcard redirect hosts for production.
4. Enable email confirmation, password requirements, password-reset delivery and appropriate auth rate limits. Configure an authorized SMTP service when required.
5. Enable Google only after configuring that provider and the exact callback URL. Enable phone only after authorizing an SMS provider and its spending limits. Neither is marked live before a real test.
6. Verify private buckets, RLS and realtime publication. Create separate test users via the official signup/invite flow; never commit their passwords.
7. Grant admin access only to the owner-approved WorkSays user UUID through `private.admin_users` using a privileged server-side operation. Never derive admin rights from email matching or editable signup metadata.
8. Run two-account live profile/post/connection/job/chat/booking tests, anonymous and non-owner denial tests, document privacy tests, and realtime message delivery tests.

## Vercel (agent work after owner authorization)

1. Confirm the existing account/team. Import only `worksays00-glitch/worksays` and create a separate project. WorkSays is the display/product name; if the project slug must be lowercase use `worksays`.
2. Framework: Next.js. Root: repository root. Install: `npm ci`. Build: `npm run build`. Node: 24.
3. Preview the development branch first. Keep main stable until its PR is approved. Git integration should create preview deployments for branches/PRs and production deployments on approved main changes.
4. In Vercel's environment-variable UI, configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL` for the selected WorkSays environment. The first two are public client configuration protected by RLS, not server credentials. No service-role key is needed by this build. Put any future secret only in a server-only variable; never prefix a secret with `NEXT_PUBLIC_`.
5. Keep `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` and `NEXT_PUBLIC_PHONE_AUTH_ENABLED` false until configured and tested. Use separate preview/development backend settings.
6. Deploy, record the actual returned URL, update the exact Supabase redirect allowlist, and test all implemented flows on the deployed site. Report no live URL or production completion until verified.

## Current deployment status

Pending owner authorization. No Supabase or Vercel project was created, selected, changed, or deployed from this chat. Local configuration is prepared; no secrets were requested or committed.

## GitHub write authorization blocker

The GitHub plugin authenticates as `worksays00-glitch`, but creating the development branch returned HTTP 403, “Resource not accessible by integration.” The normal local Git credential belongs to `banr07a-arch`; its push was also denied. That credential was not changed. Repository metadata showing admin/push access is not sufficient evidence of connector write permission.

The tested source is committed locally on `worksays-fullstack-development`. No remote branch, pull request or GitHub Actions run has been created. The owner must reconnect/authorize the GitHub integration for `worksays00-glitch/worksays` with the appropriate repository write access, or authenticate the cloud environment's Git connection as the correct account. Use GitHub's official account/app settings: https://github.com/settings/installations . Do not replace a BANR credential as part of this handoff.

A local `.handoff/worksays-fullstack-development.bundle` contains the full repository and development branch. In the cloud workspace, an agent can clone the bundle, set origin to the WorkSays GitHub URL, authenticate through the official flow, push the branch and open the prepared draft pull request. The bundle contains no environment secrets and preserves original design assets.
