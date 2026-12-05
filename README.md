# Vidyalaya — School Management System (frontend)

Production-quality React frontend for the Vidyalaya school ERP. Rebuilt from the single-file
clickable prototype in [`basta.html`](./basta.html) (kept for reference only — not part of the
build).

- Frontend only for now. Data lives in the browser (localStorage) behind a repository layer so the
  future Spring Boot REST backend can be plugged in by swapping repository implementations.
- Demo data only. No real student information, no real credentials.

## Stack

React 19 · TypeScript (strict) · Vite 7 · React Router 7 · Tailwind CSS 4 · shadcn/ui-style
primitives on Radix · Lucide icons · TanStack Query · TanStack Table · Zustand · React Hook Form +
Zod · Recharts · date-fns · Sonner

Quality: ESLint (typescript-eslint, react-hooks) · Prettier · Vitest + Testing Library · Playwright

## Getting started

```bash
npm install
npm run dev          # http://localhost:5173
```

> The repo ships a project-level `.npmrc` that points at the public npm registry. Remove it if your
> environment needs a private registry.

## Scripts

| Script                | What it does                                   |
| --------------------- | ---------------------------------------------- |
| `npm run dev`         | Vite dev server with HMR                       |
| `npm run build`       | Type-check and production build to `dist/`     |
| `npm run preview`     | Serve the production build                     |
| `npm run typecheck`   | `tsc -b --noEmit`                              |
| `npm run lint`        | ESLint                                         |
| `npm run format`      | Prettier (write)                               |
| `npm run test`        | Vitest unit/component tests                    |
| `npm run test:e2e`    | Playwright end-to-end tests (starts dev server)|
| `npm run check`       | typecheck + lint + unit tests                  |

## Demo sign-in

Open `/login` and pick a persona. There is no password — it is a role switcher for reviewers.
Personas: Admin, Principal, Teacher (+ Librarian), Accountant, Front Office, Transport In-charge,
Librarian, Parent, Student, Driver. Multi-role users can switch roles from the top-right menu.

**Reset demo data** from the user menu clears all `vidyalaya.*` localStorage keys and reseeds.

## Project layout

```
src/
  app/          bootstrap: providers, router, route registry, navigation config, guards
  components/   shared UI (page header, data table, stat card, empty/error/loading states…)
    ui/         low-level primitives (button, input, dialog, table, tabs…)
  layouts/      AppShell (desktop sidebar) and MobileShell (phone-style roles)
  features/     one folder per business module: pages, components, hooks, schemas, types, repository
  services/     repository interfaces + localStorage implementations, storage utilities
  store/        Zustand stores for demo session and UI preferences
  hooks/        genuinely shared hooks
  lib/          utilities and formatters
  types/        shared domain types (roles, permissions)
  mocks/        seed data and demo personas
tests/
  setup.ts, unit/, e2e/
docs/           architecture, design system, feature map, data model, decisions
```

See [`docs/architecture.md`](./docs/architecture.md) for the data flow and
[`docs/feature-map.md`](./docs/feature-map.md) for implementation status.
