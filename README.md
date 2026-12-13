# Eventora

Eventora is a planned event ticket booking SPA for the Incubyte TDD assessment. Users will discover upcoming events, reserve tickets and cancel eligible bookings. Administrators will manage events and capacity.

**Phase 1 · Infrastructure.** The React landing screen and Express health endpoint are available. Authentication, event management and bookings are planned for later phases. Screenshots and the submission test report are still pending.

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
| server/.env | CLIENT_ORIGIN | `http://localhost:5173` (no path or trailing slash) |
| client/.env | VITE_API_URL | `http://localhost:5000/api` |

Generate a secret locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and paste the result into server/.env. Keep secrets out of Vite variables, Git and chat logs. JWT configuration is validated in preparation for Phase 2.

### Run

From the root in separate terminals, run `npm run dev --prefix server` and `npm run dev --prefix client`. Open [Eventora](http://localhost:5173) and check `Invoke-RestMethod http://localhost:5000/api/health`. The expected JSON is `{"status":"ok"}`. This public liveness check is separate from the eleven planned business endpoints. The listener starts only after replica-set verification. Use Ctrl+C to stop the processes.

### Tests and quality checks

Run these without creating any .env files or starting an application database. Integration tests download MongoDB 8.2.11 on first use and require network access for that download, disk space and a free loopback port. Each opted-in suite owns a single temporary replica set, checks its identity before cleanup and stops it after the suite.

```powershell
foreach ($package in 'server','client') {
  foreach ($check in 'typecheck','lint','format:check','test','test:coverage','build') {
    npm run $check --prefix $package
    if ($LASTEXITCODE) { throw "$package $check failed" }
  }
}
```

Both packages support `npm run dev`, `build`, `test`, `test:watch`, `test:coverage`, `typecheck`, `lint`, `format` (writes changes) and `format:check`. Run each script inside its package or append `--prefix server` or `--prefix client`. Coverage appears in the terminal and under each package's coverage/ directory as HTML and JSON. After building, use `npm start --prefix server` and `npm run preview --prefix client`. For browser API requests from preview, match CLIENT_ORIGIN to the preview URL and restart the API.

GitHub Actions runs clean installs, type checks, lint, formatting checks, tests and builds for both packages on pushes and pull requests.

## Project guide

Start with the [requirements](docs/REQUIREMENTS.md) and [roadmap](docs/DEVELOPMENT_ROADMAP.md). The [architecture](docs/ARCHITECTURE.md), [API contract](docs/API_SPECIFICATION.md) and [test plan](docs/TEST_PLAN.md) describe the intended implementation. Follow [engineering instructions](AGENTS.md) for every increment.

## My AI Usage

- **ChatGPT** contributed to the initial project plan and engineering constraints.
- **Codex** reviewed the assessment and role description, prepared the Phase 0 documents and initialized the repository. In Phase 1 it configured both packages, wrote tests and implementations for health, HTTP safeguards, configuration, the landing screen and client errors, exercised transactions and prepared CI.
- **Phase 1 reflection** — The first stricter URL validator also rejected localhost. The positive environment test exposed that regression before commit. Checking actual package resolutions also revealed a test driver advisory and a peer mismatch, which informed the dependency choices.
- **Workflow reflection so far** — Planning surfaced a race between event deletion and booking. The design now requires both operations to write the same event and includes a test for that race. Implementation and verification are still pending.

Update this section with actual uses, corrections and personal reflections throughout development. [Conversation archive](prompts/) pending original sessions or public links.
