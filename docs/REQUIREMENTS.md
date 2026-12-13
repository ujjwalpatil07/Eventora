# Acceptance and scope

The Incubyte TDD Kata is the primary source. The apprentice description informs the emphasis on small increments, feedback, clean code and ownership. It adds no product features.

## Assignment requirements

| Area | Acceptance criteria | Phase |
| --- | --- | --- |
| Foundation | REST API with persistent storage, protected routes and a responsive HTML5, CSS3, Tailwind and React SPA | 1–5 |
| Identity | Register, log in and secure protected resources with tokens. Restrict management operations to admins | 2, 5 |
| Catalogue | Display all upcoming events. Search by name, venue, category, date range or price range | 3, 5 |
| Management | Admins create, update, delete and add seats. Each event has an ID, unique code, name, venue, category, start, ticket price and available seats. Clearly reject duplicate codes on create and update | 3, 5 |
| Booking | Choose a positive whole quantity within availability. Reject invalid requests without seat changes. Disable Book for sold-out or started events and prevent past bookings server-side. Deduct seats and store user, event, count, original total, booking time and status | 4, 5 |
| Cancellation | My Bookings shows the caller's records. Offer Cancel only for eligible bookings. Only the owner may cancel once before start. Mark cancelled and restore tickets | 4, 5 |
| Evidence | Meaningful test-first history, maintainable original code, frequent clear commits, AI credit and complete conversations, README, screenshots, test report and public repository or verified bundle | All |

See the [contract](API_SPECIFICATION.md) for all eleven routes and the [roadmap](DEVELOPMENT_ROADMAP.md) for submission checks.

## Eventora decisions

- Public signup always creates USER accounts. Seed ADMIN securely. Both roles can book for themselves.
- Use the [schema and consistency rules](ARCHITECTURE.md). Normalize codes, reserve them across soft deletion, store UTC instants and integer INR paise. Categories are Concert, Conference, Sports, Theatre and Other.
- Treat the exact start instant as closed. Allow repeated bookings, full cancellation only and price changes for future sales. Keep historical amounts. While confirmed bookings exist, lock venue and start and reject deletion. Only creation and the dedicated seat operation can supply new inventory.
- Use registration and login pages, discovery with filters and quantity modal, My Bookings and admin create/edit forms, delete confirmation and add-seats modal. Include accessible controls, responsive layouts and loading, error, success and empty states.

Exclude payments, OTP, OAuth, email notifications, seat maps, QR codes, sockets and analytics. Deployment is optional.
