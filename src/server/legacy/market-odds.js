// api/market-odds.js
// Read-only public prediction market odds & open momentum aggregator (UK-compliant journalism/data layer).
// Sources: Polymarket Gamma public API, Manifold Markets public API, GitHub Search API, ArXiv API.

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes in-memory cache
let topMarketsCache = { timestamp: 0, markets: [] };
const queryCache = new Map();

function parseOutcomeYesProb(outcomePrices) {
  try {
    const arr = typeof outcomePrices === "string" ? JSON.parse(outcomePrices) : outcomePrices;
    if (!Array.isArray(arr) || arr.length === 0) return null;
    const yes = Number(arr[0]);
    if (!Number.isFinite(yes) || yes < 0 || yes > 1) return null;
    return Math.round(yes * 100);
  } catch {
    return null;
  }
}

function isLiveMovingProb(prob) {
  return typeof prob === "number" && Number.isFinite(prob) && prob >= 2 && prob <= 98;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTopPolymarketPool() {
  if (Date.now() - topMarketsCache.timestamp < CACHE_TTL_MS && topMarketsCache.markets.length > 0) {
    return topMarketsCache.markets;
  }

  try {
    const res = await fetchWithTimeout(
      "https://gamma-api.polymarket.com/markets?active=true&closed=false&limit=100&order=volume24hr&ascending=false",
      { headers: { Accept: "application/json" } },
      7000,
    );
    if (!res.ok) return topMarketsCache.markets;
    const raw = await res.json();
    const normalized = (Array.isArray(raw) ? raw : [])
      .map((m) => {
        const prob = parseOutcomeYesProb(m.outcomePrices);
        return {
          source: "Polymarket",
          question: String(m.question || "").trim(),
          slug: String(m.slug || ""),
          eventSlug: String(m.events?.[0]?.slug || m.slug || ""),
          probability: prob,
          volume24h: Math.round(Number(m.volume24hr || m.volumeNum || 0)),
          url: m.events?.[0]?.slug
            ? `https://polymarket.com/event/${m.events[0].slug}`
            : `https://polymarket.com/market/${m.slug}`,
        };
      })
      .filter((m) => m.question && isLiveMovingProb(m.probability));

    topMarketsCache = { timestamp: Date.now(), markets: normalized };
    return normalized;
  } catch {
    return topMarketsCache.markets;
  }
}

async function searchPolymarket(query) {
  try {
    const res = await fetchWithTimeout(
      `https://gamma-api.polymarket.com/public-search?q=${encodeURIComponent(query)}`,
      { headers: { Accept: "application/json" } },
      5500,
    );
    if (!res.ok) return null;
    const data = await res.json();
    const events = Array.isArray(data?.events) ? data.events : [];

    let best = null;
    for (const ev of events.slice(0, 8)) {
      if (ev.closed) continue;
      const markets = Array.isArray(ev.markets) ? ev.markets : [];
      for (const m of markets) {
        if (m.closed || m.active === false) continue;
        const prob = parseOutcomeYesProb(m.outcomePrices);
        if (!isLiveMovingProb(prob)) continue;
        const vol = Math.round(
          Number(m.volume24hr || ev.volume24hr || m.volumeNum || ev.volume || 0),
        );
        if (!best || vol > best.volume24h) {
          best = {
            source: "Polymarket",
            question: String(m.question || ev.title || "").trim(),
            probability: prob,
            volume24h: vol,
            url: ev.slug ? `https://polymarket.com/event/${ev.slug}` : "https://polymarket.com",
          };
        }
      }
    }
    return best;
  } catch {
    return null;
  }
}

async function searchManifold(query) {
  try {
    const res = await fetchWithTimeout(
      `https://api.manifold.markets/v0/search-markets?term=${encodeURIComponent(query)}&sort=liquidity&filter=open&contractType=BINARY&limit=5`,
      { headers: { Accept: "application/json" } },
      5500,
    );
    if (!res.ok) return null;
    const list = await res.json();
    if (!Array.isArray(list)) return null;

    for (const m of list) {
      if (m.isResolved || typeof m.probability !== "number") continue;
      const prob = Math.round(m.probability * 100);
      if (!isLiveMovingProb(prob)) continue;
      return {
        source: "Manifold",
        question: String(m.question || "").trim(),
        probability: prob,
        volume24h: Math.round(Number(m.volume24Hours || m.volume || 0)),
        url: String(m.url || "https://manifold.markets"),
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchMomentumCounts(query) {
  const result = {};
  const tasks = [
    fetchWithTimeout(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=1`,
      {
        headers: { Accept: "application/vnd.github+json", "User-Agent": "WiggleRoom-MetaTerminal" },
      },
      4000,
    )
      .then(async (r) => {
        if (!r.ok) return;
        const d = await r.json();
        if (typeof d?.total_count === "number") result.githubRepos = d.total_count;
      })
      .catch(() => {}),
    fetchWithTimeout(
      `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=1`,
      { headers: { Accept: "application/atom+xml" } },
      4000,
    )
      .then(async (r) => {
        if (!r.ok) return;
        const xml = await r.text();
        const match = xml.match(/<opensearch:totalResults[^>]*>(\d+)/);
        if (match) result.arxivPapers = Number(match[1]);
      })
      .catch(() => {}),
  ];

  await Promise.all(tasks);
  return result;
}

const STOP_WORDS = new Set([
  "of",
  "the",
  "and",
  "for",
  "in",
  "on",
  "to",
  "by",
  "at",
  "or",
  "an",
  "is",
  "be",
]);

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchFromPool(pool, query) {
  const cleanQuery = query.trim().toLowerCase();
  const terms = cleanQuery
    .split(/[\s,|]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  if (terms.length === 0) return null;

  const termRegexes = terms.map((t) => new RegExp(`\\b${escapeRegex(t)}\\b`, "i"));
  let best = null;
  let bestScore = 0;

  for (const m of pool) {
    const qText = m.question;
    let matchedCount = 0;
    for (const rx of termRegexes) {
      if (rx.test(qText)) matchedCount += 1;
    }
    // Require all significant terms to match (so "bank of england" never matches "Prime Minister of Israel")
    if (matchedCount < terms.length) continue;

    const exactPhraseBonus = qText.toLowerCase().includes(cleanQuery) ? 2 : 0;
    const score = matchedCount + exactPhraseBonus;
    if (score > bestScore || (score === bestScore && m.volume24h > (best?.volume24h || 0))) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

async function resolveQueryMarket(rawQuery, pool, includeMomentum) {
  const key = rawQuery.trim().toLowerCase();
  if (!key) return null;

  const cacheKey = `${key}::${includeMomentum ? "1" : "0"}`;
  const cached = queryCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  // 1. Check top liquid Polymarket pool first (instant, zero extra request)
  let match = matchFromPool(pool, key);

  // 2. Fall back to Polymarket live search if pool had no match
  if (!match) {
    match = await searchPolymarket(key);
  }

  // 3. Fall back to Manifold Markets public open binary markets
  if (!match) {
    match = await searchManifold(key);
  }

  const momentum = includeMomentum ? await fetchMomentumCounts(key) : undefined;
  const payload = match
    ? {
        ...match,
        updatedAt: new Date().toISOString(),
        ...(momentum && Object.keys(momentum).length > 0 ? { momentum } : {}),
      }
    : momentum && Object.keys(momentum).length > 0
      ? {
          source: null,
          question: null,
          probability: null,
          volume24h: 0,
          url: null,
          updatedAt: new Date().toISOString(),
          momentum,
        }
      : null;

  queryCache.set(cacheKey, { timestamp: Date.now(), data: payload });
  return payload;
}

export async function resolveSingleMarketOdds(rawQuery) {
  const q = String(rawQuery || "").trim();
  if (!q) return null;
  const pool = await fetchTopPolymarketPool();
  return resolveQueryMarket(q, pool, false);
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed. Use GET." });
  }

  const rawQueries = String(req.query?.queries || "").trim();
  const includeMomentum = req.query?.momentum === "1" || req.query?.momentum === "true";

  try {
    const pool = await fetchTopPolymarketPool();

    if (!rawQueries) {
      res.setHeader?.("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
      return res.status(200).json({
        source: "Polymarket",
        count: pool.length,
        markets: pool.slice(0, 20),
        updatedAt: new Date().toISOString(),
      });
    }

    const queries = rawQueries
      .split(",")
      .map((q) => q.trim())
      .filter(Boolean)
      .slice(0, 14);

    const results = {};
    const entries = await Promise.all(
      queries.map(async (q) => [q, await resolveQueryMarket(q, pool, includeMomentum)]),
    );

    for (const [q, val] of entries) {
      if (val) results[q] = val;
    }

    res.setHeader?.("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json({
      results,
      poolSize: pool.length,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(500).json({
      error: "Failed to aggregate public market odds",
      details: err?.message || "Unknown error",
    });
  }
}
