# Backend: Turno replica

Status: schema, RLS, grants, sign-up trigger and team profile policy applied to Supabase project `Turno Apps` (ref `cgekhdzxkvuddlkwhxxk`, eu-west-2). 14 tables, RLS on all 14, 17 policies on 13 tables. `webhook_events` has no client policy by design (service role only). Auth, payments, email and jobs not built.

Migrations were applied outside the migration tool, so `list_migrations` shows none. `0001` was run by the user; `0002` was applied as `rls_policies` after finding zero policies.

Grants: the `authenticated` role had no table privileges, so every query would fail before RLS ran. Applied `grant_authenticated_table_access`: select/insert/update/delete on public tables for `authenticated`; `anon` has no access; `webhook_events` has no client access. Saved as `supabase/migrations/0003_grants.sql` for fresh databases.

RLS test (rolled back, no rows left): user A sees 1 own property, user B sees 0, and B cannot insert a property owned by A. Passed. Not yet tested: cleaner reads on `cleaning_jobs`, `messages`, `payments`.

Other Supabase projects on the account (`WashTrack`, `washtrack-demo`) are not this app and must not be used.

Stripe (test mode), Resend, and a Google Cloud project for Calendar OAuth are still the user's to create.

## Files

| file | what |
| --- | --- |
| `supabase/migrations/0001_init.sql` | 14 tables from architecture.md, copied from `replica/schema.sql` |
| `supabase/migrations/0002_rls.sql` | RLS enabled on all 14 tables, owner/cleaner/payer policies |
| `.env.example` | variable names only, no values |
| `.gitignore` | `.env*.local` added |

## Checklist

- [x] secrets only in env vars, `.env*.local` in `.gitignore`. Not yet verified in a git repo.
- [ ] input validated on the server (zod or similar) on every route. No routes exist yet.
- [ ] authorisation checked on every read and write, tested with a second user. RLS written, not tested.
- [ ] rate limits on auth, sign up, and anything that sends email or SMS. Auth not built.
- [ ] webhooks verify signatures. No webhook route yet.
- [ ] uploads: size and type limits, served from a separate domain or bucket. No uploads yet.
- [ ] no user data in URLs or logs.
- [ ] dependencies audited (`npm audit`). Not run.
- [ ] privacy policy lists every processor (Supabase, Stripe, Resend, host, analytics). Not written.

## Not done

- Auth: built. Email and password sign in and sign up (role host or cleaner, from sign-up metadata). Session via cookies (`@supabase/ssr`), `proxy.ts` redirects signed-out users from `/jobs` and `/properties`. Sign out button. Not yet: email verification flow check, password reset, magic link, OAuth, sign out everywhere, account deletion.
- Data layer: `lib/data.ts` now reads and writes Supabase as the signed-in user. `lib/store.ts` removed. Cleaner list needs an active `teams` row, which needs team invite (not built), so the assign dropdown is empty for real accounts until then.
- Backfill: the two test accounts predated the sign-up trigger; added their `profiles` rows as role `host` (one-off SQL, not a migration).
- Team invites: built. Host invites by email (`teams` row, `status = 'invited'`). Invited cleaner sees it under `/team` (matched on account email) and accepts (sets `cleaner_id`, `status = 'active'`). No invite email sent yet.
- Cleaner job actions: built. `/my-jobs` lists assigned jobs; cleaner starts (assigned to in_progress, sets `checked_in_at`) and finishes (in_progress to completed, sets `checked_out_at`). Migration `0009_cleaner_job_actions.sql` adds columns, cleaner update policy and guard trigger (cleaner cannot change property, cleaner, times, booking). `0010` and `0011` give cleaner read on the property of an assigned job; `0011` fixes a policy recursion. SQL tests passed (rolled back): start, finish, time change and reassign blocked.
- Calendar sync: built, manual. `lib/ical.ts` parses VEVENT (unit-tested in node). `lib/calendar.ts` adds https feeds (rejects localhost, `.local`, `.internal`, IP literals), fetches with 10s timeout and 2 MB cap, `redirect: "error"`, upserts `bookings` on `(feed_id, external_uid)`, creates one unassigned job per booking (`23505` ignored). DB path tested in SQL (rolled back). Not tested: a live Airbnb-style feed. Not built: Vercel Cron poll, cancellation of removed bookings, DNS-rebinding protection (needs resolve-then-fetch), property timezone.
- Photo checklist: built. Start creates 8 `checklist_runs` rows (`<room>:before` and `<room>:after`). Photos stored in private bucket `job-photos` under `<job_id>/<item_key>/`; paths in `checklist_runs.photo_paths`. Finish blocked until every item has a photo. Migration `0012_job_photos.sql` (bucket and storage policies; read policy needed `storage.objects.name` fix). Storage RLS tested in SQL. Server action body limit raised to 6 MB in `next.config.ts`. Not built: compression, custom templates, cleaner-side browser test.
- Migrations added: `0007_team_invites.sql` (unique pending invite per host+email, invitee read and accept policies) and `0008_invite_policy_recursion_fix.sql` (security-definer `current_user_email()` to break the `teams` <-> `profiles` policy cycle). Both applied. `0004_profile_on_signup.sql` (profiles row per sign-up, applied), `0005_team_profile_read.sql` (host and team cleaner read each other's profile, applied).
- Payments: manual for now (user's choice). Host records a payment to the cleaner on a completed job (amount, currency). Stored in `payments` with no provider_ref, status `paid`. Migration `0006_manual_payments.sql` (applied). RLS test passed: host can insert for own completed job, cleaner cannot. Not built: Stripe Checkout, Customer Portal, webhooks with event-id idempotency, payouts. Revisit before billing or payouts go live.
- Email: Resend templates, written fresh. Not started.
- Jobs: calendar sync (iCal feed poll), reminders, cleanup, every 15 min via Vercel Cron. Not started.
- Integrations: Google Calendar would need Google OAuth verification before public launch, which takes weeks. Not started. Start early if needed.
- Account deletion that actually deletes. Not started. Required before any app-store submission.
- Seed script with fake data. Not written.
- Backups: check the host's daily backups are enabled once the project exists.

## Notes

- The UI's in-memory store (`lib/store.ts`) still runs. Swap it for Supabase queries with the same function signatures.
- `/jobs/[id]` returns HTTP 200 for unknown ids (streamed not-found). Fix with a proper 404 check before launch.
