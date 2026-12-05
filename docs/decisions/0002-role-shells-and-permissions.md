# ADR 0002 — Two layout shells and resource:action permissions

**Status:** accepted

## Context

The prototype has a wide sidebar app for office roles and a phone-style app for parents, teachers,
students and drivers. It also has an IAM-style Roles & Permissions panel meant for non-engineers.

## Decision

- `AppShell` (desktop) and `MobileShell` (phone-style, 440px frame on wide screens). The role's
  `shell` in `ROLE_META` decides which one renders; guards redirect mismatches.
- Permissions are `resource:action` strings. Roles are editable data seeded from defaults. A user
  may hold several roles; effective permissions are the union. Scope rules narrow a permission to
  specific records.
- Navigation and route guards filter on permissions, but this is demo authorization only.

## Consequences

- Adding a module = add resource/actions in `types/access.ts`, defaults per role, nav items.
- The backend must own real authorization; the frontend model is designed to mirror it.
