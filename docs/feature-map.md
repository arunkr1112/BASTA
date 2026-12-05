# Feature map and status

Source of truth for scope: the `basta.html` prototype (31 top-level menu entries, 76 sub-pages, 10
roles, 51 views). Status legend: ✅ done · 🔨 in progress · ⏳ planned (placeholder route exists).

## Foundation (Phase 1) ✅

- Vite + React + TS strict, ESLint, Prettier, Vitest, Playwright
- Design tokens, dark mode, shared primitives and components
- Routing with role shells, guards, permission-filtered navigation
- Repository provider + versioned localStorage store + reset
- Demo login / persona switcher, multi-role switching
- Roles & Permissions data model (repository, defaults, scope rules)

## Data & demo infrastructure (Phase 2) ✅

Zod domain models, repository interfaces and localStorage implementations for school, academics,
staff, students/guardians, admissions, attendance, fees, exams, approvals, audit and transport.
Deterministic cross-referenced seed (168 students, 26 staff, 21 sections, timetable, ledger,
marks, routes). TanStack Query hooks per feature, actor-aware audit logging, reset demo data,
30 unit tests.

Implementation conventions for modules: [`docs/conventions.md`](./conventions.md).

## Modules

| Area            | Page                          | Route                         | Role access (default)                 | Status |
| --------------- | ----------------------------- | ----------------------------- | ------------------------------------- | ------ |
| Overview        | Dashboard                     | `/dashboard`                  | desktop roles                         | ⏳     |
| Overview        | Approvals                     | `/approvals`                  | admin, principal (+view others)       | ⏳     |
| Students        | Directory, detail, create/edit| `/students`, `/students/:id`  | students:view / create / edit         | ✅     |
| Students        | Admissions pipeline           | `/admissions`                 | admissions:*                          | ⏳     |
| Students        | Attendance                    | `/attendance`                 | attendance:*                          | ⏳     |
| Students        | Results, fees, health, docs…  | `/students/*`                 | per resource                          | ⏳     |
| Staff           | Directory, detail             | `/staff`, `/staff/:id`        | staff:*                               | ⏳     |
| Staff           | Substitutions, payroll…       | `/staff/*`                    | staff:*                               | ⏳     |
| Academics       | Structure, timetable, calendar| `/academics/*`                | academics:*                           | ⏳     |
| Academics       | Exams & marks                 | `/exams`                      | exams:*                               | ⏳     |
| Finance         | Collection, dues, receipts…   | `/finance/*`                  | fees:*                                | ⏳     |
| Transport       | Routes, vehicles, allocation… | `/transport/*`                | transport:*                           | ⏳     |
| Library         | Catalogue, circulation…       | `/library/*`                  | library:*                             | ⏳     |
| Inventory       | Stock, purchase, assets, shop | `/inventory/*`                | inventory:*                           | ⏳     |
| Hostel          | Rooms, mess, passes, fees     | `/hostel/*`                   | hostel:*                              | ⏳     |
| Health & Safety | Visits, visitors, incidents   | `/health/*`                   | health:*                              | ⏳     |
| Communication   | Notices, messages, PTM…       | `/communication/*`            | communication:*                       | ⏳     |
| Compliance      | UDISE, affiliation, safety    | `/compliance/*`               | compliance:*                          | ⏳     |
| Reports         | Report center, management     | `/reports/*`                  | reports:*                             | ⏳     |
| Settings        | School, users, roles, audit…  | `/settings/*`                 | settings:*, audit:*                   | ⏳     |
| Mobile          | Teacher app                   | `/teacher/*`                  | teacher                               | ⏳     |
| Mobile          | Parent app                    | `/parent/*`                   | parent                                | ⏳     |
| Mobile          | Student app                   | `/student/*`                  | student                               | ⏳     |
| Mobile          | Driver app                    | `/driver/*`                   | driver                                | ⏳     |

## Prototype behaviours preserved

- Two shells: wide sidebar app vs phone-style app (440px frame on desktop).
- Role-specific home pages and navigation.
- Multi-role personas (e.g. Teacher + Librarian).
- Roles & Permissions with resource × action matrix, scope rules, custom roles.
- Demo-only integrations (SMS, WhatsApp, GPS, biometrics, payments) are labelled as simulated.

## Known gaps / not carried over from the prototype

- `contentEditable` table cells in setup pages are replaced by proper forms.
- Toast-only "fake" buttons are replaced by real actions or explicit demo notices.
