-- Drop legacy forecasting tables, views, and functions that are no longer part of Wiggle Room,
-- and ensure public read RLS is configured on hive_snapshots.

DROP VIEW IF EXISTS public.signal_community_aggregates CASCADE;
DROP FUNCTION IF EXISTS public.signal_directional_totals() CASCADE;
DROP FUNCTION IF EXISTS public.compute_signal_calibration_brier() CASCADE;

DROP TABLE IF EXISTS public.signal_evidence_ratings CASCADE;
DROP TABLE IF EXISTS public.signal_evidence CASCADE;
DROP TABLE IF EXISTS public.signal_forecasts CASCADE;
DROP TABLE IF EXISTS public.forecaster_scores CASCADE;
DROP TABLE IF EXISTS public.signal_directional_calls CASCADE;
DROP TABLE IF EXISTS public.signal_snapshots CASCADE;
DROP TABLE IF EXISTS public.signal_watchlists CASCADE;
DROP TABLE IF EXISTS public.signals CASCADE;
DROP TABLE IF EXISTS public.forecasting_questions CASCADE;
DROP TABLE IF EXISTS public.broadcast_feed CASCADE;

-- Ensure hive_snapshots has explicit public read policy under RLS
GRANT SELECT ON public.hive_snapshots TO anon, authenticated;
ALTER TABLE public.hive_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_hive_snapshots_read ON public.hive_snapshots;
CREATE POLICY public_hive_snapshots_read ON public.hive_snapshots
  FOR SELECT TO anon, authenticated
  USING (true);
