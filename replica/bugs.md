# Bugs: Turno replica

Format: `bug-report.md` style. Only reproduced bugs go in the table. Suspicions go in "To check".

## Reproduced

None. Automated checks A1 to A8 passed (see `replica/test-plan.md`). No signed-in browser run yet, so signed-in bugs are not ruled out.

## To check (not reproduced)

- **B-002 (S3 suspected): duplicate manual payments on double submit.** `recordManualPayment` in `lib/data.ts` inserts on every call, with no idempotency key or unique constraint per job. Check: submit the payment form twice quickly on a completed job. Expected fix: a disabled submit while pending (the form already uses `useActionState` pending state; verify it works) plus a rule on how many payments a job can have.
- **B-003 (S3 suspected): timezone not validated.** `addPropertyAction` accepts any string. Check: enter "Mars/Olympus". Expected fix: validate against the IANA list (`Intl.supportedValuesOf("timeZone")`) on the server.
- **B-004 (S3 suspected): unknown job id may return 200 for signed-in users.** Earlier build (before auth) returned 200 with the not-found UI for `/jobs/nope`, because `notFound()` runs inside `<Suspense>`. Now unauthenticated requests redirect first, so this is unverified for signed-in users. Check: sign in, open `/jobs/nope`. Expected: HTTP 404.
- **B-005 (feature gap, not a bug): cleaner dropdown always empty for real accounts.** `listCleaners` reads active `teams` rows, and team invite is not built. Recorded in the backend notes; no test needed to confirm.
