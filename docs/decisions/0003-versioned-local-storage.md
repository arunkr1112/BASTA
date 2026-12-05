# ADR 0003 — Versioned, validated localStorage stores

**Status:** accepted

## Decision

- One key per collection: `vidyalaya.<name>.v<version>`.
- Zod schema validates on read; invalid data is replaced by seed data rather than crashing.
- Keys are registered so "Reset demo data" can clear only the app's keys.
- No migrations: bump the version to discard old data (acceptable for demo data).

## Consequences

- Robust against schema changes during development.
- `localStorage` is accessed in exactly one module.
