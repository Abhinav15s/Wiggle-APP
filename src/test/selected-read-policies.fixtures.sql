-- Temporary integration fixtures. Apply with the data tool before running
-- RUN_SECURITY_POLICY_TESTS=1 bunx vitest run src/test/selected-read-policies.test.ts
-- Then run the cleanup block. No real application records are changed.

INSERT INTO public.signals (id,title,slug,description,domain,observable_source,observable_ticker,forecast_horizon_days,status,closes_at,resolves_at) VALUES
('security-check-20261207-active','Temporary security verification','security-check-20261207-active','Temporary access-rule test','attention','wikimedia','Security verification',7,'active',now()+interval '7 days',now()+interval '8 days'),
('security-check-20261207-draft','Temporary private security verification','security-check-20261207-draft','Temporary access-rule test','attention','wikimedia','Security verification',7,'draft',now()+interval '7 days',now()+interval '8 days');
INSERT INTO public.signal_evidence (id,signal_id,source_url,claim) VALUES
('security-check-20261207-evidence-public','security-check-20261207-active','https://example.com/security-test','Temporary public evidence test'),
('security-check-20261207-evidence-private','security-check-20261207-draft','https://example.com/security-test','Temporary private evidence test');
INSERT INTO public.signal_snapshots (id,signal_id,value,source_api) VALUES
('fe121207-0000-4000-8000-000000000001','security-check-20261207-active',10,'security-verification'),
('fe121207-0000-4000-8000-000000000002','security-check-20261207-draft',10,'security-verification');
INSERT INTO public.forecasting_questions (id,title,question_type,category,status,open_date,close_date,resolution_date) VALUES
('fe121207-0000-4000-8000-000000000011','Temporary published question test','binary','Tech','open',now()-interval '1 day',now()+interval '7 days',now()+interval '8 days'),
('fe121207-0000-4000-8000-000000000012','Temporary draft question test','binary','Tech','draft',now()-interval '1 day',now()+interval '7 days',now()+interval '8 days'),
('fe121207-0000-4000-8000-000000000013','Temporary future question test','binary','Tech','open',now()+interval '1 day',now()+interval '7 days',now()+interval '8 days');
INSERT INTO public.broadcast_feed (id,category,headline,gist,take,source,timestamp,published_at) VALUES
('security-check-20261207-news-public','Tech','Temporary published news test','[]','Temporary access-rule test','Security verification','Test',now()-interval '1 day'),
('security-check-20261207-news-future','Tech','Temporary unpublished news test','[]','Temporary access-rule test','Security verification','Test',now()+interval '1 day');

-- CLEANUP: apply only this block after verification.
DELETE FROM public.signal_evidence WHERE id IN ('security-check-20261207-evidence-public','security-check-20261207-evidence-private');
DELETE FROM public.signal_snapshots WHERE id IN ('fe121207-0000-4000-8000-000000000001','fe121207-0000-4000-8000-000000000002');
DELETE FROM public.forecasting_questions WHERE id IN ('fe121207-0000-4000-8000-000000000011','fe121207-0000-4000-8000-000000000012','fe121207-0000-4000-8000-000000000013');
DELETE FROM public.broadcast_feed WHERE id IN ('security-check-20261207-news-public','security-check-20261207-news-future');
DELETE FROM public.signals WHERE id IN ('security-check-20261207-active','security-check-20261207-draft');