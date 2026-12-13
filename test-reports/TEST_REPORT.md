# Eventora verification report

The last full suites ran on 13 December 2026. The application code matches revision `2b8ac36`. The submission pass added browser evidence and reviewed the repository without changing application code.

## Automated results

| Package | Files | Passed | Failed | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| API | 9 | 165 | 0 | 89.29% | 93.04% | 89.70% | 89.75% |
| React client | 10 | 36 | 0 | 94.96% | 91.31% | 96.75% | 96.20% |
| Total | 19 | 201 | 0 | — | — | — | — |

Both packages passed TypeScript, ESLint with zero warnings allowed, Prettier checks and production builds. Vitest V8 measured each package separately. See the [reproduction commands](../README.md#tests-and-quality-checks). These are local results. No remote CI result is claimed.

The server tests exercised Express with Supertest and real disposable MongoDB 8.2.11 replica sets. React Testing Library and user-event exercised the client with controlled HTTP responses at the Axios boundary. The tests cover authorization, rejected input, event management, historical prices, stale search responses, keyboard dismissal, repeat submission and error recovery.

## Authentication and authorization

The [authentication tests](../server/tests/auth.test.ts) verified normalized email uniqueness, private bcrypt hashes, expiring signed sessions and consistent login failures. The server checked the current account role on protected requests, including after a role change or account deletion. An admin claim in a token could not elevate a regular account. The admin seed refused to promote an existing user.

The [navigation tests](../client/src/App.test.tsx) covered the login redirect, return to the requested page, logout and administrator-only navigation. The booking tests verified that a different user, including an administrator, could not cancel the owner’s booking. Personal history excluded other users’ records.

## Transaction evidence

The [booking suite](../server/tests/bookings.test.ts) checks both HTTP outcomes and persisted state.

| Scenario | Observed result |
| --- | --- |
| Two buyers for the final seat | One 201 and one 409. One ticket was confirmed and availability ended at zero. |
| Booking insert failure or unsafe total | The deduction rolled back and no booking remained. |
| Competing price edit | Purchase amounts came from a consistent event price. Later edits preserved the snapshot. |
| Two cancellations of one booking | One 200 and one 409. Inventory was restored once. |
| Restoration failure or unavailable event | The status change rolled back. The booking remained confirmed. |
| Booking between an admin read and protected write | Controlled races with deletion, venue and start changes returned EVENT_LOCKED after retry. |
| Concurrent purchase, cancellation and eight added seats | Ten available and one confirmed ticket reconciled to eleven seats. |
| Capacity boundary | Seat additions reserved space for outstanding confirmations. Cancelled bookings did not reserve it twice. |

Driver-level failure injection and synchronization controlled the timing of specific writes. Transactions ran on the isolated database. The demo seed test also verified that a second run left existing records unchanged.

## Browser and persistent database checks

Chrome checked login, discovery, the purchase dialog, history, event management and the create form at 375, 768 and 1440 CSS pixels. All 18 page-width checks reported zero horizontal overflow. The [screenshots](../README.md#application-screenshots) show disposable accounts and events.

During the submission pass a new member registered, signed in, searched for Jazz, selected two tickets, confirmed the purchase, opened history and cancelled it. The browser observed the cancelled status. A subsequent login check timed out waiting for discovery after logout from history. The admin flow was checked separately from a fresh login. An administrator created Acoustic Sessions, changed its price to ₹900, increased availability from 120 to 125 and confirmed deletion. These browser checks used the React build and Express API with isolated replica sets.

Atlas verification covered the configured connection, replica-set response, ping and HTTP health check. All demo seeding, write scenarios, transaction failures and concurrency checks used isolated databases. The persistent database was excluded from destructive testing.

## Delivery audit

The final review checked the previous full-run output against the local Vitest results for all 19 files and both V8 coverage summaries. No application source or dependencies changed after that run. These counts describe that run.

In a separate signed-in Chrome check using a disposable replica set, the search for Jazz with Concert selected, venue Bengaluru and prices from ₹500 to ₹1,000 returned HTTP 200 and one event card. The [filtered results](../screenshots/search-filters.jpg) show Jazz by the Lake at ₹750.

## Test-first examples

| Behavior | RED | GREEN | Actual result |
| --- | --- | --- | --- |
| Reserve tickets | `266b9af` | `c4da117` | 14 failed initially, then 16 passed |
| Reject unsafe totals | `ed6440b` | `3ba0543` | One failed initially, then 20 passed |
| Restore seats once | `7dd270c` | `522ea7e` | Eight failed initially, then 31 passed |
| Protect event changes | `c617a49` | `98f0911` | Five failed initially, then 109 passed across booking and event suites |
| Booking dialog | `74fefdb` | `ebe38f4` | Two failed initially, then six passed across purchase and discovery |
| Admin management | `ecf5740` | `094d6d2` | Four failed initially, then nine passed across management and navigation |

GREEN counts reflect the targeted run for that commit. They overlap and are excluded from the final total as separate runs.

## Limits

Browser checks used Chrome with simulated viewport sizes. Physical devices and other browser engines remain unverified. Automated coverage gaps include process startup and shutdown, database initialization failures, defensive authentication paths, the client entry point and some dialog and error branches. Race tests cover selected interleavings, with no production load benchmark.
