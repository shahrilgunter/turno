# Architecture: Turno replica (web SaaS)

Inputs: `replica/recon.md`, `replica/features.csv`. Schema: `replica/schema.sql`.

## 1. Stack

| layer | choice | why |
| --- | --- | --- |
| web app | Next.js (App Router) + TypeScript | one codebase for pages, server actions, webhooks |
| styling | Tailwind, tokens from replica-design | fast, consistent with design tokens |
| database | Postgres on Supabase | relational data, exclusion constraints for double-booking, RLS |
| auth | Supabase Auth | same vendor as database, RLS reads `auth.uid()` directly |
| file storage | Supabase Storage | checklist and chat photos, signed URLs |
| payments | Stripe Connect (Express) + Billing | host pays platform, platform pays cleaner; SaaS plans via Billing |
| email | Resend | transactional: invites, job assigned, problem reports |
| jobs | Vercel Cron, every 15 min | calendar sync, reminders, cleanup |
| hosting | Vercel | zero ops at launch |
| chat realtime | Supabase Realtime (phase 2) | start with polling in phase 1 |

One database. No separate services. Calendar sync runs as a cron job inside the Next.js app.

## 2. Access control

Row Level Security is on for every table in `schema.sql`. Policies, in words:

- `profiles`: a user reads and updates only their own row.
- `properties`, `calendar_feeds`, `bookings`, `inventory_items`, `checklists` (non-template), `teams`: owner (host) only. Hosts also read rows that belong to their team.
- `cleaning_jobs`: host of the property, and the assigned cleaner. The cleaner can update status only, through a restricted function, not a free update.
- `checklist_runs`, `messages`, `problem_reports`: host and assigned cleaner of the job.
- `payments`: payer and payee.
- `ratings`: rater writes once per job; both read.
- `webhook_events`: no client access. Service role only.
- Checklist templates (`is_template = true`): readable by all authenticated users, writable by admin only.

Service role key is used only in server code: webhooks, cron, Stripe Connect.

## 3. API

Server actions for UI mutations, route handlers for webhooks and cron. Auth via Supabase session.

| method path | what it does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| POST /api/feeds | add iCal feed to property | host | property_id, url, source | feed | F01 |
| DELETE /api/feeds/:id | remove feed, cancel its future bookings | host | - | 204 | F01 |
| POST /api/feeds/:id/sync | manual resync | host | - | sync result | F01 |
| GET /api/search-cleaners | cleaners near a property | host | property_id | cleaner list (no contact info) | F02 |
| POST /api/teams/invite | invite a cleaner by email | host | email | team row | F02 |
| POST /api/teams/accept | cleaner accepts invite | cleaner | token | team row | F02 |
| POST /api/jobs/:id/assign | assign cleaner, rejects overlap | host | cleaner_id | job | F02 |
| POST /api/jobs/:id/accept | cleaner accepts | cleaner | - | job | F03 |
| POST /api/jobs/:id/status | check in, complete | cleaner | status | job | F03 |
| PUT /api/jobs/:id/checklist/:key | mark item done, upload photo | cleaner | done, photo | checklist_run | F03 |
| POST /api/jobs/:id/problems | report problem with photos | cleaner | description, photos | problem_report | F03 |
| POST /api/jobs/:id/pay | create Stripe transfer to cleaner | host | - | payment | F04 |
| POST /api/inventory | add or update item and threshold | host or cleaner | name, quantity, threshold | item | F05 |
| POST /api/jobs/:id/messages | send chat message | host or cleaner | body, attachments | message | chat |
| POST /api/ratings | rate a completed job | host or cleaner | job_id, score | rating | F02 |
| POST /api/billing/checkout | start SaaS plan checkout | host | plan | Stripe URL | billing |

Inbound webhooks:
- `POST /api/webhooks/stripe`: payment and Connect account events. Verify signature. Record `(provider, event_id)` in `webhook_events` first; skip if already present.
- Calendar sync is pull, not webhook. Feeds are polled.

Cron jobs (`vercel.json`):
- every 15 min: sync all active feeds, create or cancel cleaning jobs from bookings.
- every 15 min: send reminders for jobs starting in 2 hours.
- daily: delete chat attachments and photos older than the retention period.

## 4. The parts that bite

- **Time zones and DST.** Store UTC. Calendar feeds give times with zones; check-out is the start of cleaning, in the property's timezone. Test a booking that spans a DST change.
- **Idempotency.** Stripe webhooks arrive twice. `webhook_events` gives exactly-once processing. Feed sync is idempotent by `(feed_id, external_uid)`.
- **Double-booking.** Two jobs for one cleaner: exclusion constraint in `cleaning_jobs`. Two cleanings from one booking: unique index on `booking_id`. Race conditions on assign go to the database, not the app.
- **Cancellations.** A booking disappears from the feed: set booking `cancelled`, cancel its unstarted job. Do not delete history.
- **Payments.** Payouts only after job `completed`. Failed transfers: status `failed`, host notified, retry manually. Never hold funds in our own account.
- **Photos.** Compress on the client before upload. Enforce a max size server side. Signed URLs with short expiry.
- **Realtime chat.** Polling in phase 1 (every 5 s on the job screen). Supabase Realtime in phase 2.
- **Email deliverability.** SPF, DKIM, DMARC on the sending domain before launch.
- **Multi-tenancy.** Every query goes through RLS. A missing policy is a data leak; test with two accounts.
- **Deletion.** Account delete removes profile and personal data; keep payment records for tax retention, anonymised.
- **Currency.** One currency at launch. `currency` column stays so adding more later is not a migration.

## 5. Build order

1. **Vertical slice (week 1-2).** Sign up as host. Add one property. Paste one iCal URL. Sync creates one cleaning job. Invite a cleaner. Cleaner accepts. Cleaner marks complete. Host sees it. No payments, no chat. Ugly UI.
   Screens: S01, S03, S04, S05, S06, S13. Tables: profiles, properties, calendar_feeds, bookings, cleaning_jobs, teams. Routes: feeds, teams, jobs/assign, jobs/accept, jobs/status, cron sync.
2. **Must-haves (week 3-5).** Checklists and photos (S07, S06), payments via Stripe Connect (S11), team management (S14), SaaS billing (S15), invite email.
   Tables: checklists, checklist_runs, payments, webhook_events. Routes: checklist, pay, billing, webhooks/stripe.
3. **Should-haves (week 6-7).** Chat (S09), problem reports (S10), cleaner search (S02), profiles and ratings (S12), reminders cron, recurring jobs.
   Tables: messages, problem_reports, ratings. Routes: messages, problems, search-cleaners, ratings.
4. **Could-haves (later).** Inventory (S08), multi-currency, shared problem reports to outside contacts, realtime chat.
5. **Fixes** from replica-entrepreneur, once it has run.

## 6. Open decisions

- Marketplace (S02): cold start. No cleaners on day one. Decide whether launch is invite-only (host brings cleaners) before building search.
- Pricing model for the SaaS. Needed before S15 is built. Not decided.
- Launch country and currency. Affects Stripe Connect country and tax setup.

## 7. Summary

- Stack: Next.js + Supabase (Postgres, Auth, Storage) + Stripe Connect + Resend + Vercel.
- Tables: 14. Routes: 16 user-facing, 1 inbound webhook, 3 cron jobs.
- Riskiest parts: calendar sync correctness, payments and payouts, RLS across roles.
- Next: `/replica-design`.
