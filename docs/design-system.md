# Design system

The visual direction carries over from the prototype: warm paper background, deep navy, orange
accent, teal for success/supporting states, serif display headings, restrained enterprise SaaS
styling.

## Tokens (`src/styles/index.css`)

| Token            | Value     | Use                                   |
| ---------------- | --------- | ------------------------------------- |
| `--vd-paper`     | `#FBF8F2` | page background                       |
| `--vd-paper-2`   | `#F5F1E8` | muted surfaces, table header          |
| `--vd-card`      | `#FFFFFF` | cards, inputs                         |
| `--vd-line`      | `#EFE9DB` | borders                               |
| `--vd-navy`      | `#12163A` | primary, sidebar, charts              |
| `--vd-orange`    | `#F2A33A` | accent, highlights                    |
| `--vd-teal`      | `#0F766E` | success, eyebrow labels               |
| `--vd-red`       | `#C2410C` | destructive, overdue                  |
| `--vd-ink`       | `#1D2140` | body text                             |
| `--vd-muted`     | `#4B5070` | secondary text                        |

These map onto shadcn semantic tokens (`--primary`, `--muted`, `--border`…) and are exposed to
Tailwind through `@theme inline` as `bg-navy`, `text-teal-ink`, `border-line`, `bg-paper-2`, etc.
Dark mode overrides live under `.dark` and are toggled from the top bar.

## Typography

- Display: **Fraunces** (headings, KPI values, dialog titles) — `font-display`.
- Body: **Inter** — default `font-sans`, 14px base.
- Numbers in tables/KPIs use `tabular` for aligned digits.

## Spacing and shape

- Page gutter: `px-4 sm:px-6 lg:px-8`, page content max width 1400px.
- Cards: `rounded-2xl`, 1px `border-line`, subtle 1px shadow. Inputs/buttons: `rounded-lg`.
- Section spacing: `gap-6` between page sections, `gap-3` inside grids.

## Components

Primitives (`components/ui`): button, input, textarea, label, select, checkbox, switch, radio-group,
badge, card, separator, avatar, progress, skeleton, table, tabs, dialog, alert-dialog, sheet,
dropdown-menu, popover, tooltip, scroll-area, sonner (toaster), form (RHF bindings).

Shared (`components/`):

- `PageHeader` — title, description, eyebrow, breadcrumbs, actions.
- `StatCard` / `StatGrid` — KPI tiles with tone and trend.
- `DataTable` — TanStack Table with global search, sorting, pagination, loading and empty states.
- `EmptyState`, `ErrorState`, `TableSkeleton`, `PageSkeleton`.
- `SearchInput`, `ConfirmDialog`, `StatusBadge`, `Section`, `KeyValueList`, `DemoNotice`.
- Mobile: `MobilePage`, `PhoneCard`.

Rules:

1. Forms use React Hook Form + Zod via `components/ui/form`.
2. Tables use `DataTable`; charts use Recharts with `--chart-*` colours.
3. Icons: Lucide only, 16px in buttons/nav, 18px in bottom tabs.
4. Destructive actions go through `ConfirmDialog`.
5. Every control performs a real action; simulated integrations show `DemoNotice`.
6. Keyboard: all interactive elements are focusable with visible `focus-visible` rings.
