-- Backfill verified external_ids for all remaining active Supabase entities
-- Resolved directly from each entity's verified enwiki sitelink on Wikidata.

UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q456157","wikipedia_title":"Amazon_Web_Services","ticker":"AMZN","sec_cik":"0001018724","github_org":"aws"}'::jsonb WHERE slug = 'amazon-aws-ai-capex-220b-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q116758847","wikipedia_title":"Anthropic","github_org":"anthropics"}'::jsonb WHERE slug = 'anthropic-openai-joint-crypto-safety-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q131723","wikipedia_title":"Bitcoin","coingecko_id":"bitcoin"}'::jsonb WHERE slug = 'bitcoin-reclaim-75k-q1-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q16972754","wikipedia_title":"Coinbase","ticker":"COIN","sec_cik":"0001679788","github_org":"coinbase"}'::jsonb WHERE slug = 'coinbase';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q16783523","wikipedia_title":"Ethereum","coingecko_id":"ethereum","github_org":"ethereum"}'::jsonb WHERE slug = 'ethereum-post-quantum-roadmap-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q8901","wikipedia_title":"European_Central_Bank"}'::jsonb WHERE slug = 'european-central-bank';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q458","wikipedia_title":"European_Union"}'::jsonb WHERE slug = 'european-union';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q53536","wikipedia_title":"Federal_Reserve"}'::jsonb WHERE slug = 'fed-funds-below-350-q2-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q1968","wikipedia_title":"Formula_One"}'::jsonb WHERE slug = 'formula-1';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q897","wikipedia_title":"Gold"}'::jsonb WHERE slug = 'gold-above-3000-oz-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q123688361","wikipedia_title":"Gemini_(language_model)","ticker":"GOOGL","sec_cik":"0001652044","github_org":"google-gemini"}'::jsonb WHERE slug = 'google-gemini-enterprise-agents-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q23648408","wikipedia_title":"Grand_Theft_Auto_VI"}'::jsonb WHERE slug = 'gta-vi-30m-launch-quarter-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q507306","wikipedia_title":"Nasdaq-100","ticker":"^NDX"}'::jsonb WHERE slug = 'nasdaq-100';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q7184","wikipedia_title":"NATO"}'::jsonb WHERE slug = 'nato';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q155223","wikipedia_title":"National_Basketball_Association"}'::jsonb WHERE slug = 'nba-christmas-day-2026-ratings';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q907311","wikipedia_title":"Netflix","ticker":"NFLX","sec_cik":"0001065280","github_org":"Netflix"}'::jsonb WHERE slug = 'netflix';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q1215884","wikipedia_title":"National_Football_League"}'::jsonb WHERE slug = 'nfl';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q124333951","wikipedia_title":"Perplexity_AI"}'::jsonb WHERE slug = 'perplexity-ai';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q7233576","wikipedia_title":"Post-quantum_cryptography"}'::jsonb WHERE slug = 'post-quantum-encryption-mandate-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikipedia_title":"U.S._Securities_and_Exchange_Commission"}'::jsonb WHERE slug = 'sec-broker-dealer-crypto-custody-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q108695872","wikipedia_title":"Solana_(blockchain_platform)","coingecko_id":"solana","github_org":"solana-labs"}'::jsonb WHERE slug = 'solana-spot-etf-5b-inflows-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q242345","wikipedia_title":"S&P_500","ticker":"^GSPC"}'::jsonb WHERE slug = 'sp500-above-6400-q1-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q858330","wikipedia_title":"Romance_novel"}'::jsonb WHERE slug = 'sports-romance-streaming-charts-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q47528658","wikipedia_title":"Tether_(cryptocurrency)","coingecko_id":"tether"}'::jsonb WHERE slug = 'tether';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q10993","wikipedia_title":"Tiger_Woods"}'::jsonb WHERE slug = 'tiger-woods-pga-champions-50-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q11010","wikipedia_title":"Parliament_of_the_United_Kingdom"}'::jsonb WHERE slug = 'uk-parliament';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q212","wikipedia_title":"Ukraine"}'::jsonb WHERE slug = 'ukraine-western-security-framework-h1-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q1065","wikipedia_title":"United_Nations"}'::jsonb WHERE slug = 'united-nations';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q11268","wikipedia_title":"United_States_Congress"}'::jsonb WHERE slug = 'us-congress-funding-cr-dec-2026';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q536652","wikipedia_title":"U.S._Dollar_Index","ticker":"DX-Y.NYB"}'::jsonb WHERE slug = 'us-dollar-index';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q11201","wikipedia_title":"Supreme_Court_of_the_United_States"}'::jsonb WHERE slug = 'us-supreme-court';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q648666","wikipedia_title":"United_States_Department_of_the_Treasury"}'::jsonb WHERE slug = 'us-treasury';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q35525","wikipedia_title":"White_House"}'::jsonb WHERE slug = 'white-house';
UPDATE public.entities SET external_ids = external_ids || '{"wikidata_qid":"Q22656","wikipedia_title":"Petroleum","ticker":"CL=F"}'::jsonb WHERE slug = 'wti-crude-below-65-q1-2027';
UPDATE public.entities SET external_ids = external_ids || '{"wikipedia_title":"Ripple_(payment_protocol)","coingecko_id":"ripple"}'::jsonb WHERE slug = 'xrp';
