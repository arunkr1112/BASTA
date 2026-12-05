# Feature implementation conventions

Read this before adding a module. The **Students** feature (`src/features/students/`) is the
reference implementation — copy its structure and patterns.

## Folder layout per feature

```
src/features/<feature>/
  types.ts        Zod schemas + TS types (persisted shapes)        ← exists for Phase 2 domains
  repository.ts   Repository interface                             ← exists for Phase 2 domains
  hooks.ts        TanStack Query hooks + mutations                 ← exists for Phase 2 domains
  schemas.ts      Form schemas (Zod) + default values              ← you add
  routes.tsx      `export const <feature>Routes: RouteObject[]`     ← you add
  pages/          One file per page: <name>-page.tsx exporting <Name>Page
  components/     Feature-only components (forms, dialogs, cells)
```

Register routes in `src/app/routes.tsx` (`featureRoutes.desktop` / `featureRoutes.mobile`).
Paths must match `src/app/navigation.ts` exactly, otherwise a placeholder route shadows yours.

## Data access

- **Never** import from `src/services/local/*` or touch `localStorage` in pages/components.
- Use the feature hooks: `useStudents()`, `useStudentMutations()`, `useAcademicsLookup()`,
  `useStaffLookup()`, `useStudentsLookup()`, `useTransportLookup()`, etc. (`src/features/*/hooks.ts`).
- Mutations are built with `useRepoMutation` (`src/lib/use-repo-mutation.ts`): they invalidate
  queries, toast on success, and toast repository errors. Use `mutateAsync` when you need to
  navigate after success.
- Lookups: `useAcademicsLookup().sectionLabel(sectionId)` → `"Class 1-A"`,
  `.className(classId)`, `.subjectName(id)`, `.sectionsOf(classId)`;
  `useStaffLookup().name(staffId)`; `useStudentsLookup().get(id)`.
- "Today" for demo data is `DEMO_TODAY_ISO` (`src/mocks/rng.ts`) = `2026-12-05`. Use
  `todayISO()` from `src/lib/format.ts` for real-time dates in forms, but default date pickers on
  operational pages (attendance, collection, substitutions) to `DEMO_TODAY_ISO` so seed data shows.

## Pages

- Wrap every page in `PageHeader` (`eyebrow` = sidebar group, `title`, `description`, `actions`,
  `breadcrumbs` for nested pages).
- Loading: `PageSkeleton` / `TableSkeleton`. Errors: `ErrorState` with `onRetry`. Empty:
  `EmptyState` (`compact` inside cards).
- Tables: `DataTable` from `src/components/data-table.tsx` (TanStack). Pass `columns`, `data`,
  `loading`, `toolbar` (filters), `onRowClick`, `getRowId`, `testId`.
- Group content in `Section` (`src/components/section.tsx`); key/value facts in `KeyValueList`.
- KPIs: `StatCard` inside `StatGrid`.
- Status chips: `StatusBadge` (maps common statuses to colours).
- Person rows: `PersonCell` (`src/features/shared/components/person-cell.tsx`).
- Class/section filters: `ClassSelect`, `SectionSelect`, `SectionPicker`
  (`src/features/shared/components/class-section-select.tsx`).
- CSV export: `downloadCsv` (`src/lib/csv.ts`). Money: `formatINR`. Dates: `formatDate`.
- Destructive or irreversible actions go through `ConfirmDialog`.
- Create/edit: a dedicated page for big forms (student), a `Dialog`/`Sheet` for small ones.
- Permission-gate actions with `usePermissions().has('resource:action')` and routes with
  `<RequirePermission permission="...">` in `routes.tsx`.
- Simulated integrations (SMS, WhatsApp, GPS, payment gateway, biometrics, printing): perform the
  local action (log it, update status) and show `DemoNotice` explaining that the external call is
  simulated. **No buttons that only toast.**

## Forms

- React Hook Form + Zod via `src/components/ui/form.tsx` (`Form`, `FormField`, `FormItem`,
  `FormLabel`, `FormControl`, `FormMessage`, `FormDescription`) with `zodResolver`.
- Put the schema and `empty<Thing>Form` defaults in `schemas.ts`.
- Inputs: `Input`, `Textarea`, `Select` (`onValueChange={field.onChange} value={field.value}`),
  `Checkbox` (`checked`/`onCheckedChange`), `Switch`, `RadioGroup`. Dates use `<Input type="date">`.
- Validate at the boundary; show inline `FormMessage`; disable submit while pending
  (`<Button loading>`).

## Style

- Tailwind utilities only; brand tokens: `bg-navy`, `text-teal-ink`, `bg-teal-soft`,
  `bg-amber-soft text-amber-ink`, `bg-red-soft text-destructive`, `border-line`, `bg-paper-2`.
  Never hard-code hex colours in components.
- Icons from `lucide-react`. Headings use `font-display` automatically via `h1–h3`.
- Mobile-first: grids collapse (`grid gap-4 sm:grid-cols-2 lg:grid-cols-3`), toolbars wrap.
- Keyboard: real `<button>`/`<a>` elements, `aria-label` on icon buttons.
- `data-testid` on primary actions and tables (e.g. `data-testid="collect-submit"`).

## Quality gate before you finish

```bash
npx tsc -b --noEmit
npx eslint src/features/<feature>
```

Both must be clean. Do not edit files outside your feature folder except `src/app/routes.tsx`
(add your routes) — never modify shared components, hooks or repositories; if something is
missing, implement it locally inside your feature and note it in your report.
