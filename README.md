# Wiggle Room

An editorial attention index tracking who and what the internet is paying attention to across **Politics**, **Tech & AI**, **Economics**, **Crypto**, and **Culture** — built with TanStack Start, React, TypeScript, Tailwind CSS, Nitro, and Supabase.

## Features

- **Hive Score (0–100):** Measures live public internet attention across five pillars — Google News, YouTube, Wikipedia pageviews, Google Search, and Hacker News (`/api/public/hive-index`).
- **Attention Share (% of Arena):** Secondary metric shown on Entity Profiles (`/entities/$slug`), computed server-side against the fixed tracked entity list for each arena so every arena sums to 100%, alongside 7-day share change in percentage points (`pp`).
- **Why It's Moving:** Linked, timestamped 7-day coverage drivers with source attribution explaining what is driving each entity's score.
- **Entity Profiles (`/entities/$slug`):**
  - **Wikidata Identity & Key Facts (CC0):** Resolves canonical `wikidata_qid` (or `enwiki` sitelink) via `/api/public/wikidata` for official websites, founded/born dates, headquarters, leadership, industry, and related entities.
  - **Wikipedia Summaries (CC BY-SA):** Lead encyclopedic summary and source attribution.
  - **External Market Odds:** Live Polymarket implied probability and 24h volume via `/api/public/market-odds`, shown separately from the Hive attention score.
  - **Entity Logos:** Domain-resolved brand logos and Wikipedia portraits with arena-coloured monogram fallbacks.
- **Scheduled Snapshots:** Automated snapshot ingestion via `/api/internal/hive-snapshot-cron`.

## Routes

- `/` — Attention index, arena filters, radar spotlight, and ranked Hive leaderboard
- `/entities` — Searchable directory of tracked people and organisations
- `/entities/$slug` — Entity profile (About, Attention history, 5-pillar breakdown, Market odds, Key facts, Related entities, and Sources)
- `/changes` — Chronological feed of recent developments
- `/connections` — Entity relationship network
- `/watchlist` — Saved entities
- `/methodology` — Hive score, 7-day change, and source transparency

## Database & Canonical IDs

- Primary schema lives in `supabase/bootstrap.sql`, with incremental migrations in `supabase/migrations/`.
- `public.entities.external_ids` (`jsonb`) stores verified external identifiers (`wikidata_qid`, `wikipedia_title`, `sec_cik`, `companies_house_number`, `github_org`, `coingecko_id`, `parliament_id`, `ticker`) so entity resolution never relies on fuzzy name matching alone.

## Environment Variables

Configure these in `.env`:

- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Supabase publishable/anon key
- `VITE_FEATURE_FORECASTING=false` (default) — Keeps legacy forecasting UI hidden

## Development

```sh
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start the Vite dev server (default `http://localhost:8080`)
- `npm run build` — Build client and Nitro SSR output for production
- `npm run test` — Run Vitest unit tests
- `npm run lint` — Run ESLint
- `npm run format` — Format source files with Prettier
