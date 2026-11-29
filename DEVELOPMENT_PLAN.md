# WorkSays development plan

The master roadmap was recovered from the owner's “Skill Work Website Idea” chat. `MASTER_PLAN_REFERENCE.md` preserves the available reference. This repository's implementation and status documents are authoritative about what actually works.

## Account boundaries

GitHub is authenticated as `worksays00-glitch`. Supabase and Vercel may have different account emails. The owner completes official login and chooses the organization/project. Never create an account or reuse an unrelated project. Only WorkSays may be changed.

## Current delivery

1. Preserve the 23 original Stitch screens and design system; audit HTML and extract original feed image references.
2. Build the Next.js/React/TypeScript/Tailwind foundation and responsive core screens.
3. Implement core profile, social, recruitment, messaging and booking interactions.
4. Prepare Supabase migrations with RLS, ownership constraints, private verification storage, realtime publication and write budgets.
5. Test locally and publish a development branch/draft PR.
6. After account authorization: select or create WorkSays, apply migrations, configure authentication/providers/storage, run cross-account tests, and create the separate Vercel project with GitHub auto-deployment.

## Remaining product work

Track remaining work explicitly rather than treating screens as completion:

- Full profile experience/employment, certificates, media portfolio, endorsements, QR/identity card and generated resume.
- Social media attachments, poll/article/newsletter flows, replies, reposts, mentions, hashtags, follower feeds and analytics.
- Company profiles and recruitment team membership, candidate search, interviews and offers.
- Group messaging, attachments, voice notes, typing indicators, read-receipt UI, archive/mute and translation.
- Quotes, customer reviews UI, cancellation/dispute administration and invoices.
- Map/radius discovery (only with explicit location permission), groups/events/courses and progress.
- Complete translations and RTL validation for all requested languages.
- Payments, subscriptions, advertising and financial reporting only with an approved provider and sandbox setup.
- Full administration, feature flags, maintenance controls, support queue, audit-log UI and secure retention/deletion/export workflows.
- Legal review, provider deliverability checks, monitoring, performance and accessibility review before beta.

The foundation does not satisfy the master beta acceptance criteria yet. Hosted verification and the remaining product work must pass before changing that status.
