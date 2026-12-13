# Eventora

Eventora is a planned event ticket booking SPA for the Incubyte TDD assessment. Users will discover upcoming events, reserve tickets and cancel eligible bookings. Administrators will manage events and capacity.

**Phase 0 · Planning only.** There is no runnable application or test suite yet. Local setup for both apps, screenshots and a test report are due before submission.

## Planned stack

| Area | Tools |
| --- | --- |
| Client | HTML5, CSS3, React, Vite, TypeScript, Tailwind CSS, Lucide React, React Router, Axios, React Context |
| Server | Node.js, Express, TypeScript, Mongoose, Zod, JWT Bearer tokens, bcrypt |
| Storage | Persistent MongoDB replica set |
| Tests | Vitest, React Testing Library, Supertest, MongoDB Memory Server replica set for isolated integration tests only |
| Workflow | npm, ESLint, Prettier, GitHub Actions |

## Project guide

Start with the [requirements](docs/REQUIREMENTS.md) and [roadmap](docs/DEVELOPMENT_ROADMAP.md). The [architecture](docs/ARCHITECTURE.md), [API contract](docs/API_SPECIFICATION.md) and [test plan](docs/TEST_PLAN.md) describe the intended implementation. Follow [engineering instructions](AGENTS.md) for every increment.

## My AI Usage

- **ChatGPT** contributed to the initial project plan and engineering constraints.
- **Codex** reviewed the assessment and role description, prepared the Phase 0 documents and initialized the repository.
- **Workflow reflection so far** — Planning surfaced a race between event deletion and booking. The design now requires both operations to write the same event and includes a test for that race. Implementation and verification are still pending.

Update this section with actual uses, corrections and personal reflections throughout development. [Conversation archive](prompts/) pending original sessions or public links.
