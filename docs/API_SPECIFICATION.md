# REST contract

Paths and access follow the assessment. Field names, validation limits, range boundaries and response conventions below are Eventora decisions.

Phase 4 implements the eleven mandatory operations and one supplementary admin listing. All booking calls require a Bearer token and derive the owner from the authenticated account.

## Wire format

JSON over HTTP. Success wraps the indicated value in `{"data": ...}`. Errors use `{"error":{"code":"INVALID_INPUT","message":"Tickets must be a positive whole number","fields":{"tickets":"Expected an integer of at least 1"}}}`. Code and message are strings. Optional fields map invalid field names to messages. Never include sensitive values.

Public routes need no token. Member routes accept USER or ADMIN via `Authorization: Bearer <JWT>`. Admin routes additionally require ADMIN. Event paths use event IDs and cancellation uses a booking ID. IDs are 24 hexadecimal characters. Reject unknown properties, invalid JSON, arrays in place of objects, repeated query keys and unexpected bodies or queries.

## Schemas

All listed fields required unless marked optional. Trim non-password strings and reject blank values. Instants are ISO 8601 strings with explicit timezone, returned in UTC. Amounts and seat counts are nonnegative safe JSON integers. Positive counts start at one.

- **Credentials** — email (valid address, lowercase, ≤254 characters), password (8 or more characters, ≤72 UTF-8 bytes, never trimmed). **Signup** adds name (1–100 characters). Reject role and protected fields.
- **User** — id, name, email, role (USER or ADMIN). **Session** — user (User), token (signed JWT string), expiresAt (instant).
- **Details** — eventCode (uppercase after trimming, 1–32 ASCII letters, digits or hyphens), name and venue (each 1–150 characters), category (Concert, Conference, Sports, Theatre or Other), dateTime (instant), ticketPricePaise (amount). **Create** adds availableSeats (count). **Edit** requires all Details and excludes availableSeats. New or changed starts must be future.
- **Event** — Create fields plus id, deletedAt (instant or null), createdAt and updatedAt (instants).
- **Booking** — id, userId, eventId, tickets (positive count), unitPricePaise and totalPricePaise (amounts), status (confirmed or cancelled), bookedAt (instant), cancelledAt (instant or null). **HistoryItem** adds event (Event, including soft-deleted records). Use booking amounts for display.
- **Filters** — optional name and venue (literal case-insensitive substrings, 1–150 characters), category (exact enum), from and to (instants), minPricePaise and maxPricePaise (unsigned decimal strings parsed as safe integers). Combine with AND. Bounds are inclusive and may be open-ended. Reject inverted ranges. No filters means all upcoming events.

## Operations

Both discovery routes exclude deleted and started events, include sold-out events and sort by start then ID ascending. History includes both statuses, ordered by bookedAt then ID descending. A dash indicates no body or query.

| Method and path | Access | Input | Success data | Specific failures |
| --- | --- | --- | --- | --- |
| POST /api/auth/register | Public | Signup | 201 User (USER) | 409 EMAIL_TAKEN |
| POST /api/auth/login | Public | Credentials | 200 Session | 401 INVALID_CREDENTIALS |
| GET /api/events | Member | — | 200 Event[] | Common only |
| GET /api/events/search | Member | Filters query | 200 Event[] | 400 INVALID_INPUT |
| GET /api/events/admin | Admin | — | 200 Event[] | Common only |
| POST /api/events | Admin | Create | 201 Event | 409 EVENT_CODE_TAKEN |
| PUT /api/events/:id | Admin | Edit | 200 Event | 409 EVENT_CODE_TAKEN or EVENT_LOCKED |
| DELETE /api/events/:id | Admin | — | 200 Event with deletedAt | 409 EVENT_LOCKED |
| POST /api/events/:id/add-seats | Admin | `{"seats":50}` positive count | 200 Event | 409 CAPACITY_OVERFLOW |
| POST /api/events/:id/book | Member | `{"tickets":2}` positive count | 201 Booking | 409 INSUFFICIENT_SEATS, EVENT_STARTED or TOTAL_OVERFLOW |
| GET /api/bookings/me | Member | — | 200 HistoryItem[] | Common only |
| POST /api/bookings/:id/cancel | Member, owner only | — | 200 Booking (cancelled) | 403 NOT_OWNER, 409 ALREADY_CANCELLED, EVENT_STARTED or CAPACITY_OVERFLOW |

`GET /api/events/admin` is a supplementary Eventora endpoint. It includes started and past events, excludes deleted events and uses the same ascending start and ID order as discovery. Admins using either discovery route still see only upcoming events.

## Booking integration

Send only `{"tickets":2}` when booking. A successful purchase returns a confirmed Booking with cancelledAt set to null. Repeated orders are separate purchases. A cancellation takes the booking ID and an empty request and returns the complete Booking with cancelled status and a UTC cancelledAt. The server accepts neither a partial quantity nor an ownership override.

For history, use unitPricePaise and totalPricePaise from each booking. The nested event reflects current details, which can include a new price or a deletion timestamp. An owner can cancel only a confirmed booking before event.dateTime. The exact start instant is closed for purchases and cancellations. Recheck history after a conflict. A repeated cancellation returns `409` with `{"error":{"code":"ALREADY_CANCELLED","message":"Booking is already cancelled"}}`.

## Common failures

- 400 INVALID_INPUT for malformed IDs, schemas or ranges. Invalid quantities leave inventory unchanged.
- 401 UNAUTHENTICATED for missing, invalid or expired bearer credentials. Login uses the same generic credential error for unknown email and wrong password.
- 403 FORBIDDEN for a non-admin on admin routes.
- 404 NOT_FOUND for unknown IDs or soft-deleted events on event operations.
- 409 conflicts above include actionable messages. EVENT_LOCKED means confirmed bookings prevent deletion or a venue/start change. EVENT_CODE_TAKEN identifies the duplicate code field even on update.
- 429 RATE_LIMITED on excessive auth attempts. 500 INTERNAL_ERROR for unexpected failures with a generic message.
