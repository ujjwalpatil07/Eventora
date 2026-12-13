# Development roadmap

Deadline supplied by the project owner — **13 December 2026, 9 PM IST**. Protect time for verification and submission. Preserve conversations and update AI disclosures continuously. Follow [phase gates and TDD](../AGENTS.md).

| Phase | Work and exit evidence |
| --- | --- |
| 0 | Review assessment and role context, agree scope, contract, data rules and tests. Commit planning only and report archive gaps |
| 1 | Scaffold client and server with stable compatible npm dependencies and lockfiles. Configure environment examples, persistent replica set connectivity, isolated test replica set, lint, format, type checks, builds and GitHub Actions. Verify isolation and CI checks |
| 2 | Drive registration, login, admin seed, authentication, role enforcement and rate limiting with tests |
| 3 | Drive event creation, updates, soft deletion, upcoming discovery, filters, admin listing and atomic seat additions with tests |
| 4 | Drive booking, history and cancellation with tests. Integrate confirmed-booking guards and cancellation capacity checks. Demonstrate booking/deletion race safety, historical prices and rollback on a replica set |
| 5 | Build responsive React flows one tested interaction at a time, including admin controls, disabled states and error recovery |
| 6 | Run integration and UI regressions. Manually verify admin creates → user searches and books → admin changes price → user checks original total and cancels → admin verifies seats and deletes. Check mobile and desktop |
| 7 | Review auth, permissions, validation, CORS, secrets, dependencies, transaction boundaries and coverage. Test-drive fixes. Rerun lint, format, types, tests and builds |
| 8 | Verify fresh setup and submission evidence below. Report remaining gaps and prepare selected handoff |

## Submission checklist

- Verify a fresh repository with its first commit after assessment receipt, original work, genuine TDD sequence and correctly spaced AI trailers.
- Complete README with prerequisites, replica set and environment setup, safe admin provisioning, commands for both apps and tests, screenshots in use, test report and detailed My AI Usage. Include actual tools, examples and personal reflection. Prepare to explain decisions in interview.
- Reconcile every session with prompts/, check permitted redactions and public link access, inspect tracked files for secrets and commit all deliverables.
- Supply a public GitHub repository link or create a private Git bundle from the repository root with `git bundle create <your-full-name>.bundle --all` and check `git bundle verify <your-full-name>.bundle`, substituting the actual name. Confirm verification succeeds before upload. The PDF shows an upload placeholder, so obtain the destination if using a bundle.
- Defer optional deployment unless mandatory evidence is complete and time remains.
