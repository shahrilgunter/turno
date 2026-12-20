# Build log: Turno replica

| ID | date | status | missing | harder than expected |
| --- | --- | --- | --- | --- |
| shell | 2026-12-20 | done | Auth, real nav for cleaner role | create-next-app refuses capitalised folder name; scaffolded in scratchpad and copied |
| S05 jobs list | 2026-12-20 | partial | calendar view, recurring, cleaner filter, mobile check at 390px | Next 16 Cache Components needs `connection()` plus Suspense on dynamic pages |
| S06 job detail | 2026-12-20 | partial | check-in, checklist, problem report, photos, payment, chat | none |
| S04 properties | 2026-12-20 | partial | per-property prefs, calendar feed (S03), edit and delete | none |
| S13 cleaner accept | 2026-12-20 | not started | whole cleaner role | - |

Known gaps in this build:
- In-memory store: resets on restart. Replaced by replica-backend.
- `/jobs/[id]` with an unknown id returns HTTP 200 with a not-found UI (streamed). Fix before launch.
- Overlap rejection (assign a second job to a cleaner who is busy) is implemented but not clicked through in the browser.
- No screenshots saved to `replica/clone-screens/` yet, and no 390px check.
- Tailwind 4 reads the v3-style `tailwind.config.ts` through `@config`. Works in build; not checked in dev.
