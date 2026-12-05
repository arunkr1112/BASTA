Next work. 
# Project: Vidyalaya — Enterprise School Management System

Act as a Senior Frontend Architect, Senior React Engineer and Product UI/UX Engineer.

Your task is to transform the existing Vidyalaya HTML prototype into a maintainable, production-quality React frontend.

This is a frontend-only project for now. The future backend will be Java Spring Boot with REST APIs. Until the backend is available, use browser localStorage through a well-designed repository/data-access layer.

The objective is not to mechanically convert HTML into JSX. Rebuild the application using clean architecture, reusable components, consistent design patterns and realistic interactions.

---

# 1. First inspect the existing project

Before writing code:

1. Inspect the complete existing repository and its current structure.
2. Locate and inspect the existing Vidyalaya HTML prototype (`basta.html`) if it is present.
3. Understand its screens, navigation, workflows, forms, sample data, roles and interactions.
4. Identify existing functionality that should be preserved.
5. Identify incomplete, inconsistent or non-functional interactions.
6. Create a feature inventory and implementation plan.

The existing prototype is the primary reference for product scope and behaviour. Do not silently remove existing modules or workflows.

Preserve the Vidyalaya branding and visual direction:
- Warm off-white background: approximately #FBF8F2.
- Deep navy: approximately #12163A.
- Orange accent: approximately #F2A33A.
- Teal as a supporting accent.
- Fraunces for prominent headings, Inter for body text.
- Rounded cards, clean spacing and restrained enterprise SaaS styling.
- Responsive layouts for desktop, tablet and mobile.

Use the existing prototype as a reference, not as a source-code architecture.

Do not implement the entire system as one giant page or component.

---

# 2. Technology stack

Use only actively maintained, open-source libraries with suitable licences for commercial use.

Core:
- React
- TypeScript with strict mode
- Vite
- React Router
- Tailwind CSS
- shadcn/ui
- Radix UI
- Lucide React
- TanStack Query
- Zustand
- React Hook Form
- Zod
- TanStack Table
- Recharts
- date-fns
- Sonner
- clsx
- tailwind-merge
- class-variance-authority

Development and quality:
- ESLint
- typescript-eslint
- Prettier
- Vitest
- React Testing Library
- Playwright

Do not add paid or commercial-only packages.

Do not add optional libraries until their corresponding features are implemented. Examples:
- TanStack Virtual for large datasets.
- Glide Data Grid for spreadsheet-like marks entry.
- Lexical for rich text notices.
- React Big Calendar for calendar features.
- dnd-kit for drag-and-drop timetable editing.
- MapLibre GL JS for transport maps.
- Papa Parse for CSV import.
- ExcelJS for Excel exports.
- react-pdf for PDF viewing.
- @react-pdf/renderer for client-side PDF generation.
- react-dropzone for file upload interfaces.
- i18next for multilingual support.
- vite-plugin-pwa for offline/PWA functionality.
- Storybook for component documentation.
- MSW when REST API mocking becomes necessary.

Avoid unnecessary dependencies and overlapping libraries.

---

# 3. Architecture and folder structure

Use feature-based architecture.

Organize the application into:

- app: application bootstrap, providers, routing and configuration.
- components: shared reusable UI components.
- layouts: role-specific application layouts.
- features: independently organized business modules.
- services: repository interfaces and data implementations.
- store: global client-side UI and demo-session state.
- hooks: genuinely shared hooks.
- types: shared domain types.
- lib: shared utilities and formatters.
- mocks: seed data and factories.
- tests: automated tests.
- docs: architecture, design system and feature documentation.

Each feature should own its:
- pages
- components
- hooks
- schemas
- types
- services
- tests, where appropriate

Avoid circular dependencies and unnecessary cross-feature imports.

Keep business logic outside presentation components.

Create shared components only when they are genuinely reusable. Do not build an excessively generic component framework.

---

# 4. Backend-independent data architecture

This is a mandatory requirement.

The application will initially use localStorage, but later the backend will be Spring Boot.

Never access localStorage directly inside pages, components or feature hooks.

Use repository interfaces.

Example:

StudentRepository:
- getAll(filters)
- getById(id)
- create(data)
- update(id, data)
- delete(id)

Implement:
- LocalStudentRepository now.
- ApiStudentRepository later.

The feature hooks should consume the repository through a stable dependency-injection or repository-provider mechanism.

Use TanStack Query for asynchronous query state, caching, mutations, invalidation and optimistic updates where appropriate.

Keep the UI independent of the implementation of the repository.

The migration to Spring Boot should require replacing repository implementations and configuring API access, not rewriting the pages.

Create:
- repository interfaces
- localStorage implementations
- storage serialization utilities
- storage versioning
- Zod validation for persisted data
- seed data
- reset-demo-data functionality
- consistent loading, empty and error states

Use stable IDs, createdAt and updatedAt timestamps.

Use realistic relationships between entities. For example:
- Students belong to an academic year, class and section.
- Students can have one or more linked parents/guardians.
- Attendance records reference students and dates.
- Fee transactions reference students and fee heads.
- Marks reference students, exams and subjects.
- Teachers can be assigned to subjects and sections.

Avoid putting all data into one large localStorage object. Use versioned, logically separated storage keys and repositories.

Use demo-only data. Never use real student information or real credentials.

---

# 5. Application roles and layouts

The application should support distinct experiences for:

- Admin
- Principal
- Teacher
- Accountant
- Front Office
- Transport In-charge
- Librarian
- Parent
- Student
- Driver

Use shared domain modules but role-specific navigation, dashboards and layouts.

Examples:
- Admin and Principal can see management dashboards.
- Teachers can access assigned classes, attendance and marks entry.
- Accountants can access fees and financial reports.
- Parents can view their children's attendance, results, fee status and notices.
- Students can view their own timetable, assignments and results.
- Drivers can access assigned routes and relevant transport workflows.

Implement a configurable role/permission matrix for the prototype.

Do not treat frontend route guards as real security. They only simulate authorization for the demo. The future backend must enforce authentication and permissions.

Create a demo login or role switcher so reviewers can easily inspect each role.

---

# 6. Product modules

Use the existing prototype's module inventory as the source of truth.

Preserve and organize the following modules:

## Setup and configuration
- School setup
- Academic structure
- Academic calendar
- Users and access
- Staff and HR
- Students and parents
- Fee setup
- Exam setup
- Attendance and leave rules
- Timetable
- Operations masters
- Communication templates
- Integrations
- Data import
- Go-live checklist

## Daily operations
- Dashboard
- Admissions
- Attendance
- Fee collection
- Exams and marks
- Substitutions
- Transport
- Library
- Communication
- Approvals
- Reports
- Accounts and payroll
- Inventory
- Hostel

## Management and administration
- Student dashboard
- Results and report cards
- Student fees and dues
- Student health records
- Certificates and ID cards
- Year rollover
- Audit logs
- Backup and privacy
- Billing
- Support
- Roles and permissions
- Settings

Do not create disconnected placeholder pages for every feature.

Implement a working, coherent prototype with realistic navigation, data, forms and workflows.

If a feature requires a future external integration, build a clear demo state and integration boundary. Do not pretend that SMS, WhatsApp, GPS, biometrics or payment gateways are actually connected.

---

# 7. UI and component design rules

Build a consistent design system before implementing all modules.

Create reusable components for:
- Buttons
- Inputs
- Selects
- Date pickers when needed
- Dialogs
- Drawers
- Dropdowns
- Tabs
- Badges
- Cards
- Stat/KPI cards
- Page headers
- Breadcrumbs
- Filters
- Search
- Tables
- Pagination
- Empty states
- Loading states
- Error states
- Confirmation dialogs
- Toast notifications

Follow these rules:

1. All pages should use a consistent spacing system.
2. Forms should use React Hook Form and Zod.
3. Tables should use TanStack Table.
4. Charts should use Recharts.
5. Use Lucide icons consistently.
6. Use accessible labels, keyboard navigation and focus states.
7. Use confirmation dialogs for destructive operations.
8. Every interactive control must perform a real action.
9. Every form must validate, submit and show feedback.
10. Every table must support appropriate search, sorting, filtering and pagination.
11. Avoid unnecessary animations and visual clutter.
12. Make mobile layouts usable, not merely scaled-down desktop layouts.

Do not create a separate design system for each module.

---

# 8. Functional requirements

The prototype must behave like a real application.

Implement:
- Navigation between pages.
- Role-based navigation.
- Demo login and role switching.
- CRUD operations where applicable.
- Form validation.
- Search, filtering and sorting.
- Pagination.
- Detail views.
- Confirmation dialogs.
- Toast messages.
- Persistent demo data.
- Seed data.
- Reset functionality.
- Dashboard metrics derived from stored data.
- Relationships between modules.
- Appropriate empty, loading and error states.

Avoid hardcoding dashboard numbers if they can be calculated from the demo data.

Do not use fake buttons that do nothing.

If an action cannot be implemented without a backend or external integration, clearly indicate that it is simulated or unavailable in demo mode.

---

# 9. Security, privacy and production readiness

Although this is a frontend prototype, follow production-oriented practices:

- TypeScript strict mode.
- Avoid `any` unless explicitly justified.
- Validate all user inputs.
- Never store real passwords or secrets in localStorage.
- Do not expose environment secrets in frontend code.
- Sanitize untrusted rich text before rendering.
- Avoid unsafe HTML injection.
- Do not put sensitive student information in analytics.
- Keep permissions and tenant context explicit in domain models.
- Keep API and authentication boundaries replaceable.
- Add error boundaries and consistent error handling.
- Ensure responsive and accessible UI.
- Keep dependencies minimal and review their licences.

Remember: localStorage and frontend permissions are for demonstration only, not production security.

---

# 10. Testing requirements

Set up automated testing.

Unit/component tests:
- Repository behaviour.
- Validation schemas.
- Important business calculations.
- Forms.
- Shared components.

End-to-end tests:
- Demo login and role switching.
- Navigation.
- Create and edit a student.
- Mark attendance.
- Create a fee transaction.
- Enter exam marks.
- Parent viewing student information.
- Persistence after page refresh.
- Reset demo data.

Use stable test selectors and avoid brittle tests based on CSS classes.

---

# 11. Development workflow

Work in phases. Do not attempt to build every feature in a single unreviewed code-generation step.

Phase 1 — Audit and foundation:
- Inspect the prototype.
- Document feature inventory.
- Set up React, TypeScript, Vite and dependencies.
- Configure linting, formatting and testing.
- Implement the design tokens.
- Implement shared UI components.
- Implement routing and application layouts.

Phase 2 — Data and demo infrastructure:
- Define domain models.
- Define repository interfaces.
- Implement localStorage repositories.
- Add seed data.
- Add demo login and role switching.
- Add persistence and reset functionality.

Phase 3 — Core workflows:
- School setup.
- Academic structure.
- Students and parents.
- Staff.
- Admissions.
- Attendance.
- Fees.

Phase 4 — Academic and operational workflows:
- Exams and marks.
- Timetable.
- Transport.
- Library.
- Communication.
- Approvals.

Phase 5 — Management workflows:
- Dashboards and reports.
- Accounts and inventory.
- Year rollover.
- Audit logs.
- Privacy and settings.

Phase 6 — Quality:
- Responsive review.
- Accessibility review.
- Automated tests.
- Performance review.
- Error handling.
- Documentation.

At the end of every phase:
- Run the build.
- Run TypeScript checks.
- Run linting.
- Run relevant tests.
- Fix failures before proceeding.
- Update the documentation.

Do not silently skip failed checks.

You can also introduce your own phase if something is missed in this list or not in proper order.

---

# 12. Deliverables

Maintain these documents:

1. README.md — setup, scripts and developer instructions.
2. docs/architecture.md — architecture and data flow.
3. docs/design-system.md — tokens, typography and component conventions.
4. docs/feature-map.md — modules, pages and implementation status.
5. docs/local-data-model.md — entities, relationships and storage strategy.
6. docs/decisions/ — important architecture decisions.

Provide a clear status report at the end of each phase:
- What was implemented.
- What is working.
- What is incomplete.
- Tests and build results.
- Known limitations.
- Recommended next phase.

---

# 13. Definition of done

A feature is not complete merely because its page looks correct.

It is complete only when:
- It has a consistent UI.
- It has working interactions.
- It validates user input.
- It reads and writes through its repository.
- Data persists after refresh.
- It handles empty and error states.
- It has appropriate tests.
- It works on desktop and mobile.
- It respects the demo role/permission configuration.
- It does not introduce unnecessary dependencies or duplicated components.

Start by auditing the repository and prototype. Then present the proposed implementation plan and architecture. Once the audit is complete, implement Phase 1 and continue incrementally.

Prioritize maintainability, functional correctness, visual consistency and a clean future migration to Spring Boot over speed or excessive abstraction.

