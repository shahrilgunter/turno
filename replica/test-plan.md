# Test plan: Turno replica

Source flows: `replica/recon.md` section 4. Status: first pass. Automated checks run; signed-in browser tests not run.

## Automated (run)

| ID | check | result |
| --- | --- | --- |
| A1 | `npm run lint` | pass, no errors |
| A2 | `npm run build` (TypeScript + compile + prerender) | pass |
| A3 | Signed-out `/`, `/jobs`, `/properties`, `/jobs/<any id>` redirect to `/login` | pass (307) |
| A4 | `/login` renders | pass (200) |
| A5 | Unknown route | pass (404) |
| A6 | Server log has no 5xx during A3 to A5 | pass |
| A7 | RLS: user A sees own property, user B sees none, B cannot insert for A | pass (SQL, rolled back) |
| A8 | RLS: host inserts manual payment on own completed job; cleaner cannot | pass (SQL, rolled back) |

## Not run (needs signed-in browser session)

Automation with the test accounts is blocked: their password is not used against the hosted project. Run these by hand, or with a test login the user sets up for a local-only database.

### F00 Sign-up and sign-in
- F00-H1: create host account, confirm email, sign in, land on `/jobs`.
- F00-H2: create cleaner account, sign in, role is cleaner in `profiles`.
- F00-E1: wrong password. Error "Email or password is wrong."
- F00-E2: password under 8 characters on sign-up. Error shown.
- F00-E3: sign up with an existing email. Expected: error or "check email" without leaking that the account exists. Check which.
- F00-N1: signed-out user opens `/jobs`. Redirect to `/login`.
- F00-N2: sign out, then back button to `/jobs`. Redirect to `/login`.

### F01 Properties (host)
- F01-H1: add property with name, address, timezone. Appears in list.
- F01-E1: missing field. Error "Name, address and timezone are required."
- F01-E2: timezone "Mars/Olympus". Saved as typed (no validation yet). Expected to be a bug: see bugs.md B-003.
- F01-N1: second host does not see the property.

### F02 Host assigns a cleaner (job detail)
- F02-H1: open an unassigned job, pick a cleaner, submit. Badge becomes Assigned, cleaner name shows.
- F02-E1: submit with no cleaner chosen. Browser blocks submit (select is `required`).
- F02-E2: assign a cleaner who has an overlapping job. Error "That cleaner already has an overlapping job."
- F02-E3: double-click submit. One assignment, no duplicate error.
- F02-N1: second host opens the same job URL. Must see nothing.

### F03 Job completion and payment (manual)
- F03-H1: assigned job, click Mark completed. Badge becomes Completed.
- F04-H1: completed job, record 80.00 USD. Payment row shows "80.00 USD".
- F04-E1: amount 0 or empty. Error "Enter an amount greater than zero."
- F04-E2: currency "usd" lowercase is accepted and stored as USD. "US" rejected.
- F04-E3: submit twice quickly. Record created twice (no duplicate guard). See bugs.md B-002.
- F04-N1: cleaner account opens the job. No payment form appears; RLS also blocks insert.

### Cross-cutting (every screen)
- X1: keyboard only: tab to nav, sign out, form fields. Visible focus ring.
- X2: 390px width: nav and forms usable.
- X3: no console errors on each screen.
- X4: labels on every input (checked in code; not tested with a screen reader).

## Known gaps (by design, not bugs yet)
- Assign dropdown empty until team invite exists.
- Calendar sync, reminders, email, account deletion, password reset: not built.
- Stripe: out of scope (manual payments only).
