# CoffeePeer

Offline-first sales, customers, debts, and reporting app for coffee shops.

## Stack
- React 19 + Vite 8 + Zustand 5 + `vite-plugin-pwa`
- Event-sourced local log persisted in IndexedDB and synced via GitHub Contents API (`src/services/githubSync.js`)
- Linter: `oxlint` (`.oxlintrc.json`)

## Commands
- `npm run dev` — start Vite dev server
- `npm run build` — production build + PWA assets
- `npm run lint` — run `oxlint`
- `node scripts/selfcheck.mjs` — merge/replay, report, and order grouping checks

## Roles
- **Operator** (default): selling (whole-order cart + payment methods), order history, expenses, customers, and debts. Profit/cost/reports are hidden.
- **Manager**: unlocked via the header button with `MANAGER_PASSWORD` in `src/lib/auth.js`. Full access to unit cost, profit figures, and reports.
