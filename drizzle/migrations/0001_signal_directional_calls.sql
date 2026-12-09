CREATE TABLE public.signal_directional_calls (
 signal_id text NOT NULL REFERENCES public.signals(id) ON DELETE CASCADE,
 user_id uuid NOT NULL,
 direction text NOT NULL CHECK (direction IN ('overhyped','underestimated')),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (signal_id,user_id)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.signal_directional_calls TO authenticated;
GRANT ALL ON public.signal_directional_calls TO service_role;
ALTER TABLE public.signal_directional_calls ENABLE ROW LEVEL SECURITY;
CREATE INDEX signal_directional_calls_user_idx ON public.signal_directional_calls(user_id,created_at DESC);
CREATE POLICY own_directional_calls_read ON public.signal_directional_calls FOR SELECT TO authenticated USING (user_id=(SELECT auth.uid()));
CREATE POLICY own_directional_calls_insert ON public.signal_directional_calls FOR INSERT TO authenticated WITH CHECK (user_id=(SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.signals s WHERE s.id=signal_id AND s.status='active' AND s.closes_at>now()));
CREATE POLICY own_directional_calls_update ON public.signal_directional_calls FOR UPDATE TO authenticated USING (user_id=(SELECT auth.uid())) WITH CHECK (user_id=(SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.signals s WHERE s.id=signal_id AND s.status='active' AND s.closes_at>now()));
CREATE POLICY own_directional_calls_delete ON public.signal_directional_calls FOR DELETE TO authenticated USING (user_id=(SELECT auth.uid()));
CREATE FUNCTION public.stamp_directional_call() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF TG_OP='INSERT' THEN NEW.created_at=now(); ELSE
  IF NEW.user_id<>OLD.user_id OR NEW.signal_id<>OLD.signal_id THEN RAISE EXCEPTION 'Call identity cannot change'; END IF;
  NEW.created_at=OLD.created_at;
 END IF;
 NEW.updated_at=now(); RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.stamp_directional_call() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER stamp_directional_call BEFORE INSERT OR UPDATE ON public.signal_directional_calls FOR EACH ROW EXECUTE FUNCTION public.stamp_directional_call();
CREATE FUNCTION public.signal_directional_totals() RETURNS TABLE(signal_id text,overhyped bigint,underestimated bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT c.signal_id,count(*) FILTER(WHERE c.direction='overhyped'),count(*) FILTER(WHERE c.direction='underestimated')
 FROM public.signal_directional_calls c JOIN public.signals s ON s.id=c.signal_id
 WHERE s.status IN ('active','resolved') GROUP BY c.signal_id;
$$;
REVOKE EXECUTE ON FUNCTION public.signal_directional_totals() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.signal_directional_totals() TO anon,authenticated,service_role;