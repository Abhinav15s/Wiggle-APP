-- Add verified external_ids JSONB column to public.entities
-- Stores canonical external identifiers (wikidata_qid, wikipedia_title, sec_cik,
-- companies_house_number, github_org, coingecko_id, parliament_id, ticker)
-- so entity resolution never relies on fuzzy name matching.

ALTER TABLE public.entities
  ADD COLUMN IF NOT EXISTS external_ids jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_entities_external_ids
  ON public.entities USING gin (external_ids);

-- Backfill verified IDs for core entities (merges with any existing keys)
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q182477","wikipedia_title":"Nvidia","ticker":"NVDA","sec_cik":"0001045810","github_org":"NVIDIA"}'::jsonb WHERE slug = 'nvidia';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q116879282","wikipedia_title":"OpenAI","github_org":"openai"}'::jsonb WHERE slug = 'openai';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q115861753","wikipedia_title":"Anthropic","github_org":"anthropics"}'::jsonb WHERE slug = 'anthropic';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q124982564","wikipedia_title":"Cognition_AI"}'::jsonb WHERE slug = 'cognition-ai';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q125458643","wikipedia_title":"Cursor_(code_editor)","github_org":"getcursor"}'::jsonb WHERE slug = 'cursor';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q478214","wikipedia_title":"Tesla,_Inc.","ticker":"TSLA","sec_cik":"0001318605"}'::jsonb WHERE slug = 'tesla';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q193701","wikipedia_title":"SpaceX"}'::jsonb WHERE slug = 'spacex';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q108414502","wikipedia_title":"Druski"}'::jsonb WHERE slug = 'druski';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q312","wikipedia_title":"Apple_Inc.","ticker":"AAPL","sec_cik":"0000320193","github_org":"apple"}'::jsonb WHERE slug = 'apple';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q2283","wikipedia_title":"Microsoft","ticker":"MSFT","sec_cik":"0000789019","github_org":"microsoft"}'::jsonb WHERE slug = 'microsoft';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q95","wikipedia_title":"Google","ticker":"GOOGL","sec_cik":"0001652044","github_org":"google"}'::jsonb WHERE slug = 'google';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q355","wikipedia_title":"Meta_Platforms","ticker":"META","sec_cik":"0001326801","github_org":"facebook"}'::jsonb WHERE slug = 'meta';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q3884","wikipedia_title":"Amazon_(company)","ticker":"AMZN","sec_cik":"0001018724"}'::jsonb WHERE slug = 'amazon';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q131723","wikipedia_title":"Bitcoin","coingecko_id":"bitcoin"}'::jsonb WHERE slug = 'bitcoin';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q16783523","wikipedia_title":"Ethereum","coingecko_id":"ethereum","github_org":"ethereum"}'::jsonb WHERE slug = 'ethereum';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q106910384","wikipedia_title":"Solana_(blockchain_platform)","coingecko_id":"solana","github_org":"solana-labs"}'::jsonb WHERE slug = 'solana';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q53536","wikipedia_title":"Federal_Reserve"}'::jsonb WHERE slug = 'federal-reserve';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q317521","wikipedia_title":"Elon_Musk"}'::jsonb WHERE slug = 'elon-musk';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q7407093","wikipedia_title":"Sam_Altman"}'::jsonb WHERE slug = 'sam-altman';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q3177138","wikipedia_title":"Jensen_Huang"}'::jsonb WHERE slug = 'jensen-huang';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q6182738","wikipedia_title":"Jerome_Powell"}'::jsonb WHERE slug = 'jerome-powell';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q26876","wikipedia_title":"Taylor_Swift"}'::jsonb WHERE slug = 'taylor-swift';
