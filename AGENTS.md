## Application notes

- Keep the imported browser-only Wiggle Room modules in `src/wiggle` as readable JavaScript/JSX, with new typed TanStack routes outside it; this preserves the source experience without weakening the target TypeScript settings.
- Shared session and sign-in modal state lives in `WorkspaceLayout`, which renders TanStack's `Outlet`; the Signals screen is shared by the home and Signals routes, while retired section URLs redirect home to preserve bookmarks.
- Use the generated Cloud client for all imported reads and writes; original identity mapping is service-controlled and links only after verified, unambiguous email ownership.
- Preserve external providers and job logic; use fetch-compatible TanStack server routes for live APIs, and never import source Node daemons into the Worker graph.
- Signals defaults to discovery, with watchlist and track-record views; individual predictions open an evidence-first workspace with history in a tab, and shared visuals use semantic tokens so catalogue and detail stay consistent.
- Reachable authentication, legal, and Signals dialogs share `EditorialDialog` and editorial CSS tokens; this keeps framing, keyboard focus, typography, and form controls consistent without duplicating business logic.
- Source previews are explicitly labelled; source history is labelled and missing live history is not synthesized, so the interface never implies imported examples are current activity.
- The Signals-only shell has no news sidebar or bottom section dock; its full-width layout leaves room for the chart and calibration panel.
- Evidence and snapshots inherit publication visibility from active/resolved Signals; public questions require an opened publication state, and news requires its publication time, so unpublished records remain hidden without blocking the public catalogue.
- Directional quick calls use a separate RLS-owned table and aggregate-only public RPC; guest picks remain browser-local until eligible insert-only sign-in transfer, and preview picks never become scored forecasts or crowd votes.
- The site-wide footer lives in `WorkspaceLayout` and reaches Signals views, the proposal form, and the methodology dialog through window events rather than prop drilling; it offers only Signals sections and disclosures the legal modal actually has, so retired sections never return through it.
