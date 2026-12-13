# Eventora

Eventora is an event ticket booking project for the Incubyte TDD assessment. Users can discover upcoming events, reserve tickets and cancel eligible bookings through the API. Administrators manage events and capacity.

[201 automated tests passed](test-reports/TEST_REPORT.md) · [Local setup](#local-setup) · [API contract](docs/API_SPECIFICATION.md) · [Screenshots](#application-screenshots)

## Using Eventora

- `/` opens login or discovery. Create a user at `/register`, then sign in at `/login`.
- `/events` supports search, category, venue, local calendar dates and INR prices. Select Book, choose a quantity and confirm.
- `/my-bookings` keeps original purchase amounts. Confirm full cancellation before the start to release seats.
- Administrators use `/admin/events` to create events, edit details, add seats and confirm deletion. Unknown paths show a recovery link.

**Optional demo events** — Check that server/.env points to your intended development replica set with NODE_ENV=development. Explicitly run `npm run seed:events --prefix server` to insert nine future events across five categories, including a sold-out show. Existing DEMO- codes stay unchanged, even after soft deletion. Repeating this command will not renew dates. Startup never runs it.

## Application screenshots

Captured in Chrome using disposable demo accounts and a local replica set. Open an image for full resolution.

![Explore Events with search, filters and available tickets](screenshots/discovery.jpg)

Searching for **Jazz** in **Concert**, with a Bengaluru venue and a ₹500–₹1,000 price range, returns one matching demo event.

![Search and filtering with a single matching concert](screenshots/search-filters.jpg)

| Log in | Register |
| --- | --- |
| ![Login screen](screenshots/login.jpg) | ![Create account form](screenshots/registration.jpg) |
| **Confirm two tickets** | **My Bookings** |
| ![Two tickets with a total of ₹1,500](screenshots/booking.jpg) | ![Booking reference and historical total](screenshots/my-bookings.jpg) |
| **Manage Events** | **Create event** |
| ![Admin event list with seat counts and actions](screenshots/admin.jpg) | ![Create event dialog with sample details](screenshots/create-event.jpg) |

<details>
<summary>Mobile discovery at 375 pixels</summary>

![Mobile navigation, search and event card](screenshots/mobile.jpg)

</details>

## Architecture and database design

React Router maps pages to feature components. AuthContext manages the session and typed Axios services call Express. The API authenticates each protected request, checks roles and ownership, validates inputs with Zod and delegates database changes to Mongoose services. Central error handling returns a consistent JSON envelope.

| Collection | Stored data and indexes |
| --- | --- |
| users | Unique normalized email, name, bcrypt password hash, role and timestamps |
| events | Unique normalized event code, name, venue, category, indexed UTC start, price in paise, available seats and soft deletion timestamp |
| bookings | User and event references, quantity, captured unit and total prices, status, booking and cancellation times. Compound indexes support user history and confirmed bookings by event. |

Booking and cancellation commit inventory and booking changes in one replica-set transaction. Protected administrative changes write the same event document so competing writes retry against fresh data. The [architecture notes](docs/ARCHITECTURE.md) describe the conditions and numeric limits.

## Stack

| Area | Tools |
| --- | --- |
| Client | HTML5, CSS3, React, Vite, TypeScript, Tailwind CSS, Lucide React, React Router, Axios, React Context |
| Server | Node.js, Express, TypeScript, Mongoose, Zod, JWT Bearer tokens, bcrypt |
| Storage | Persistent MongoDB replica set |
| Tests | Vitest, React Testing Library, Supertest, MongoDB Memory Server replica set for isolated integration tests only |
| Workflow | npm, ESLint, Prettier, GitHub Actions |

## Local setup

Use Node.js 24.x (tested with 24.20.0 and npm 12.2.3). Both packages have independent lockfiles. From the repository root in PowerShell, run the following on first setup. Skip copying any existing environment file.

```powershell
if (!(Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
if (!(Test-Path client/.env)) { Copy-Item client/.env.example client/.env }
npm ci --prefix server
npm ci --prefix client
```

### Application database

Use a persistent MongoDB replica set. For a **new local development database**, install MongoDB Community Server and mongosh, ensure both are on PATH, and start the following loopback-only instance in a dedicated terminal at the repository root. Keep this terminal running. Port 27018 avoids a typical standalone service on 27017.

```powershell
New-Item -ItemType Directory -Force .mongodb/eventora
mongod --dbpath .mongodb/eventora --replSet rs0 --bind_ip localhost --port 27018
```

In another terminal, initiate this new set **once**. Wait for the second command to print true before starting the API.

```powershell
mongosh --port 27018 --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27018"}]})'
mongosh --port 27018 --eval 'db.hello().isWritablePrimary'
```

For Atlas instead, use a replica-set cluster, restrict network access to your IP and give the application user read/write access to the Eventora database. Use its driver URI with the database name and URL-encoded credentials in server/.env only.

### Environment

| File | Variable | Development value |
| --- | --- | --- |
| server/.env | NODE_ENV, PORT | `development`, `5000` |
| server/.env | MONGODB_URI | `mongodb://localhost:27018/eventora?replicaSet=rs0` or your Atlas URI |
| server/.env | JWT_SECRET | Private random value of at least 32 characters |
| server/.env | JWT_EXPIRES_IN | `1h` (positive number with s, m, h or d suffix) |
| server/.env | CLIENT_ORIGIN | `http://localhost:5174` (no path or trailing slash) |
| client/.env | VITE_API_URL | `http://localhost:5000/api` |

Generate a secret locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and paste the result into server/.env. Keep secrets out of Vite variables, Git and chat logs.

### Run

From the root in separate terminals, run `npm run dev --prefix server` and `npm run dev --prefix client -- --port 5174 --strictPort`. Open [Eventora](http://localhost:5174) and check `Invoke-RestMethod http://localhost:5000/api/health`. The expected JSON is `{"status":"ok"}`. This public liveness check is separate from the eleven business endpoints. The listener starts after replica-set verification and index initialization for users, events and bookings. Use Ctrl+C to stop the processes.

## REST API

All eleven assessment operations are listed below. Success responses wrap the result in `data`. Failure responses contain `error.code` and `error.message`.

### Authentication

- `POST /api/auth/register` accepts name, email and password.
- `POST /api/auth/login` accepts email and password.


Send JSON to the running API. Registration accepts only name (1–100 characters), email and password. Email is trimmed and lowercased. Passwords are never trimmed and must be at least 8 characters and at most 72 UTF-8 bytes. The server stores a salted bcrypt hash with cost 12. Both endpoints allow 10 attempts per IP per 15 minutes each, per server process.

From PowerShell 7, use a disposable development account with a unique address. Skip the registration line for an existing account. These requests write to your configured application database.

```powershell
$api = 'http://localhost:5000/api'
$credentials = @{ email = 'ana@example.test'; password = Read-Host 'Development password' -MaskInput }
$signup = @{ name = 'Ana' } + $credentials
Invoke-RestMethod "$api/auth/register" -Method Post -ContentType 'application/json' -Body ($signup | ConvertTo-Json)
$session = (Invoke-RestMethod "$api/auth/login" -Method Post -ContentType 'application/json' -Body ($credentials | ConvertTo-Json)).data
$session.user
Remove-Variable credentials, signup, session
```

Registration returns 201 with `data` containing the USER profile (id, name, email and role). Login returns 200 with `data.user`, `data.token` and `data.expiresAt`. Wrong passwords and unknown emails share a 401 response. See the [API contract](docs/API_SPECIFICATION.md) for errors.

Protected requests use `Authorization: Bearer <token>`. The server verifies HS256, expiry and the user ID, then loads the current database role. The React provider restores a JWT and role hint from sessionStorage for the current tab. Profile details and passwords are not persisted. Client-side roles only control navigation. Same-origin JavaScript can read sessionStorage, so XSS could steal the token. Logout removes the local session and does not revoke a copied JWT before expiry. A 401 for the active token clears the session. A 403 preserves it.

### Provision an administrator

Use a dedicated email. Set MONGODB_URI in server/.env as above. With the persistent replica set running, run the following from the project root in a separate PowerShell 7 terminal. The API does not need to be running.

```powershell
$env:ADMIN_NAME = Read-Host 'Admin name'
$env:ADMIN_EMAIL = Read-Host 'Admin email'
$env:ADMIN_PASSWORD = Read-Host 'Admin password' -MaskInput
try {
  npm run seed:admin --prefix server
  if ($LASTEXITCODE) { throw 'Admin provisioning failed' }
} finally {
  Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
}
```

The seed validates the same input as registration and inserts only if the address is unused. A repeat run leaves an existing admin unchanged. A USER at that address causes a failure. The script closes the connection on exit. Leave the optional ADMIN_* entries blank outside provisioning.

### Events

All event calls require a Bearer token. Use the [API contract](docs/API_SPECIFICATION.md) for field limits and error codes.

- Members can list upcoming events with `GET /api/events` or search with `GET /api/events/search?name=jazz&category=Concert&maxPricePaise=25000`. Sold-out events stay visible. Search combines literal text, category and inclusive date and price filters.
- Admins can also use the supplementary `GET /api/events/admin` to see non-deleted events at any start time. All lists sort by start and then ID ascending.
- Admins create events with `POST /api/events`. For example, send the following JSON for a future concert priced at ₹250 per ticket.

```json
{
  "eventCode": "live-1",
  "name": "Jazz Night",
  "venue": "Hall A",
  "category": "Concert",
  "dateTime": "2030-03-04T17:30:00+05:30",
  "ticketPricePaise": 25000,
  "availableSeats": 30
}
```

Creation returns 201 with the event in `data`, including its ID, normalized code `LIVE-1`, UTC start `2030-03-04T12:00:00.000Z`, timestamps and null deletedAt. Use that ID in the admin operations below.

- `PUT /api/events/:id` requires all editable details above, omitting availableSeats. A changed start must be in the future.
- `POST /api/events/:id/add-seats` with `{"seats":50}` atomically adds 50 seats, returning the new total in `data.availableSeats`.
- `DELETE /api/events/:id` sets deletedAt. The event code stays reserved and subsequent mutations return 404.

While any booking is confirmed, deleting the event or changing its venue or start returns 409 EVENT_LOCKED. Price edits apply to new purchases. Adding seats reserves enough capacity for every confirmed ticket to be restored safely.

### Booking and cancellation

Use the same Bearer header as discovery. Both roles may buy tickets. Pass only the inputs below. The server derives the owner from authentication and reads the price from MongoDB.

| Operation | Input | Success |
| --- | --- | --- |
| `POST /api/events/:id/book` | Event ID and `{"tickets":2}` | 201 with a confirmed booking in `data` |
| `GET /api/bookings/me` | No body or query | 200 with the caller's history in `data`, newest first |
| `POST /api/bookings/:id/cancel` | Booking ID, no body or query | 200 with the retained cancelled booking in `data` |

For example, buying two ₹250 tickets yields a response like this.

```json
{
  "data": {
    "id": "000000000000000000000003",
    "userId": "000000000000000000000001",
    "eventId": "000000000000000000000002",
    "tickets": 2,
    "unitPricePaise": 25000,
    "totalPricePaise": 50000,
    "status": "confirmed",
    "bookedAt": "2030-03-01T12:00:00.000Z",
    "cancelledAt": null
  }
}
```

The [booking client](client/src/services/bookings.ts) unwraps responses via `bookTickets(eventId, 2)`, `myBookings()` and `cancelBooking(bookingId)`. Each history item adds the current event record, even after soft deletion. Display the booking's unit and total prices. Offer cancellation only for confirmed records while the event start is strictly in the future. The server checks ownership, time and status again. Cancellation sets status to `cancelled`, fills cancelledAt and restores the full quantity once.

Each booking or cancellation commits both writes together. Competing operations write the same event document, so a conflicting transaction retries against fresh state. See the [write protocols](docs/ARCHITECTURE.md) and [error codes](docs/API_SPECIFICATION.md). Refresh availability and history after a successful change or inventory conflict.

## Tests and quality checks

The latest full local run passed **165 server tests and 36 client tests**, with zero failures. Line coverage reached 89.75% on the server and 96.20% on the client. Both packages passed type checks, lint, formatting and production builds. See the [test report](test-reports/TEST_REPORT.md) for coverage, browser checks and transaction results.

Tests preceded implementation. A failing test was committed separately from the change that made it pass. Refactoring followed when it improved the code. For example, `7dd270c` specified cancellation and rollback before `522ea7e` implemented both writes in a transaction. On the client, `74fefdb` exercised quantity limits and submission locking before `ebe38f4` connected the dialog to the booking API.

Run these without creating any .env files or starting an application database. Integration tests download MongoDB 8.2.11 on first use and require network access for that download, disk space and a free loopback port. Each opted-in suite owns a single temporary replica set, checks its identity before cleanup and stops it after the suite.

```powershell
foreach ($package in 'server','client') {
  foreach ($check in 'typecheck','lint','format:check','test:coverage','build') {
    npm run $check --prefix $package
    if ($LASTEXITCODE) { throw "$package $check failed" }
  }
}
```

Both packages support `npm run dev`, `build`, `test`, `test:watch`, `test:coverage`, `typecheck`, `lint`, `format` (writes changes) and `format:check`. Run each script inside its package or append `--prefix server` or `--prefix client`. Coverage appears in the terminal and under each package's coverage/ directory as HTML and JSON. After building, use `npm start --prefix server` and `npm run preview --prefix client`. For browser API requests from preview, match CLIENT_ORIGIN to the preview URL and restart the API.

GitHub Actions runs clean installs, type checks, lint, formatting checks, tests and builds for both packages on pushes and pull requests.

## Known limitations

- A persistent MongoDB replica set is required for transactions. A standalone MongoDB server cannot run this application.
- Booking confirms tickets directly. Payments, partial cancellation and assigned seating are outside the scope of this kata.
- History preserves purchase amounts and displays the current event details. A later event edit can change the displayed name.
- Browser verification covered Chrome at desktop, tablet and mobile widths. Other engines and physical devices were outside the verification run.

## Project guide

Start with the [requirements](docs/REQUIREMENTS.md) and [roadmap](docs/DEVELOPMENT_ROADMAP.md). The [architecture](docs/ARCHITECTURE.md), [API contract](docs/API_SPECIFICATION.md) and [test plan](docs/TEST_PLAN.md) describe the implementation. Follow [engineering instructions](AGENTS.md) for every increment.

## My AI Usage

**ChatGPT** helped break the assignment into acceptance criteria, architecture decisions and prompts for each development phase. The planning work covered how the React client would use the REST API, how to preserve purchase prices and who could cancel a booking. It also identified the race between a purchase and an administrative change. See the [shared ChatGPT conversation](prompts/chatgpt.md).

**Codex** reviewed the brief, created the project documentation and scaffolded both TypeScript packages. It implemented the Express API, Mongoose models, transaction logic, React pages, typed client services and development seeds. It wrote and ran Vitest, Supertest and React Testing Library tests, inspected failures, ran build and quality checks, captured Chrome screenshots and prepared this README and the [test report](test-reports/TEST_REPORT.md).

**How changes were controlled.** [AGENTS.md](AGENTS.md) required a failing test and a separate implementation commit for each functional increment. Manual approvals set the scope for successive phases. Codex ran targeted tests before committing fixes, then checked types, lint, formatting, builds and the full suites. It kept refactoring focused on shared behavior such as list loading, submission locking and confirmation dialogs. The [test report](test-reports/TEST_REPORT.md#test-first-examples) links each example to its Git history.

**Benefits and limitations.** AI helped turn edge cases into repeatable tests. A controlled race let a purchase commit between an admin read and write. That test showed why the service must check bookings again after a write conflict. Generated code also needed correction. One test found that Express could ignore a plain-text request body and proceed with a full cancellation. The fix rejects unexpected payloads. A keyboard test caught a dialog trying to focus a disabled button. The dialog now focuses the ticket input.

### Personal Reflection

Using AI significantly accelerated my development workflow while allowing me to focus on requirements, architectural decisions, business rules, and implementation quality. Instead of asking AI to generate the entire application in one prompt, I divided the project into structured phases, reviewed completion reports, and approved each phase before proceeding.

I actively participated in technical decision-making, database configuration, administrator provisioning, troubleshooting, and repository management. The assessment helped me strengthen my understanding of test-driven development, transaction safety, concurrent booking operations, and the importance of maintaining a meaningful Git history.

One of my key learnings was that AI-generated code should not be accepted blindly. Clear instructions, meaningful tests, verification, and human oversight are essential for producing reliable and maintainable software. AI served as a development partner rather than a replacement for engineering judgment.

The [Codex conversation archive](prompts/codex/) is pending original exports or public share links.
