# Test plan

Follow [RED, GREEN and REFACTOR](../AGENTS.md) for each behavior. Phase 5 added React interaction tests at the Axios boundary and Chrome checks using an isolated replica set. Phase 6 covers full workflow regression.

## Harness

Use Vitest with fixed UTC clocks and deterministic fixtures. Exercise Express with Supertest and real Mongoose indexes on a MongoDB Memory Server replica set. Generate a separate database per worker, await indexes, reset only owned fixtures and close sessions and instances. Refuse setup or cleanup unless the URI belongs to the test instance. Never fall back to application configuration.

Use React Testing Library with accessible queries and controlled API responses. Verify the complete flow against a separate disposable environment before submission.

## Behavior matrix

| Area | Cases and expected evidence |
| --- | --- |
| Auth | Register, normalized duplicate email, invalid inputs, bcrypt hash stored and never returned, role injection rejected, safe admin provisioning, successful login, generic bad credentials and rate limit |
| Protection | Exercise every protected route with missing, malformed, tampered and expired tokens. USER denied all admin operations. ADMIN succeeds but cannot cancel another user's booking. Reject invalid IDs, unknown fields and operator injection |
| Events | Create and edit, duplicate normalized codes on both operations including deleted codes, unchanged own code allowed, ordinary seat edits rejected, confirmed bookings lock venue/start and deletion, soft deletion hides and blocks booking |
| Discovery | Empty list, future ordering, sold-out visibility, exclude past and exact start, each name/venue/category/date/price filter alone and combined, case and literal characters, inclusive and one-sided bounds, inverted ranges |
| Capacity | Admin increments by exact count, rejects zero, negative, fraction, string and unsafe addition, concurrent increments preserved |
| Booking | Persist correct owner, event, quantity, time, status, unit and total. Verify exact sellout and repeated bookings. Reject missing, zero, negative, fractional, string, unsafe or excessive tickets, unsafe total and started events without writes |
| History | Only own confirmed and cancelled records, newest first. Edit price between purchases and verify both snapshots. Retain event details after cancellation and deletion |
| Cancellation | Owner succeeds before start, restores exact count once, retains record and timestamp. Stranger, unknown booking, second attempt, exact start and past start leave state unchanged |
| SPA | Registration and login feedback, route guards, filtering, quantity modal, stale conflict, disabled Book at sellout or start, My Bookings eligibility and refresh, admin forms, delete confirmation and add-seats modal. Check loading, empty, success and failure states |

## Transaction evidence

Release concurrent requests together against the same fixture. Inspect HTTP results and re-read both collections after settlement. Avoid sleep-based ordering.

- Two buyers request the last seat. Expect one confirmation, one conflict and zero remaining seats.
- Two cancellations target one confirmed booking. Expect one success, one conflict and one restoration.
- In the isolated booking suite, delay the first admin write at the MongoDB driver boundary until a real booking commits. Deletion, venue and start changes must each retry and return EVENT_LOCKED. Never allow both deletion and a sale.
- Run a booking, a cancellation and a seat addition together. Reconcile final availability with the outstanding tickets. Check the safe integer boundary with confirmed and cancelled records.
- Force a booking insert failure after decrement and a restoration failure after status change inside real transactions using test-only model failures. Verify original stock and records survive both aborts.

Record suite commands, environment, counts, failures, coverage and manual checks against the tested revision. Review uncovered business branches before chasing percentages.
