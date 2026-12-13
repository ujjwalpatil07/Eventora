# Engineering instructions for Eventora

## Scope and phase gates

Read README.md and docs/ before changing behavior. The Incubyte ticket booking assessment governs acceptance. Keep project decisions distinct from its requirements. Follow docs/DEVELOPMENT_ROADMAP.md in order. Phase 0 permits documentation, governance and Git setup only. Stop after each phase and wait for explicit approval before starting the next.

Report coverage, files changed, architecture and schema changes, decisions, gaps, checks run and actual results, commit hashes and subjects, AI archive status, manual actions and readiness. Flag skipped checks and remaining risks.

## Every functional increment, including UI and bug fixes

1. **RED** — Write the smallest meaningful behavior test first. Run it and inspect the failure. Resolve unrelated environment or test errors. Commit only the failing test and necessary test support before implementation.
2. **GREEN** — Make the minimum correct change. Run the new test and relevant regressions. Commit implementation separately only after they pass.
3. **REFACTOR** — Improve structure when useful, rerun the complete relevant suite and commit real refactoring separately. Skip this commit if nothing needs improvement.

Never break working behavior to manufacture RED, implement a whole module ahead of tests, fabricate results or create empty commits. Use small descriptive subjects that explain the behavior and stage. Keep setup and documentation commits honest about their purpose. Review staged changes before committing. Never amend, squash, rebase or otherwise rewrite this history. Use original work in this fresh repository only.

## AI and Git

Credit every contributing AI tool. Every AI-assisted commit must include the Codex trailer below. Include ChatGPT whenever it contributed to planning or implementation. Add other tools by name as applicable. Leave exactly two empty lines after the last message paragraph before the contiguous trailer block. Use Git verbatim cleanup to preserve spacing and inspect the stored message.

```text
Co-authored-by: Codex <AI@users.noreply.github.com>
Co-authored-by: ChatGPT <AI@users.noreply.github.com>
```

Preserve every assessment session in prompts/ following its README. Record actual tools, uses and reflections under README's “My AI Usage”. Report missing exports immediately. Never invent evidence. Never stage secrets, real environment files, tokens, credentials, dependencies or incidental generated files. Inspect exports for permitted redactions before staging.

## Implementation standards

- Use the agreed stack, stable compatible versions and npm lockfiles. Keep dependencies minimal. Use strict TypeScript, descriptive names, small functions, ESLint and Prettier. Explain subtle invariants in comments. Apply SOLID, DRY, KISS and YAGNI pragmatically.
- Keep client/ and server/ separate. Use the auth, events and bookings modules, thin controllers, service-owned rules, centralized errors and separate app/startup. Follow docs/ARCHITECTURE.md for transaction boundaries and security. Avoid speculative layers.
- Validate untrusted input with strict Zod schemas. Allowlist writes and outputs. Enforce JWT, roles and ownership server-side. Keep secrets in environment variables and sanitize errors and logs.
- Follow docs/TEST_PLAN.md. Prefer deterministic observable behavior over coverage targets. Exercise races and rollback on isolated test replica sets. Never run destructive tests on the application database. Run affected checks locally and keep CI reproducible.
