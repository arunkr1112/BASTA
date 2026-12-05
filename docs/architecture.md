# Architecture

## Goals

1. Rebuild the `basta.html` prototype as a maintainable React application, not a 1:1 JSX port.
2. Keep the UI independent of where data comes from, so moving from localStorage to the Spring
   Boot REST backend is a matter of replacing repository implementations.
3. Feature-based organisation: each module owns its pages, components, hooks, schemas and
   repository interface.

## Layers

```
Pages / components (features/*, components/*)
        │  call hooks only
        ▼
Feature hooks (TanStack Query)        e.g. useStudents(), useStudentMutations()
        │  depend on repository interfaces via useRepo('students')
        ▼
Repository interfaces (features/*/repository.ts)
        │
        ├─ Local implementations (services/local/*)  ← now: versioned localStorage stores
        └─ API implementations (services/api/*)      ← later: Spring Boot REST
```

- **Pages and components never touch `localStorage`.** The only module that does is
  `services/storage/local-store.ts`.
- **Repositories are async** (`Promise`-returning) even for localStorage, so the API versions are
  drop-in.
- **`RepositoryProvider`** (`services/repository-provider.tsx`) injects a `Repositories` object.
  Tests or the API build can pass a different object.
- **TanStack Query** owns async state: caching, invalidation and optimistic updates. Query keys are
  centralised in `lib/query-keys.ts`.
- **Zustand** holds only client/demo-session state: who is signed in, active role, sidebar state,
  theme.

## Routing

- `app/router.tsx` builds a `createBrowserRouter` tree:
  - public: `/`, `/login`
  - `RequireAuth` → `RequireShell(desktop)` → `AppShell` → feature routes
  - `RequireAuth` → `RequireShell(mobile)` → `/teacher|/parent|/student|/driver` → `MobileShell`
- Feature routes are registered in `app/routes.tsx`. Any nav item without a real route gets a
  generated placeholder so the sidebar never dead-ends during incremental delivery.
- `RequirePermission` performs a demo-only authorization check. **Route guards are not security**;
  the backend must enforce permissions.

## Roles, permissions, layouts

- Ten roles (`types/auth.ts`). Desktop roles use `AppShell` (sidebar + top bar); phone-style roles
  (teacher, parent, student, driver) use `MobileShell` (bottom tabs, centred 440px frame on wide
  screens — matching the prototype).
- Permissions are `resource:action` strings (`types/access.ts`). A user's effective permissions are
  the union of all assigned roles. Role definitions are editable data (Roles & Permissions module),
  seeded from `features/access/defaults.ts`.
- Navigation (`app/navigation.ts`) is filtered by permission at render time.

## Storage model

- `createLocalStore({ name, version, schema, seed })` returns a store bound to the key
  `vidyalaya.<name>.v<version>`.
- Data is validated with Zod on read; invalid or missing data is replaced by seed data.
- Every store registers its key so **Reset demo data** can clear exactly the app's keys.
- Collections are stored in separate keys (students, staff, fees…) rather than one blob.

## Error handling

- `ErrorBoundary` wraps each shell's outlet.
- Hooks surface errors to pages, which render `ErrorState` with a retry.
- Mutations toast failures via Sonner.

## Migration path to Spring Boot

1. Implement `services/api/*Repository` classes against the REST endpoints.
2. Build a `createApiRepositories()` factory and pass it to `RepositoryProvider`.
3. Replace the demo session store with real auth (token handling, refresh, logout).
4. Delete the local repositories and seed data, or keep them behind a `VITE_DATA_SOURCE=local`
   flag for demos.
