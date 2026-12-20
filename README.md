# Wiggle Room — Mindshare

Real-time internet mindshare and attention intelligence built with TanStack Start, React, TypeScript, Tailwind CSS, and Supabase.

## Features

- **Mindshare & Hive Index (0–100):** Tracks multi-source internet attention across news, YouTube, Wikipedia readership, search interest, and developer discussions.
- **Category & Overall Share (%):** Fixed-universe attention share per arena and across all tracked entities.
- **Why It's Moving Drivers:** Linked, timestamped 7-day coverage drivers with source attribution.
- **Scheduled Snapshots:** Automated snapshot ingestion via `/api/internal/hive-snapshot-cron`.

## Feature Flags

- `VITE_FEATURE_FORECASTING=false` (default) — Keeps legacy forecasting UI and resolution modals hidden while preserving database tables and code. Set to `true` to re-enable forecasting UI.

## Development

```sh
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start the Vite dev server on `http://localhost:8080`
- `npm run build` — Build for production
- `npm run test` — Run Vitest unit tests
- `npm run lint` — Run ESLint
- `npm run format` — Format source files with Prettier
