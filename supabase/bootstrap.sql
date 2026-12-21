-- Wiggle Room / Hive — Supabase Bootstrap Schema
-- Run this once in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/nwihdkfeaxzbavaqwnex/sql/new

-- 0. Primary Tracked Entities Registry
CREATE TABLE IF NOT EXISTS public.entities (
  id text PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  type text NOT NULL DEFAULT 'topic' CHECK (type IN ('person', 'company', 'institution', 'asset', 'topic', 'event')),
  arena text NOT NULL DEFAULT 'tech',
  role text,
  description text,
  aliases text[] NOT NULL DEFAULT '{}'::text[],
  wikipedia_article text,
  image_url text,
  tags text[] NOT NULL DEFAULT '{}'::text[],
  external_ids jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.entities
  ADD COLUMN IF NOT EXISTS external_ids jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_entities_active_arena
  ON public.entities (arena, is_active);

CREATE INDEX IF NOT EXISTS idx_entities_external_ids
  ON public.entities USING gin (external_ids);

GRANT SELECT ON public.entities TO anon, authenticated;
GRANT ALL ON public.entities TO service_role;
ALTER TABLE public.entities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_active_entities_read ON public.entities;
CREATE POLICY public_active_entities_read ON public.entities
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

-- 1. Core Signals table
CREATE TABLE IF NOT EXISTS public.signals (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  domain text NOT NULL,
  observable_source text NOT NULL,
  observable_ticker text NOT NULL,
  observable_unit text,
  forecast_horizon_days integer NOT NULL DEFAULT 30,
  current_value double precision,
  change_24h_pct double precision,
  current_value_updated_at timestamptz,
  closes_at timestamptz NOT NULL,
  resolves_at timestamptz NOT NULL,
  resolved_at timestamptz,
  resolution_value double precision,
  status text NOT NULL DEFAULT 'active',
  checkable_milestone text,
  movement_explanation text,
  source_claim jsonb,
  resolution_authority jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  linked_article_id text,
  topic_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.signals TO anon, authenticated;
GRANT ALL ON public.signals TO service_role;
ALTER TABLE public.signals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_signals_read ON public.signals;
CREATE POLICY public_signals_read ON public.signals
  FOR SELECT TO anon, authenticated
  USING (status IN ('active', 'resolved'));

-- 1b. Signal Snapshots table
CREATE TABLE IF NOT EXISTS public.signal_snapshots (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  signal_id text NOT NULL REFERENCES public.signals(id) ON DELETE CASCADE,
  source_api text NOT NULL,
  value double precision NOT NULL,
  raw_response jsonb,
  captured_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.signal_snapshots TO anon, authenticated;
GRANT ALL ON public.signal_snapshots TO service_role;
ALTER TABLE public.signal_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_snapshots ON public.signal_snapshots;
CREATE POLICY public_snapshots ON public.signal_snapshots
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.signals AS parent_signal
      WHERE parent_signal.id = signal_snapshots.signal_id
        AND parent_signal.status IN ('active', 'resolved')
    )
  );

-- 2. Signal Evidence table
CREATE TABLE IF NOT EXISTS public.signal_evidence (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  signal_id text NOT NULL REFERENCES public.signals(id) ON DELETE CASCADE,
  user_id uuid,
  title text,
  claim text NOT NULL,
  excerpt text,
  source text,
  source_url text NOT NULL,
  category text,
  evidence_type text,
  stance text,
  upvotes integer DEFAULT 0,
  ratings_count integer NOT NULL DEFAULT 0,
  relevance_avg double precision,
  verifiability_avg double precision,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.signal_evidence TO anon, authenticated;
GRANT INSERT ON public.signal_evidence TO authenticated;
GRANT ALL ON public.signal_evidence TO service_role;
ALTER TABLE public.signal_evidence ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_evidence ON public.signal_evidence;
CREATE POLICY public_evidence ON public.signal_evidence
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.signals parent_signal
      WHERE parent_signal.id = signal_evidence.signal_id
        AND parent_signal.status IN ('active', 'resolved')
    )
  );

DROP POLICY IF EXISTS authenticated_evidence_insert ON public.signal_evidence;
CREATE POLICY authenticated_evidence_insert ON public.signal_evidence
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- 3. Signal Evidence Ratings
CREATE TABLE IF NOT EXISTS public.signal_evidence_ratings (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  evidence_id text NOT NULL REFERENCES public.signal_evidence(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  relevance integer NOT NULL,
  verifiability integer NOT NULL,
  user_stance text,
  vote text,
  badge text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (evidence_id, user_id)
);

GRANT SELECT ON public.signal_evidence_ratings TO anon, authenticated;
GRANT INSERT, UPDATE ON public.signal_evidence_ratings TO authenticated;
GRANT ALL ON public.signal_evidence_ratings TO service_role;
ALTER TABLE public.signal_evidence_ratings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS own_evidence_ratings_read ON public.signal_evidence_ratings;
CREATE POLICY own_evidence_ratings_read ON public.signal_evidence_ratings
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS own_evidence_ratings_insert ON public.signal_evidence_ratings;
CREATE POLICY own_evidence_ratings_insert ON public.signal_evidence_ratings
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS own_evidence_ratings_update ON public.signal_evidence_ratings;
CREATE POLICY own_evidence_ratings_update ON public.signal_evidence_ratings
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- 4. Scored Forecasts & Community Aggregates View
CREATE TABLE IF NOT EXISTS public.signal_forecasts (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  signal_id text NOT NULL REFERENCES public.signals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  call_direction text NOT NULL DEFAULT 'YES',
  rationale text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (signal_id, user_id)
);

GRANT SELECT, INSERT, UPDATE ON public.signal_forecasts TO authenticated;
GRANT ALL ON public.signal_forecasts TO service_role;
ALTER TABLE public.signal_forecasts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS own_forecasts_read ON public.signal_forecasts;
CREATE POLICY own_forecasts_read ON public.signal_forecasts
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS own_forecasts_insert ON public.signal_forecasts;
CREATE POLICY own_forecasts_insert ON public.signal_forecasts
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS own_forecasts_update ON public.signal_forecasts;
CREATE POLICY own_forecasts_update ON public.signal_forecasts
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.signal_community_aggregates_rows()
RETURNS TABLE(
  signal_id text,
  forecaster_count integer,
  yes_count integer,
  no_count integer,
  last_forecast_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    f.signal_id,
    count(*)::integer AS forecaster_count,
    count(*) FILTER (WHERE f.call_direction IN ('YES', 'HIGHER'))::integer AS yes_count,
    count(*) FILTER (WHERE f.call_direction IN ('NO', 'LOWER'))::integer AS no_count,
    max(f.updated_at) AS last_forecast_at
  FROM public.signal_forecasts f
  JOIN public.signals s ON s.id = f.signal_id
  WHERE s.status IN ('active', 'resolved')
  GROUP BY f.signal_id;
$$;

REVOKE EXECUTE ON FUNCTION public.signal_community_aggregates_rows() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.signal_community_aggregates_rows() TO anon, authenticated, service_role;

CREATE OR REPLACE VIEW public.signal_community_aggregates
WITH (security_invoker = true) AS
SELECT * FROM public.signal_community_aggregates_rows();

GRANT SELECT ON public.signal_community_aggregates TO anon, authenticated, service_role;

-- 5. Forecaster Leaderboard
CREATE TABLE IF NOT EXISTS public.forecaster_scores (
  user_id uuid PRIMARY KEY,
  display_name text,
  avatar_url text,
  brier_score double precision,
  relative_score double precision,
  rank integer,
  tier text,
  total_forecasts integer DEFAULT 0,
  resolved_forecasts integer DEFAULT 0,
  signal_influence double precision,
  calibration_buckets jsonb,
  domain_scores jsonb,
  updated_at timestamptz DEFAULT now()
);

GRANT SELECT ON public.forecaster_scores TO anon, authenticated;
GRANT INSERT, UPDATE ON public.forecaster_scores TO authenticated;
GRANT ALL ON public.forecaster_scores TO service_role;
ALTER TABLE public.forecaster_scores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_forecaster_scores_read ON public.forecaster_scores;
CREATE POLICY public_forecaster_scores_read ON public.forecaster_scores
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS own_forecaster_scores_write ON public.forecaster_scores;
CREATE POLICY own_forecaster_scores_write ON public.forecaster_scores
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- 6. One-Tap Directional Calls (Likely / Unlikely) & Totals RPC
CREATE TABLE IF NOT EXISTS public.signal_directional_calls (
  signal_id text NOT NULL REFERENCES public.signals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  direction text NOT NULL CHECK (direction IN ('overhyped', 'underestimated')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (signal_id, user_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.signal_directional_calls TO authenticated;
GRANT ALL ON public.signal_directional_calls TO service_role;
ALTER TABLE public.signal_directional_calls ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS signal_directional_calls_user_idx
  ON public.signal_directional_calls(user_id, created_at DESC);

DROP POLICY IF EXISTS own_directional_calls_read ON public.signal_directional_calls;
CREATE POLICY own_directional_calls_read ON public.signal_directional_calls
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS own_directional_calls_insert ON public.signal_directional_calls;
CREATE POLICY own_directional_calls_insert ON public.signal_directional_calls
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.signals s
      WHERE s.id = signal_id AND s.status = 'active' AND s.closes_at > now()
    )
  );

DROP POLICY IF EXISTS own_directional_calls_update ON public.signal_directional_calls;
CREATE POLICY own_directional_calls_update ON public.signal_directional_calls
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.signals s
      WHERE s.id = signal_id AND s.status = 'active' AND s.closes_at > now()
    )
  );

DROP POLICY IF EXISTS own_directional_calls_delete ON public.signal_directional_calls;
CREATE POLICY own_directional_calls_delete ON public.signal_directional_calls
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.stamp_directional_call()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at = now();
  ELSE
    IF NEW.user_id <> OLD.user_id OR NEW.signal_id <> OLD.signal_id THEN
      RAISE EXCEPTION 'Call identity cannot change';
    END IF;
    NEW.created_at = OLD.created_at;
  END IF;
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.stamp_directional_call() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS stamp_directional_call ON public.signal_directional_calls;
CREATE TRIGGER stamp_directional_call
  BEFORE INSERT OR UPDATE ON public.signal_directional_calls
  FOR EACH ROW EXECUTE FUNCTION public.stamp_directional_call();

CREATE OR REPLACE FUNCTION public.signal_directional_totals()
RETURNS TABLE(signal_id text, overhyped bigint, underestimated bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.signal_id,
    count(*) FILTER (WHERE c.direction = 'overhyped'),
    count(*) FILTER (WHERE c.direction = 'underestimated')
  FROM public.signal_directional_calls c
  JOIN public.signals s ON s.id = c.signal_id
  WHERE s.status IN ('active', 'resolved')
  GROUP BY c.signal_id;
$$;

REVOKE EXECUTE ON FUNCTION public.signal_directional_totals() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.signal_directional_totals() TO anon, authenticated, service_role;

-- 7. User Watchlists (cross-device sync for signed-in users, keyed by entity_id)
CREATE TABLE IF NOT EXISTS public.entity_watchlists (
  entity_id text NOT NULL REFERENCES public.entities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz DEFAULT now(),
  PRIMARY KEY (entity_id, user_id)
);

GRANT SELECT, INSERT, DELETE ON public.entity_watchlists TO authenticated;
GRANT ALL ON public.entity_watchlists TO service_role;
ALTER TABLE public.entity_watchlists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS own_entity_watchlists_read ON public.entity_watchlists;
CREATE POLICY own_entity_watchlists_read ON public.entity_watchlists
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS own_entity_watchlists_insert ON public.entity_watchlists;
CREATE POLICY own_entity_watchlists_insert ON public.entity_watchlists
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS own_entity_watchlists_delete ON public.entity_watchlists;
CREATE POLICY own_entity_watchlists_delete ON public.entity_watchlists
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE TABLE IF NOT EXISTS public.signal_watchlists (
  signal_id text NOT NULL REFERENCES public.signals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz DEFAULT now(),
  PRIMARY KEY (signal_id, user_id)
);

GRANT SELECT, INSERT, DELETE ON public.signal_watchlists TO authenticated;
GRANT ALL ON public.signal_watchlists TO service_role;
ALTER TABLE public.signal_watchlists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS own_watchlists_read ON public.signal_watchlists;
CREATE POLICY own_watchlists_read ON public.signal_watchlists
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS own_watchlists_insert ON public.signal_watchlists;
CREATE POLICY own_watchlists_insert ON public.signal_watchlists
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS own_watchlists_delete ON public.signal_watchlists;
CREATE POLICY own_watchlists_delete ON public.signal_watchlists
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- 8. Scheduled Hive Index Snapshots (persistent intraday & daily history)
CREATE TABLE IF NOT EXISTS public.hive_snapshots (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  topic_id text NOT NULL,
  snapshot_date date NOT NULL DEFAULT CURRENT_DATE,
  snapshot_at timestamptz NOT NULL DEFAULT now(),
  hive integer NOT NULL CHECK (hive >= 0 AND hive <= 100),
  tier text NOT NULL,
  delta_7d integer NOT NULL DEFAULT 0,
  share_pct double precision,
  share_arena double precision,
  share_overall double precision,
  rank integer,
  rank_arena integer,
  rank_overall integer,
  pillars jsonb NOT NULL DEFAULT '{}'::jsonb,
  history jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hive_snapshots_topic_time
  ON public.hive_snapshots (topic_id, snapshot_at DESC);

GRANT SELECT ON public.hive_snapshots TO anon, authenticated;
GRANT ALL ON public.hive_snapshots TO service_role;
ALTER TABLE public.hive_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_hive_snapshots_read ON public.hive_snapshots;
CREATE POLICY public_hive_snapshots_read ON public.hive_snapshots
  FOR SELECT TO anon, authenticated
  USING (true);
