const TELEMETRY_CACHE_KEY = "wr_live_wikimedia_telemetry_v1";
const QUOTES_CACHE_KEY = "wr_live_quotes_v1";
const HIVE_CACHE_KEY = "wr_live_hive_index_v6";
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const QUOTES_TTL_MS = 5 * 60 * 1000; // 5 minutes
/**
 * Maps any signal to a canonical English Wikipedia article for real-time open attention telemetry.
 */
export function resolveCanonicalWikiArticle(signal) {
  const id = signal.id.toLowerCase();
  const title = signal.title.toLowerCase();
  const entity = (signal.entityName || "").toLowerCase();
  const ticker = (signal.observableTicker || "").toLowerCase();
  if (
    signal.observableSource === "wikipedia_pageviews" ||
    signal.observableSource === "wikimedia"
  ) {
    return signal.observableTicker.replace(/\s+/g, "_");
  }
  if (
    id.includes("nvda") ||
    title.includes("nvidia") ||
    entity.includes("nvidia") ||
    entity.includes("jensen")
  ) {
    return "Nvidia";
  }
  if (
    id.includes("openai") ||
    title.includes("openai") ||
    title.includes("gpt") ||
    entity.includes("altman")
  ) {
    return "OpenAI";
  }
  if (id.includes("us-funding-cr") || id.includes("120th-congress")) {
    return "United_States_Congress";
  }
  if (id.includes("ukraine")) {
    return "Ukraine";
  }
  if (id.includes("pqc") || title.includes("post-quantum")) {
    return "Post-quantum_cryptography";
  }
  if (id.includes("gemini") || title.includes("gemini")) {
    return "Gemini_(language_model)";
  }
  if (id.includes("amazon") || title.includes("amazon")) {
    return "Amazon_Web_Services";
  }
  if (id.includes("sec-custody") || title.includes("sec finalize")) {
    return "U.S._Securities_and_Exchange_Commission";
  }
  if (id.includes("tiger-woods") || title.includes("tiger woods")) {
    return "Tiger_Woods";
  }
  if (id.includes("nba") || title.includes("nba")) {
    return "National_Basketball_Association";
  }
  if (id.includes("heated-rivalry") || title.includes("sports-romance")) {
    return "Romance_novel";
  }
  if (id.includes("gta6") || title.includes("gta vi")) {
    return "Grand_Theft_Auto_VI";
  }
  if (id.includes("gold") || title.includes("gold")) {
    return "Gold";
  }
  if (id.includes("oil") || title.includes("crude oil")) {
    return "Petroleum";
  }
  if (
    id.includes("tsla") ||
    title.includes("tesla") ||
    entity.includes("musk") ||
    title.includes("fsd")
  ) {
    return "Tesla,_Inc.";
  }
  if (id.includes("btc") || ticker.includes("bitcoin") || title.includes("bitcoin")) {
    return "Bitcoin";
  }
  if (id.includes("eth") || ticker.includes("ethereum") || title.includes("ethereum")) {
    return "Ethereum";
  }
  if (id.includes("sol") || ticker.includes("solana") || title.includes("solana")) {
    return "Solana_(blockchain_platform)";
  }
  if (id.includes("fed") || title.includes("federal reserve") || title.includes("powell")) {
    return "Federal_Reserve";
  }
  if (
    id.includes("boe") ||
    id.includes("uk") ||
    title.includes("bank of england") ||
    title.includes("gbp")
  ) {
    return "Bank_of_England";
  }
  if (id.includes("spx") || title.includes("s&p 500")) {
    return "S%26P_500";
  }
  if (title.includes("anthropic") || title.includes("claude")) {
    return "Anthropic";
  }
  if (title.includes("druski")) {
    return "Druski";
  }
  if (title.includes("taylor swift")) {
    return "Taylor_Swift";
  }
  if (signal.entityName) {
    return signal.entityName.trim().replace(/\s+/g, "_");
  }
  return "Artificial_intelligence";
}
function formatWikiDate(d) {
  return d.toISOString().slice(0, 10).replace(/-/g, "") + "00";
}
async function fetchSignalWikiTelemetry(signal) {
  const article = resolveCanonicalWikiArticle(signal);
  const now = new Date();
  const end = new Date(now.getTime() - 24 * 3600 * 1000); // Yesterday UTC (latest complete day)
  const start = new Date(now.getTime() - 31 * 24 * 3600 * 1000);
  const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${article}/daily/${formatWikiDate(start)}/${formatWikiDate(end)}`;
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const items = data?.items || [];
    if (items.length < 5) return null;
    const viewsList = items.map((i) => Number(i.views) || 0);
    const totalViews = viewsList.reduce((acc, v) => acc + v, 0);
    const avg30d = Math.max(1, Math.round(totalViews / viewsList.length));
    const recent3 = viewsList.slice(-3);
    const recentAvg = recent3.reduce((acc, v) => acc + v, 0) / recent3.length;
    const latestDailyViews = viewsList[viewsList.length - 1] || Math.round(recentAvg);
    const rawVelocityPct = ((recentAvg - avg30d) / avg30d) * 100;
    const velocity7dPct = Math.round(rawVelocityPct * 10) / 10;
    // Normalize into a 0-100 Attention Index where 55 is baseline 30d average and spikes scale up to 96
    const ratio = recentAvg / avg30d;
    const baseAttention = signal.rawCrowdProbability ?? 76;
    const computedIndex = Math.round(
      Math.max(18, Math.min(96, baseAttention * 0.55 + (50 + (ratio - 1) * 45) * 0.45)),
    );
    const snapshots = items.slice(-14).map((item) => {
      const tsStr = item.timestamp; // YYYYMMDD00
      const iso = `${tsStr.slice(0, 4)}-${tsStr.slice(4, 6)}-${tsStr.slice(6, 8)}T00:00:00.000Z`;
      return {
        signalId: signal.id,
        value: Number(item.views) || 0,
        sourceApi: "wikimedia_rest_v1",
        capturedAt: iso,
      };
    });
    return {
      signalId: signal.id,
      wikiArticle: decodeURIComponent(article).replace(/_/g, " "),
      latestDailyViews,
      avg30dViews: avg30d,
      velocity7dPct,
      attentionIndex: computedIndex,
      snapshots,
      hydratedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
/**
 * Hydrates signals with live Wikimedia open attention telemetry in bounded batches.
 */
export async function hydrateSignalsWithLiveTelemetry(signals) {
  try {
    const rawCache = sessionStorage.getItem(TELEMETRY_CACHE_KEY);
    if (rawCache) {
      const parsed = JSON.parse(rawCache);
      if (parsed?.timestamp && Date.now() - parsed.timestamp < CACHE_TTL_MS && parsed.data) {
        return parsed.data;
      }
    }
  } catch {}
  const targetSignals = signals.slice(0, 24);
  const results = await Promise.all(targetSignals.map((s) => fetchSignalWikiTelemetry(s)));
  const map = {};
  for (const r of results) {
    if (r) {
      map[r.signalId] = r;
    }
  }
  try {
    if (Object.keys(map).length > 0) {
      sessionStorage.setItem(
        TELEMETRY_CACHE_KEY,
        JSON.stringify({ timestamp: Date.now(), data: map }),
      );
    }
  } catch {}
  return map;
}
const MATCH_STOP_WORDS = new Set([
  "will",
  "the",
  "and",
  "for",
  "from",
  "with",
  "that",
  "this",
  "into",
  "over",
  "under",
  "after",
  "before",
  "than",
  "by",
  "in",
  "on",
  "of",
  "to",
  "at",
  "as",
  "is",
  "be",
  "are",
  "its",
  "next",
  "new",
  "more",
  "any",
  "end",
  "2025",
  "2026",
  "2027",
]);
/**
 * Classifies whether a matched external prediction market asks the same question as the signal ('direct')
 * or merely tracks the same entity/topic ('related'), preventing misleading apples-to-oranges gaps.
 */
export function classifyMarketMatch(signal, marketQuestion, query) {
  if (!marketQuestion) return "related";
  const sigText =
    `${signal.title} ${signal.claimQuestion || ""} ${signal.checkableMilestone || ""}`.toLowerCase();
  const mktText = marketQuestion.toLowerCase();
  const queryTerms = new Set(query.toLowerCase().split(/\s+/).filter(Boolean));
  const extractMeaningful = (txt) =>
    txt
      .replace(/[^a-z0-9%\s-]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !MATCH_STOP_WORDS.has(w) && !queryTerms.has(w));
  const sigWords = new Set(extractMeaningful(sigText));
  const mktWords = extractMeaningful(mktText);
  let overlap = 0;
  for (const w of mktWords) {
    if (sigWords.has(w)) overlap += 1;
  }
  return overlap >= 2 ? "direct" : "related";
}
const MARKET_ODDS_CACHE_KEY = "wr_live_market_odds_v1";
/**
 * Maps a signal to a concise keyword query for read-only Polymarket / Manifold / GitHub / ArXiv lookup.
 */
export function resolveMarketQuery(signal) {
  const id = signal.id.toLowerCase();
  const title = signal.title.toLowerCase();
  const entity = (signal.entityName || "").toLowerCase();
  const ticker = (signal.observableTicker || "").toLowerCase();
  if (
    id.includes("nvda") ||
    title.includes("nvidia") ||
    entity.includes("nvidia") ||
    entity.includes("jensen")
  ) {
    return "nvidia";
  }
  if (
    id.includes("openai") ||
    title.includes("openai") ||
    title.includes("gpt") ||
    entity.includes("altman")
  ) {
    return "openai";
  }
  if (id.includes("devin") || title.includes("cognition") || title.includes("swe-bench")) {
    return "ai";
  }
  if (
    id.includes("tsla") ||
    title.includes("tesla") ||
    entity.includes("musk") ||
    title.includes("fsd")
  ) {
    return "tesla";
  }
  if (id.includes("btc") || ticker.includes("bitcoin") || title.includes("bitcoin")) {
    return "bitcoin";
  }
  if (id.includes("eth") || ticker.includes("ethereum") || title.includes("ethereum")) {
    return "ethereum";
  }
  if (id.includes("sol") || ticker.includes("solana") || title.includes("solana")) {
    return "solana";
  }
  if (
    id.includes("fed") ||
    id.includes("us10y") ||
    title.includes("federal reserve") ||
    title.includes("fed ")
  ) {
    return "fed";
  }
  if (
    id.includes("boe") ||
    id.includes("ftse") ||
    id.includes("gbp") ||
    title.includes("bank of england")
  ) {
    return "bank of england";
  }
  if (
    id.includes("spx") ||
    id.includes("ixic") ||
    title.includes("s&p 500") ||
    title.includes("nasdaq")
  ) {
    return "s&p 500";
  }
  if (id.includes("gold") || title.includes("gold")) {
    return "gold";
  }
  if (id.includes("oil") || title.includes("oil") || title.includes("opec")) {
    return "oil";
  }
  if (title.includes("anthropic") || title.includes("claude")) {
    return "anthropic";
  }
  if (title.includes("taylor swift") || id.includes("swift")) {
    return "taylor swift";
  }
  if (title.includes("climate") || id.includes("climate")) {
    return "climate";
  }
  if (signal.entityName) {
    return signal.entityName.trim().toLowerCase().slice(0, 32);
  }
  return "ai";
}
/**
 * Hydrates signals with live read-only public prediction market odds (Polymarket / Manifold)
 * and open developer/research momentum (GitHub / ArXiv) via /api/market-odds.
 */
export async function hydrateSignalsWithMarketOdds(signals) {
  try {
    const rawCache = sessionStorage.getItem(MARKET_ODDS_CACHE_KEY);
    if (rawCache) {
      const parsed = JSON.parse(rawCache);
      if (parsed?.timestamp && Date.now() - parsed.timestamp < CACHE_TTL_MS && parsed.data) {
        return parsed.data;
      }
    }
  } catch {}
  const targetSignals = signals.slice(0, 24);
  const queryBySignalId = new Map();
  const uniqueQueries = [];
  const seenQueries = new Set();
  for (const sig of targetSignals) {
    const q = resolveMarketQuery(sig);
    queryBySignalId.set(sig.id, q);
    if (!seenQueries.has(q)) {
      seenQueries.add(q);
      uniqueQueries.push(q);
    }
  }
  if (uniqueQueries.length === 0) return {};
  try {
    const apiResults = {};
    for (let i = 0; i < uniqueQueries.length; i += 14) {
      const chunk = uniqueQueries.slice(i, i + 14);
      const queryParam = chunk.join(",");
      const res = await fetch(
        `/api/public/market-odds?queries=${encodeURIComponent(queryParam)}&momentum=1`,
        {
          headers: { Accept: "application/json" },
        },
      );
      if (!res.ok) continue;
      const payload = await res.json();
      Object.assign(apiResults, payload?.results || {});
    }
    if (Object.keys(apiResults).length === 0) return {};
    const map = {};
    for (const sig of targetSignals) {
      const q = queryBySignalId.get(sig.id);
      if (!q) continue;
      const matched = apiResults[q];
      if (!matched) continue;
      map[sig.id] = {
        signalId: sig.id,
        query: q,
        source: matched.source || null,
        question: matched.question || null,
        matchType: classifyMarketMatch(sig, matched.question, q),
        probability: typeof matched.probability === "number" ? matched.probability : null,
        volume24h: Number(matched.volume24h || 0),
        url: matched.url || null,
        updatedAt: matched.updatedAt || new Date().toISOString(),
        githubRepos: matched.momentum?.githubRepos,
        arxivPapers: matched.momentum?.arxivPapers,
      };
    }
    try {
      if (Object.keys(map).length > 0) {
        sessionStorage.setItem(
          MARKET_ODDS_CACHE_KEY,
          JSON.stringify({ timestamp: Date.now(), data: map }),
        );
      }
    } catch {}
    return map;
  } catch {
    return {};
  }
}

/**
 * Fetches live CoinGecko, Yahoo Finance, and Wikimedia snapshots from /api/public/snapshot-signals.
 */
export async function hydrateSignalsWithQuotes() {
  try {
    const rawCache = sessionStorage.getItem(QUOTES_CACHE_KEY);
    if (rawCache) {
      const parsed = JSON.parse(rawCache);
      if (parsed?.timestamp && Date.now() - parsed.timestamp < QUOTES_TTL_MS && parsed.data) {
        return parsed.data;
      }
    }
  } catch {}
  try {
    const res = await fetch("/api/public/snapshot-signals", {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const payload = await res.json();
    const snapshots = Array.isArray(payload?.snapshots) ? payload.snapshots : [];
    if (snapshots.length === 0) return null;
    const byTicker = {};
    for (const q of snapshots) {
      if (q?.ticker) byTicker[q.ticker] = q;
    }
    const data = { capturedAt: payload.capturedAt || new Date().toISOString(), byTicker };
    try {
      sessionStorage.setItem(QUOTES_CACHE_KEY, JSON.stringify({ timestamp: Date.now(), data }));
    } catch {}
    return data;
  } catch {
    return null;
  }
}

/**
 * Maps any signal to a concise internet search topic for the unified Hive Index.
 */
export function resolveHiveTopic(signal) {
  const id = (signal.id || "").toLowerCase();
  if (id.includes("us-funding-cr")) return "US government shutdown";
  if (id.includes("120th-congress")) return "120th US Congress";
  if (id.includes("ukraine")) return "Ukraine security talks";
  if (id.includes("pqc-nist")) return "Post-quantum cryptography";
  if (id.includes("gemini")) return "Google Gemini";
  if (id.includes("anthropic")) return "Anthropic";
  if (id.includes("amazon")) return "Amazon AWS";
  if (id.includes("btc")) return "Bitcoin";
  if (id.includes("eth")) return "Ethereum";
  if (id.includes("sol")) return "Solana";
  if (id.includes("sec-custody")) return "SEC crypto custody";
  if (id.includes("fed")) return "Federal Reserve";
  if (id.includes("spx")) return "S&P 500";
  if (id.includes("gold")) return "Gold price";
  if (id.includes("oil")) return "Crude oil";
  if (id.includes("tiger-woods")) return "Tiger Woods";
  if (id.includes("nba")) return "NBA";
  if (id.includes("heated-rivalry")) return "Heated Rivalry";
  if (id.includes("gta6")) return "GTA VI";
  if (id.includes("openai")) return "OpenAI";
  if (id.includes("nvda")) return "NVIDIA";
  if (id.includes("tsla")) return "Tesla robotaxi";
  return (signal.entityName || signal.observableTicker || signal.title || "AI").slice(0, 60);
}

/**
 * Hydrates signals with the unified 0–100 quality-weighted Hive relevance index
 * via /api/public/hive-index.
 */
export async function hydrateSignalsWithHive(signals) {
  try {
    const rawCache = sessionStorage.getItem(HIVE_CACHE_KEY);
    if (rawCache) {
      const parsed = JSON.parse(rawCache);
      if (parsed?.timestamp && Date.now() - parsed.timestamp < CACHE_TTL_MS && parsed.data) {
        return parsed.data;
      }
    }
  } catch {}
  const targetSignals = signals.slice(0, 24);
  if (targetSignals.length === 0) return {};
  try {
    const topics = targetSignals.map((s) => ({
      id: s.id,
      topic: resolveHiveTopic(s),
      wiki: resolveCanonicalWikiArticle(s),
    }));
    const res = await fetch("/api/public/hive-index", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ topics }),
    });
    if (!res.ok) return {};
    const payload = await res.json();
    const map = payload?.results || {};
    try {
      if (Object.keys(map).length > 0) {
        sessionStorage.setItem(
          HIVE_CACHE_KEY,
          JSON.stringify({ timestamp: Date.now(), data: map }),
        );
      }
    } catch {}
    return map;
  } catch {
    return {};
  }
}

/**
 * Merges live quotes, Wikimedia attention telemetry, external market odds, and Hive Index onto a signal array.
 */
export function mergeLiveSignalData(signals, { quotes, telemetry, marketOdds, hive }) {
  return signals.map((s) => {
    let next = s;
    const quote = quotes?.byTicker?.[s.observableTicker];
    if (quote && typeof quote.price === "number" && Number.isFinite(quote.price)) {
      if (quote.source === "wikimedia") {
        next = {
          ...next,
          rawCrowdProbability: quote.price,
          currentValueUpdatedAt: quotes.capturedAt,
        };
      } else {
        next = {
          ...next,
          currentValue: quote.price,
          change24hPct:
            typeof quote.change24h === "number"
              ? Math.round(quote.change24h * 100) / 100
              : next.change24hPct,
          currentValueUpdatedAt: quotes.capturedAt,
          liveQuoteSource: quote.source,
        };
      }
    }
    const tel = telemetry?.[s.id];
    if (tel) {
      next = {
        ...next,
        rawCrowdProbability: tel.attentionIndex ?? next.rawCrowdProbability,
        liveTelemetry: tel,
      };
    }
    const mkt = marketOdds?.[s.id];
    if (mkt) {
      next = {
        ...next,
        liveMarket: mkt,
        ...(mkt.matchType === "direct" && typeof mkt.probability === "number"
          ? { marketConsensusProb: mkt.probability }
          : {}),
      };
    }
    const hiveItem = hive?.[s.id];
    if (hiveItem && typeof hiveItem.hive === "number") {
      next = {
        ...next,
        rawCrowdProbability: hiveItem.hive,
        hiveScore: hiveItem.hive,
        hiveTier: hiveItem.tier,
        hiveDelta7d: typeof hiveItem.delta7d === "number" ? hiveItem.delta7d : null,
        hiveSharePct: typeof hiveItem.sharePct === "number" ? hiveItem.sharePct : null,
        hiveRank: typeof hiveItem.rank === "number" ? hiveItem.rank : null,
        hiveData: hiveItem,
      };
    }
    return next;
  });
}
