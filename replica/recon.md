# Recon: Turno (turno.com), web SaaS replica

Status: first pass. Public marketing pages only. No account, no app code, no network logs, no screenshots yet.

## 1. Scope

- Platform: web app (host and cleaner roles). Mobile app out of scope for now.
- Slice (core loop): calendar sync -> auto-schedule cleaning -> assign cleaner -> checklist and photos -> complete -> pay.
- Purpose: SaaS for the user's own business.

## 2. Sources

| source | URL | used for |
| --- | --- | --- |
| Homepage | https://turno.com/ | positioning, feature list, claims |
| Auto Scheduling | https://turno.com/features/auto-scheduling/ | scheduling flow, FAQ |
| Auto Payments | https://turno.com/features/auto-payments/ | payment flow (page scraped, content not yet read) |
| Feature pages (listed) | /features/inventory-management/, /in-app-chat/, /problem-reporting/, /photo-checklists/, /cleaner-marketplace/ | not yet read |
| Integrations | https://turno.com/who-we-work-with/ | not yet read |
| Pricing | not found yet | TODO |
| Help center | not found yet | TODO |

## 3. Screen inventory (inferred, not yet verified in-app)

| ID | screen | purpose | states to check |
| --- | --- | --- | --- |
| S01 | Landing / sign-up | capture contact and property info | empty, error |
| S02 | Cleaner search (marketplace) | find cleaners by location, view ratings and history | no results, loading |
| S03 | Connect calendar | link Airbnb, Vrbo, Booking.com, PMS via calendar feed | connected, sync error |
| S04 | Property list and settings | per-property cleaning prefs, checklist, inventory | empty, filled |
| S05 | Schedule / calendar view | cleanings per day, per property, recurring | empty, conflict |
| S06 | Cleaning project detail | assignee, time, status, photos, problem reports | unassigned, in progress, complete, no-show |
| S07 | Checklist editor | template library, custom tasks | template, custom |
| S08 | Inventory | items, thresholds, low-stock alerts | ok, low, missing |
| S09 | In-app chat | host and cleaner messages, photos | empty, unread |
| S10 | Problem report | cleaner files issue with photos; host can share with contact | open, resolved |
| S11 | Payments | pay cleaner per job or auto-pay on completion, transaction history | pending, paid, failed |
| S12 | Cleaner profile (host view) | ratings, job history, performance | new cleaner, rated |
| S13 | Cleaner app / job list (cleaner role) | accept, decline, see jobs, check in | assigned, declined |
| S14 | Team management | invite existing cleaners onto platform | invited, active |
| S15 | Account and billing (SaaS) | plan, invoices | not seen; inferred |

## 4. User flows

- F01 Host connects calendar and gets auto-scheduled cleanings
  S01 -> S03 (connect) -> S04 (property prefs) -> S05 (cleanings appear per checkout) -> S06 (assigned)
  edge: booking cancelled after cleaning created; calendar sync delay; overlapping bookings.
- F02 Host finds and hires a cleaner
  S02 (search) -> S12 (profile) -> invite/assign -> S06
  edge: no cleaners in area; cleaner no-show (replacement via marketplace, per FAQ).
- F03 Cleaner completes a turnover
  S13 (accept) -> S06 (check in) -> S07 (checklist with photos) -> S10 (report problem if any) -> complete
  edge: cleaner cannot finish; problem found mid-clean.
- F04 Host pays cleaner
  S06 (complete) -> S11 (auto or manual pay) -> host sees transaction
  edge: payment fails; currency (26 currencies claimed).
- F05 Host tracks inventory
  S08 -> threshold set -> low-stock notice to host and cleaner.

Happy-path click count, F01: not measured yet. Measure in-app before building.

## 5. Components (first list)

Nav (host and cleaner variants), calendar grid, list row with status badge, cleaning card, checklist item with photo upload, chat thread, notification toast, modal, form inputs (date, time, currency), rating stars, payment row, empty state, inline error.

## 6. Inferred data model

```
User          id, role (host | cleaner | admin), email, name, locale
Property      id, owner_id, name, address, timezone, default_prefs (json)
CalendarFeed  id, property_id, source (airbnb | vrbo | booking | pms | ical), url, last_synced_at, status
Booking       id, property_id, feed_id, guest_name?, checkin_at, checkout_at, external_uid, status (confirmed | cancelled)
CleaningJob   id, property_id, booking_id?, cleaner_id?, starts_at, ends_at, status (unassigned | assigned | in_progress | completed | cancelled | no_show), recurring_rule?
Checklist     id, property_id?, is_template, items (json)
ChecklistRun  id, job_id, item_id, done_at, photo_urls
Item          id, property_id, name, threshold, quantity
Message       id, job_id, sender_id, body, attachments, created_at
ProblemReport id, job_id, reporter_id, description, photo_urls, shared_with (contact?), status
Payment       id, job_id, payer_id, payee_id, amount, currency, status, provider_ref
Rating        id, job_id, rater_id, ratee_id, score, comment
Team          id, host_id, cleaner_id, status (invited | active)
```

Confidence: Property, CleaningJob, Booking, Message, Payment: high (named on pages). ChecklistRun, Team, Rating: medium (inferred from features). Subscription/Plan: low (SaaS billing not seen).

## 7. Feature matrix

See `replica/features.csv`.

## 8. What cannot be cloned (skip)

- Turno's cleaner marketplace network and its 126k cleaners, 9.7M projects: the network and its data are theirs. Replica starts empty; cleaners must be invited or seeded.
- Reviews and 4.9 rating: their data. Do not copy the testimonials.
- Trustpilot, Airbnb Partner badge: their brand and certifications. Not claimed.
- Airbnb / Vrbo direct API: not public. Use standard iCal feed URLs the host provides.
- Real money movement across 26 currencies: regulated (payments licence, KYC). Use a PSP (e.g. Stripe Connect) in build, not a custom ledger.
- Their brand, copy, logos, app store assets: not used.

## 9. Size

| area | size | notes |
| --- | --- | --- |
| Calendar sync (iCal) | M | polling, de-dupe, cancellations |
| Scheduling and assignment | M | rules, recurring, reassign |
| Cleaner roles and accept flow | S | |
| Checklist and photos | M | storage, upload, compression |
| Chat | S | polling or realtime; realtime is the hard part |
| Problem reports | S | |
| Payments via PSP | M | Connect onboarding, webhooks, payouts |
| Inventory | S | |
| Team invite | S | |
| SaaS billing and plans | M | |

Overall: L (about a quarter for one engineer). Hardest parts: calendar sync correctness, realtime chat, payment onboarding and compliance.

## 10. Open questions for the user

- Pricing and plans: not scraped yet. Need to read the pricing page and decide your own pricing.
- Do you have a Turno account? If yes, does its terms allow building a competing product? If unsure, use public sources only.
- Which currency and country do you launch in?

## Next

`/replica-architect` on this recon. Gaps to fill before then: pricing page, help center, integrations page, inventory and problem-reporting pages.
