-- Backend Categorization, Role, Tags, and Clean Slug Migration for public.entities
-- Moves entity classification, descriptive subtitles (role), and subject tags
-- into Supabase so the browser receives ready-to-render records.

ALTER TABLE public.entities
  ADD COLUMN IF NOT EXISTS role text;

ALTER TABLE public.entities
  DROP CONSTRAINT IF EXISTS entities_type_check;

ALTER TABLE public.entities
  ADD CONSTRAINT entities_type_check
  CHECK (type IN ('person', 'company', 'institution', 'asset', 'topic', 'event'));

-- Tech & AI
UPDATE public.entities SET type = 'company', arena = 'tech', role = 'Semiconductors · AI Compute', tags = ARRAY['Semiconductors', 'AI Compute', 'GPUs', 'Data Centers'] WHERE slug = 'nvidia';
UPDATE public.entities SET type = 'company', arena = 'tech', role = 'Frontier AI Lab', tags = ARRAY['Frontier AI', 'LLMs', 'ChatGPT', 'Enterprise AI'] WHERE slug = 'openai';
UPDATE public.entities SET slug = 'anthropic', type = 'company', arena = 'tech', role = 'Frontier AI Safety & Research', tags = ARRAY['Frontier AI', 'Claude', 'AI Safety', 'LLMs'], external_ids = external_ids || '{"legacy_slug":"anthropic-openai-joint-crypto-safety-2027"}'::jsonb WHERE slug IN ('anthropic', 'anthropic-openai-joint-crypto-safety-2027');
UPDATE public.entities SET type = 'company', arena = 'tech', role = 'Autonomous Coding Agents', tags = ARRAY['AI Agents', 'Developer Tools', 'Software Engineering'] WHERE slug = 'cognition-ai';
UPDATE public.entities SET type = 'company', arena = 'tech', role = 'AI Code Editor · Anysphere', tags = ARRAY['Developer Tools', 'AI Agents', 'Software Engineering'] WHERE slug = 'cursor';
UPDATE public.entities SET slug = 'amazon-aws', type = 'company', arena = 'tech', role = 'Cloud Infrastructure · AI Capex', tags = ARRAY['Cloud Computing', 'Data Centers', 'AI Compute', 'Enterprise AI'], external_ids = external_ids || '{"legacy_slug":"amazon-aws-ai-capex-220b-2027"}'::jsonb WHERE slug IN ('amazon-aws', 'amazon-aws-ai-capex-220b-2027');
UPDATE public.entities SET slug = 'google-gemini', type = 'topic', arena = 'tech', role = 'Multimodal AI · Google DeepMind', tags = ARRAY['Frontier AI', 'LLMs', 'AI Agents', 'Enterprise AI'], external_ids = external_ids || '{"legacy_slug":"google-gemini-enterprise-agents-2027"}'::jsonb WHERE slug IN ('google-gemini', 'google-gemini-enterprise-agents-2027');
UPDATE public.entities SET type = 'company', arena = 'tech', role = 'AI Answer & Search Engine', tags = ARRAY['AI Search', 'Frontier AI', 'LLMs'] WHERE slug = 'perplexity-ai';
UPDATE public.entities SET type = 'company', arena = 'tech', role = 'Aerospace · Launch & Starlink', tags = ARRAY['Aerospace', 'Satellites', 'Defense Tech'] WHERE slug = 'spacex';
UPDATE public.entities SET type = 'company', arena = 'tech', role = 'Electric Vehicles & Autonomy', tags = ARRAY['Electric Vehicles', 'Autonomy', 'Robotics', 'Energy'] WHERE slug = 'tesla';
UPDATE public.entities SET slug = 'post-quantum-crypto', type = 'topic', arena = 'tech', role = 'Cryptography & Security Standards', tags = ARRAY['Cybersecurity', 'Cryptography', 'Quantum Computing'], external_ids = external_ids || '{"legacy_slug":"post-quantum-encryption-mandate-2027"}'::jsonb WHERE slug IN ('post-quantum-crypto', 'post-quantum-encryption-mandate-2027');

-- Politics
UPDATE public.entities SET type = 'institution', arena = 'politics', role = 'Supranational Political & Economic Union', tags = ARRAY['Europe', 'Regulation', 'Trade Policy', 'Geopolitics'] WHERE slug = 'european-union';
UPDATE public.entities SET type = 'institution', arena = 'politics', role = 'Transatlantic Military Alliance', tags = ARRAY['Defense', 'Security', 'Europe', 'Geopolitics'] WHERE slug = 'nato';
UPDATE public.entities SET type = 'institution', arena = 'politics', role = 'UK Legislature · Westminster', tags = ARRAY['UK Politics', 'Legislation', 'Government'] WHERE slug = 'uk-parliament';
UPDATE public.entities SET slug = 'ukraine-talks', type = 'topic', arena = 'politics', role = 'European Security & Diplomacy', tags = ARRAY['Geopolitics', 'Defense', 'Diplomacy', 'Europe'], external_ids = external_ids || '{"legacy_slug":"ukraine-western-security-framework-h1-2027"}'::jsonb WHERE slug IN ('ukraine-talks', 'ukraine-western-security-framework-h1-2027');
UPDATE public.entities SET type = 'institution', arena = 'politics', role = 'Intergovernmental Organization', tags = ARRAY['Diplomacy', 'International Law', 'Geopolitics'] WHERE slug = 'united-nations';
UPDATE public.entities SET slug = 'us-congress', type = 'institution', arena = 'politics', role = 'US Federal Legislature', tags = ARRAY['US Politics', 'Legislation', 'Fiscal Policy'], external_ids = external_ids || '{"legacy_slug":"us-congress-funding-cr-dec-2026"}'::jsonb WHERE slug IN ('us-congress', 'us-congress-funding-cr-dec-2026');
UPDATE public.entities SET type = 'institution', arena = 'politics', role = 'Highest Federal Court · United States', tags = ARRAY['US Politics', 'Judiciary', 'Constitutional Law'] WHERE slug = 'us-supreme-court';
UPDATE public.entities SET type = 'institution', arena = 'politics', role = 'US Executive Branch', tags = ARRAY['US Politics', 'Executive Policy', 'Geopolitics'] WHERE slug = 'white-house';

-- Economics (macro)
UPDATE public.entities SET slug = 'crude-oil', type = 'asset', arena = 'macro', role = 'Global Energy Benchmark · WTI', tags = ARRAY['Commodities', 'Energy', 'Inflation', 'Global Trade'], external_ids = external_ids || '{"legacy_slug":"wti-crude-below-65-q1-2027"}'::jsonb WHERE slug IN ('crude-oil', 'wti-crude-below-65-q1-2027');
UPDATE public.entities SET type = 'institution', arena = 'macro', role = 'Eurozone Central Bank', tags = ARRAY['Central Banking', 'Monetary Policy', 'Interest Rates', 'Europe'] WHERE slug = 'european-central-bank';
UPDATE public.entities SET slug = 'federal-reserve', type = 'institution', arena = 'macro', role = 'US Central Bank · Monetary Policy', tags = ARRAY['Central Banking', 'Monetary Policy', 'Interest Rates', 'Inflation'], external_ids = external_ids || '{"legacy_slug":"fed-funds-below-350-q2-2027"}'::jsonb WHERE slug IN ('federal-reserve', 'fed-funds-below-350-q2-2027');
UPDATE public.entities SET slug = 'gold', type = 'asset', arena = 'macro', role = 'Precious Metal · Safe-Haven Asset', tags = ARRAY['Commodities', 'Precious Metals', 'Inflation', 'Safe Haven'], external_ids = external_ids || '{"legacy_slug":"gold-above-3000-oz-2027"}'::jsonb WHERE slug IN ('gold', 'gold-above-3000-oz-2027');
UPDATE public.entities SET type = 'asset', arena = 'macro', role = 'US Large-Cap Tech & Growth Index', tags = ARRAY['Equity Indices', 'US Markets', 'Big Tech'] WHERE slug = 'nasdaq-100';
UPDATE public.entities SET slug = 'sp500', type = 'asset', arena = 'macro', role = 'US Large-Cap Equity Benchmark', tags = ARRAY['Equity Indices', 'US Markets', 'Corporate Earnings'], external_ids = external_ids || '{"legacy_slug":"sp500-above-6400-q1-2027"}'::jsonb WHERE slug IN ('sp500', 'sp500-above-6400-q1-2027');
UPDATE public.entities SET type = 'asset', arena = 'macro', role = 'Global Reserve Currency Benchmark · DXY', tags = ARRAY['Currencies', 'Foreign Exchange', 'Monetary Policy'] WHERE slug = 'us-dollar-index';
UPDATE public.entities SET type = 'institution', arena = 'macro', role = 'US Sovereign Debt & Fiscal Authority', tags = ARRAY['Fiscal Policy', 'Bond Markets', 'Interest Rates'] WHERE slug = 'us-treasury';

-- Culture
UPDATE public.entities SET type = 'event', arena = 'culture', role = 'Global Motorsport Championship', tags = ARRAY['Motorsport', 'Sports Media', 'Global Events'] WHERE slug = 'formula-1';
UPDATE public.entities SET slug = 'gta-vi', type = 'topic', arena = 'culture', role = 'Blockbuster Video Game · Rockstar Games', tags = ARRAY['Gaming', 'Entertainment', 'Pop Culture'], external_ids = external_ids || '{"legacy_slug":"gta-vi-30m-launch-quarter-2027"}'::jsonb WHERE slug IN ('gta-vi', 'gta-vi-30m-launch-quarter-2027');
UPDATE public.entities SET slug = 'heated-rivalry', type = 'topic', arena = 'culture', role = 'Streaming & Publishing Adaptation', tags = ARRAY['Streaming', 'Television', 'Publishing'], external_ids = external_ids || '{"legacy_slug":"sports-romance-streaming-charts-2027"}'::jsonb WHERE slug IN ('heated-rivalry', 'sports-romance-streaming-charts-2027');
UPDATE public.entities SET slug = 'nba', type = 'institution', arena = 'culture', role = 'North American Basketball League', tags = ARRAY['Basketball', 'Sports Media', 'Live Broadcast'], external_ids = external_ids || '{"legacy_slug":"nba-christmas-day-2026-ratings"}'::jsonb WHERE slug IN ('nba', 'nba-christmas-day-2026-ratings');
UPDATE public.entities SET type = 'company', arena = 'culture', role = 'Global Streaming Network', tags = ARRAY['Streaming', 'Film & TV', 'Entertainment'] WHERE slug = 'netflix';
UPDATE public.entities SET type = 'institution', arena = 'culture', role = 'American Football League', tags = ARRAY['American Football', 'Sports Media', 'Live Broadcast'] WHERE slug = 'nfl';
UPDATE public.entities SET type = 'person', arena = 'culture', role = 'Singer-Songwriter · Global Touring', tags = ARRAY['Music', 'Live Touring', 'Pop Culture'] WHERE slug = 'taylor-swift';
UPDATE public.entities SET slug = 'tiger-woods', type = 'person', arena = 'culture', role = 'Professional Golfer · PGA', tags = ARRAY['Golf', 'Sports Media'], external_ids = external_ids || '{"legacy_slug":"tiger-woods-pga-champions-50-2027"}'::jsonb WHERE slug IN ('tiger-woods', 'tiger-woods-pga-champions-50-2027');

-- Crypto
UPDATE public.entities SET slug = 'bitcoin', type = 'asset', arena = 'crypto', role = 'Decentralized Digital Asset · BTC', tags = ARRAY['Layer 1', 'Digital Gold', 'Spot ETFs'], external_ids = external_ids || '{"legacy_slug":"bitcoin-reclaim-75k-q1-2027"}'::jsonb WHERE slug IN ('bitcoin', 'bitcoin-reclaim-75k-q1-2027');
UPDATE public.entities SET type = 'company', arena = 'crypto', role = 'Public Crypto Exchange & Custodian', tags = ARRAY['Exchanges', 'Custody', 'Regulation'] WHERE slug = 'coinbase';
UPDATE public.entities SET slug = 'ethereum', type = 'asset', arena = 'crypto', role = 'Smart-Contract Network · ETH', tags = ARRAY['Layer 1', 'Smart Contracts', 'DeFi', 'Spot ETFs'], external_ids = external_ids || '{"legacy_slug":"ethereum-post-quantum-roadmap-2027"}'::jsonb WHERE slug IN ('ethereum', 'ethereum-post-quantum-roadmap-2027');
UPDATE public.entities SET slug = 'sec-crypto-custody', type = 'topic', arena = 'crypto', role = 'US Market Structure & Custody Rules', tags = ARRAY['Regulation', 'Custody', 'US Markets'], external_ids = external_ids || '{"legacy_slug":"sec-broker-dealer-crypto-custody-2027"}'::jsonb WHERE slug IN ('sec-crypto-custody', 'sec-broker-dealer-crypto-custody-2027');
UPDATE public.entities SET slug = 'solana', type = 'asset', arena = 'crypto', role = 'High-Throughput Layer-1 Network · SOL', tags = ARRAY['Layer 1', 'Smart Contracts', 'DeFi'], external_ids = external_ids || '{"legacy_slug":"solana-spot-etf-5b-inflows-2027"}'::jsonb WHERE slug IN ('solana', 'solana-spot-etf-5b-inflows-2027');
UPDATE public.entities SET type = 'company', arena = 'crypto', role = 'USD Stablecoin Issuer · USDT', tags = ARRAY['Stablecoins', 'Payments', 'Liquidity'] WHERE slug = 'tether';
UPDATE public.entities SET type = 'asset', arena = 'crypto', role = 'Cross-Border Settlement Asset · XRP', tags = ARRAY['Payments', 'Layer 1', 'Cross-Border'] WHERE slug = 'xrp';
