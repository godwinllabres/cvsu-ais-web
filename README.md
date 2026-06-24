# CvSU AIS Web Client

Web client for the **CvSU Accounting Information System** ASP.NET Core API (`cvsu-ais-aspnet`).
Covers Disbursement Voucher lifecycle management and the budget execution cycle
(Appropriation → Allotment → Obligation).

---

## Stack

- **Vite 8** + **React 19** + **TypeScript** (strict, `erasableSyntaxOnly`)
- **React Router v7** for client-side routing
- **Mantine v7** component library (`@mantine/core`, `@mantine/hooks`, `@mantine/dates`) — slate-themed via `src/theme.ts`
- **Mantine React Table v2** (`mantine-react-table`) for all data grids
- **Tabler Icons** (`@tabler/icons-react`)
- Typed `fetch` wrapper (`src/lib/api.ts`) — no axios or TanStack Query

---

## Prerequisites

- Node.js v18+ (tested on v24)
- The `cvsu-ais-aspnet` API running (defaults to `http://localhost:8080`)

---

## Setup

```bash
npm install
```

### Environment

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE` | `http://localhost:8080` | Base URL of the ASP.NET Core API |

The dev server proxies `/api` to that base automatically — no CORS config needed in dev.

Create `.env.local` to override:

```env
VITE_API_BASE=http://your-api-host:port
```

---

## Run

```bash
# Development (hot-reload)
npm run dev

# Type-check + production build
npm run build

# Preview production build locally
npm run preview
```

---

## Session & role headers

There is no authentication server. The app persists a fake session in `localStorage`:

- **Username** — editable in the header bar (click the name to edit).
- **Roles** — toggled via checkboxes in the header bar.

Every API request sends:

```
X-User: <username>
X-Roles: <comma-separated active roles>
```

Available roles: `Accounting Clerk`, `Accountant`, `Head of Agency`, `Cashier`, `Budget Officer`.

---

## Screens

| Path | Screen |
|---|---|
| `/dvs` | Disbursement Voucher list (Mantine React Table) |
| `/dvs/new` | New DV form (role: Accounting Clerk) |
| `/dvs/:name` | DV detail + workflow action buttons filtered by current status and roles |
| `/budget` | Appropriations grid (MRT) with expandable allotment detail panel; Allot / Obligate via modal |
| `/reports` | COA financial registries — RAOD/RBUD, RAPAL, Trial Balance (tabbed MRT grids) |

---

## Project structure

```
src/
  types/api.ts            — Shared TypeScript interfaces and enums
  lib/
    api.ts                — Typed fetch wrapper + ApiError class (dv / budget / reports)
    transitions.ts        — DV workflow rules + status labels/colors
  context/
    SessionContext.tsx    — Session state (user, roles) + localStorage persistence
  components/
    Header.tsx            — Nav links + session editor (Mantine Popover)
    ErrorBanner.tsx       — RFC-7807 error display (Mantine Alert)
    Spinner.tsx           — Loading indicator (Mantine Loader)
  pages/
    DvListPage.tsx        — DV list (Mantine React Table)
    DvNewPage.tsx         — DV create form (Mantine inputs)
    DvDetailPage.tsx      — DV status, approval fields, workflow actions
    BudgetPage.tsx        — Budget registry: appropriations grid + allotment/obligation modals
    ReportsPage.tsx       — COA registries (RAOD/RBUD, RAPAL, Trial Balance)
  theme.ts                — Mantine theme (slate palette, fonts, radius)
  index.css               — Minimal global overrides (Mantine owns the reset)
  App.tsx                 — AppShell + Router + SessionProvider + header injection
  main.tsx                — React root mount + MantineProvider + Mantine/MRT CSS
```
