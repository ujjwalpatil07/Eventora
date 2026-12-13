# Architecture and data integrity

## Boundaries

A modular monolith serves a separate React SPA. In client/, React Router maps pages, Context holds the session and Axios sends the bearer token. Keep form state local. Refresh affected data after writes. Recheck start times on screen and handle stale inventory conflicts.

In server/, separate Express app construction from configuration, database connection and listener startup. Supertest can exercise the app without production startup. Organize auth, events and bookings by feature. Add routes, controllers, services, Mongoose models, Zod schemas and types only as needed.

Route → authentication and role check where required → validation → thin controller → service → model → database. Services enforce ownership and business rules. Central middleware translates errors to the [HTTP contract](API_SPECIFICATION.md). No microservices or generic repository layer.

## Persistent MongoDB replica set

Exactly three collections. IDs are ObjectIds, timestamps are UTC dates, nullable fields start null. Use required fields otherwise.

| Collection | Fields | Indexes |
| --- | --- | --- |
| users | _id, name, email, passwordHash, role (USER or ADMIN), createdAt, updatedAt | unique normalized email |
| events | _id, eventCode, name, venue, category, dateTime, ticketPricePaise, availableSeats, deletedAt, createdAt, updatedAt | unique normalized eventCode across all rows, dateTime for discovery |
| bookings | _id, userId → users, eventId → events, tickets, unitPricePaise, totalPricePaise, status (confirmed or cancelled), bookedAt, cancelledAt | userId with bookedAt for history, eventId with status for management checks |

Build unique indexes before accepting writes. Translate duplicate key failures on insert and update. Store all amounts in INR paise and counts as safe integers. Reject unsafe products and additions. Booking totals equal tickets × captured unit price. Never recalculate from current prices. Keep cancelled records and resolve historical event references even after soft deletion.

## Write protocols

Phase 3 uses conditional single-document writes on active events. Seat additions require availableSeats ≤ Number.MAX_SAFE_INTEGER − seats in the same update as the increment. The transaction protocols below are Phase 4 work. They depend on the booking model, including the checks for confirmed bookings, reserved cancellation capacity, historical prices and races with deletion.

Use one session for every operation within each transaction. Await operations sequentially. Retry transient conflicts through the transaction helper with fresh reads and time checks. Abort on failed conditions. Respond only after commit.

- **Book** — In a transaction, atomically decrement by the validated quantity only where ID matches, deletedAt is null, dateTime is strictly future and availableSeats ≥ tickets. Use the returned event for the price snapshot. Check total, insert confirmed booking with authenticated user and booking time. Abort both changes on any failure.
- **Cancel** — In a transaction, conditionally change only the owner's confirmed booking to cancelled with cancelledAt. Increment the linked event by the stored quantity only if still before start and addition is safe. Abort on either miss. The status predicate permits one restoration even with concurrent requests.
- **Delete or change venue/start** — In a transaction check for confirmed bookings and reject restricted changes if any exist. Write the same active event document used by booking. A competing booking forces a write conflict or fails its active-event predicate. Recheck on retry. Set deletedAt for deletion. Price edits leave booking snapshots intact.
- **Add seats** — In a transaction, check that available seats plus all confirmed ticket counts plus the increment fit a safe integer. This reserves room for every cancellation. Atomically increment the active event with an overflow guard. Ordinary edits never replace inventory.

## Trust boundaries

Validate environment at startup and provide placeholder-only .env.example files during implementation. Require a persistent replica set outside tests. Restrict CORS to configured client origins. Rate-limit registration and login. Hash passwords with bcrypt and a per-password salt. Seed admins explicitly from protected environment values, never silently elevate an existing account.

Verify JWT signature, allowed algorithm and expiry, then load the current user and role. Use strict Zod schemas for untrusted data including IDs and decoded claims. Build filters and updates from allowlisted primitives, escape literal search terms and reject operator keys. Never pass raw request objects to MongoDB. Exclude hashes from projections and responses. Keep secrets, tokens and passwords out of logs. Suppress stack traces and database details in production responses.
