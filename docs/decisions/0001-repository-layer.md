# ADR 0001 — Repository layer between UI and storage

**Status:** accepted

## Context

The backend (Spring Boot, REST) does not exist yet. The prototype must run entirely in the browser
today and migrate to the API later without rewriting pages.

## Decision

- Every feature defines a repository interface (`features/<x>/repository.ts`) with async methods.
- `services/local/*` implements them on top of `createLocalStore` (versioned localStorage + Zod).
- A `RepositoryProvider` injects a `Repositories` bag; hooks call `useRepo('name')`.
- UI state for async data goes through TanStack Query with centralised keys.

## Consequences

- Pages are unaware of storage. Swapping to `services/api/*` is a factory change.
- Local implementations can throw `NotFoundError`/`ConflictError`; hooks map them to toasts.
- Tests can inject in-memory repositories.
