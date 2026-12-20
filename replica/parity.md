# Parity report: Turno replica

Verdict: **not shippable**. 0 of 13 must-haves done. Open S1: none reproduced.

## Scores

- Feature parity: **10.9 / 100** (22 features counted, must-haves 0 of 13). Source: `replica/features.csv`, `parity.py`.
- Layout parity: **not run**. No original screenshots in `replica/screens/` and the clone has no screenshots in `replica/clone-screens/`. Needs a same-viewport, same-state capture (1440x900 and 390x844) before `imgdiff.py` can score it.

## Feature gaps, build order

Must-have, not done:
1. Auto-create cleaning from checkout (scheduling). Needs calendar sync.
2. Calendar sync via iCal feed (integrations).
3. Auto-assign cleaner (scheduling). Partial: manual assign only.
4. Reassign on no-show (scheduling).
5. Host invites existing cleaners (team). Blocks the assign dropdown.
6. Cleaner accept / decline job (cleaner app). Cleaner role not built.
7. Photo checklist, templates and custom (checklist).
8. Checklist photo upload (checklist).
9. Auto-pay cleaner on completion (payments). Needs Stripe, deferred.
10. Manual payment to cleaner (payments). Partial: record only, no transaction history.
11. SaaS plans and billing (billing). Pricing not decided.
12. Multi-property view (dashboard). Partial: list only.
13. Host account and property setup (onboarding). Partial: sign up and sign in built; no verification check, reset, or onboarding.

Should-have: check-in and check-out, chat with photos, problem reporting, cleaner marketplace search and profiles, realtime job updates, recurring cleanings.

Could-have: inventory with low-stock alerts, multi-currency.

## Behaviour differences

Not compared. The original is not in the clone's test environment, and the original's signed-in flows were not walked in this session. Recon covers marketing pages only. Walk the core loop in both apps before writing this section.

## Known bugs

From `replica/bugs.md`: none reproduced. Suspected: B-002 duplicate manual payments, B-003 unvalidated timezone, B-004 unknown job id with signed-in user.

## Top five to build next

1. Team invite (unblocks the assign dropdown and the cleaner role).
2. Cleaner role: accept, check-in, complete.
3. Calendar sync via iCal (creates jobs from bookings; the core loop).
4. Photo checklist with upload.
5. Auth gaps: email verification check, password reset.

Stripe and billing wait on your decisions: pricing, launch country and currency.
