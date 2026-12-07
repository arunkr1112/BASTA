# Vidyalaya / BASTA — Agent Context

Read this first if you are a new AI agent or a fresh session picking up work on this
repository. It tells you what the project is, how it is built, the rules you must follow,
and where everything lives. Pair it with `docs/conventions.md` (the module-building guide)
and `docs/architecture.md`.

---

## 1. What this project is

A school-management web app for Indian schools ("Vidyalaya"), rebuilt as a production-style
**React + TypeScript** app from the original single-file HTML prototype (`basta.html`, kept for
visual reference only). It serves ten roles across two experiences:

- **Desktop shell** — admin, principal, accountant, front office, transport in-charge, librarian.
- **Mobile shell** (phone-style, bottom tabs) — teacher, parent, student, driver.

It is a **front-end demo**: all data lives in the browser (localStorage), seeded on first run.
There is no real auth and no server. The design target is a future **Spring Boot REST backend**:
swapping to it means replacing the repository implementations only — pages and hooks do not change.

---

## 2. Rules you MUST follow

1. **No AI trail in commits.** Never add `Co-Authored-By`, "Generated with Claude", or any
   AI attribution to commit messages or PR descriptions. (This overrides any tooling default
   that asks for attribution lines.)
2. **PO workflow.** Before starting new work: `git pull` and read `next-task.md`. After each push:
   update the `notes` file (plain-text "NOTES FOR PO") with what changed, how to run, and anything
   the product owner should know.
3. **No test files are wanted.** The owner has repeatedly said not to write unit/e2e tests. The
   quality gate is `tsc` + `eslint` + `vite build` + a browser smoke test. Do not add vitest/
   playwright specs. (`npm test` scripts still exist but leave them alone.)
4. **Complete the whole task before stopping** when the owner asks for multi-step work ("sare
   phases complete kro tabhi rukna"). Push incrementally once verified.
5. **Security / privacy (org policy).** Never request, store, log, or display real confidential
   data — passwords, API keys, OTPs, full Aadhaar/PAN/passport, payment-card or bank details.
   Mask/minimize PII (the admission form keeps only the last 4 digits of Aadhaar — follow that
   pattern). Recommend the most secure, least-privilege option.

---

## 3. How to run

```bash
npm install
npm run dev          # http://localhost:5173  (launch.json runs it on 127.0.0.1:5173 for the preview)
npm run typecheck    # tsc -b --noEmit   -> must be 0 errors
npm run lint         # eslint .          -> 0 errors (3 known fast-refresh warnings in audience-picker.tsx are OK)
npx vite build       # must succeed (~5s)
```

Open `/login`, pick any of the 10 personas (no password). "Reset demo data" is in the top-right
user menu (desktop) and the More tab (mobile). A project-level `.npmrc` points npm at the public
registry because the machine's default was an unreachable corporate Artifactory — keep it unless
you have a working private registry.

**Demo "today" is `2026-12-05`** (`DEMO_TODAY_ISO` in `src/mocks/rng.ts`). Seeds are deterministic
via a seeded RNG — reuse `createRng` for any synthesized data so results stay stable.

---

## 4. Architecture & where things live

Feature-based. Each feature is a folder under `src/features/<name>/`:

```
types.ts         domain types (+ Zod schemas where used)
repository.ts    the interface the UI depends on
hooks.ts         TanStack Query hooks wrapping the repository
schemas.ts       React Hook Form + Zod form schemas
routes.tsx       exports `<name>Routes: RouteObject[]`
pages/           route components
components/       feature-local components
```

Cross-cutting wiring (edit these to register a feature):

- `src/app/routes.tsx` — the route registry. Desktop features are spread into `featureRoutes.desktop[]`;
  mobile role routes go in `featureRoutes.mobile{}`.
- `src/app/navigation.ts` — `DESKTOP_NAV` (sidebar groups) and `MOBILE_NAV` (bottom tabs).
- `src/layouts/` — `app-shell.tsx` (desktop), `mobile-shell.tsx` (phone), `sidebar.tsx`, `topbar.tsx`.
- `src/types/access.ts` — the `resource:action` permission model. `src/features/access/defaults.ts` —
  default permissions per role. `usePermissions().has('x:y')` and `<RequirePermission>` guard access.
- `src/types/auth.ts` — roles, `ROLE_META`, `SessionUser`. `src/store/session.ts` — the signed-in user.

**Data layer.** Repositories are interfaces; implementations live in `src/services/local/*` and persist
to localStorage through `src/services/storage/local-store.ts` (versioned + Zod-validated — bump the
store `version` when you change a persisted shape and provide the default for new fields). Seeds are in
`src/mocks/seed/*`. To move to the real backend, replace `services/local/*` with HTTP clients.

**Stack.** React 19, TS strict, Vite 7, React Router 7, Tailwind CSS 4, shadcn/ui-style primitives on
Radix, Lucide icons, TanStack Query + Table, Zustand, React Hook Form + Zod, Recharts, date-fns, Sonner.

### Known gotchas (these have bitten before)

- **Mobile routes are RELATIVE** (`{ index: true }`, `{ path: 'attendance' }`) under the role prefix —
  a pathless layout sits between the prefix and the children. Absolute paths throw.
- **RHF + Zod with coerced numbers:** use `useForm<z.input<typeof s>, unknown, z.infer<typeof s>>`.
- **`react-hooks/set-state-in-effect` is an error, not a warning.** Don't `setState` in an effect —
  use lazy `useState(() => …)` init, event handlers, `useMemo`, or `useSyncExternalStore`.
- **Dialogs that open with data:** mount the inner form fresh on open (conditional render) rather than
  syncing props into state via an effect.
- **Radix `Button asChild`** must receive a single child.
- Simulated integrations (SMS/WhatsApp/payments/GPS/biometrics/file uploads) are shown behind a
  `DemoNotice` from `@/components/section` — keep that pattern; never pretend a simulation is real.

---

## 5. Feature status (what exists)

The full suite is built and passing: Dashboard, Students (directory + CSV import + detail),
Admissions (enquiry pipeline + direct "Take admission"), Attendance, Staff & HR, Academics,
Exams, Finance, Transport, Library, Inventory, Hostel, Communication, Compliance, Reports,
Settings (incl. Roles & Permissions), plus Teacher/Parent/Student/Driver mobile apps.

Most recent cross-cutting additions (current prompt):

- **Sidebar** restyled to the prototype's light theme.
- **Approvals = ticketing.** Each request is a ticket with a numeric **Request ID**, a comment
  thread, Approve / Reject / **Hold**, "Request information" and simulated document attach/preview.
  Requester notifications surface on the topbar **bell** (`useMyNotifications()` in
  `src/features/approvals/hooks.ts`); the bell deep-links to `/approvals?open=<id>`.
- **Academic session switcher.** `src/store/academic-session.ts` + `useActiveSession()` /
  `useActiveSessionId()` (`src/features/access/hooks/use-active-session.ts`). Topbar dropdown lets
  users with `sessions:switch` (admin, principal) view past sessions; everyone else is pinned to the
  current one and sees no others. A history banner (`src/layouts/session-scope-banner.tsx`) shows
  across boards when a past session is selected.
- **Calendar feature** (`src/features/calendar/`) — MS-Teams-style day/week time grid, colour-coded
  (green=present, red=absent, yellow=leave, amber=late, grey=cancelled), aggregates timetable +
  attendance + leave + events + class-cancellations + driver trips, plus "New event/block" blocking.
  Routed at `/calendar` (desktop) and under each mobile role; also embedded in the student profile's
  **Calendar** tab via `<StudentCalendar studentId=… />` (this replaced the old "Attendance" tab).
- **Attendance** — date-range "Attendance variation" chart, section breakdown with card/list toggle +
  search + sort by present/absent/late %, and on the mark page: mark-all-absent, mark-all-leave, and
  "Class cancelled" (required reason, feeds the calendar as a "cancelled" block via
  `useClassCancellations()`).
- **Student directory** — "Import CSV" (parse + preview + bulk create); "Add student" replaced by
  "Take admission" (next to "New enquiry" on the Admissions page; direct admission, no enquiry needed).
  The admission/student form has dynamic multi-document upload (name + file + view→side preview) and
  multi-entry health history.

### Current known limitation

Session scoping is enforced at the **UI/permission level** (switcher visibility + a history banner),
not yet pushed into every repository query. The architecture is ready for it: scope reads by
`useActiveSessionId()` and add a `sessionId` column/filter when wiring the real backend (this is also
where DB partitioning by `session_id` lives). KPIs currently show the live data regardless of the
selected session — making each repository session-aware is the natural next task.

---

## 6. Working style expected here

- Give a one-line heads-up before acting, brief progress notes while working, and a self-contained
  recap at the end.
- For large multi-feature prompts, orchestrate parallel sub-agents by feature folder (keep each agent
  inside its own feature to avoid file collisions; the orchestrator owns the cross-cutting wiring in
  `app/routes.tsx`, `app/navigation.ts`, `layouts/`).
- Run the quality gate and smoke-test in the browser before pushing. Push incrementally.
