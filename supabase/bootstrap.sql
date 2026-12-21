-- Wiggle Room / Hive — Clean Attention Index Supabase Schema
-- Run in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/nwihdkfeaxzbavaqwnex/sql/new

-- 1. Tracked Entities Registry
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

-- 2. Scheduled Hive Score & Attention Share Snapshots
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

-- 3. User Watchlists (cross-device sync for signed-in users)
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
