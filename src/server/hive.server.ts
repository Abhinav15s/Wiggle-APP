export type HivePillars = {
  news: number | null;
  youtube: number | null;
  wikipedia: number | null;
  search: number | null;
  discussion?: number | null;
};

export type HiveHistoryPoint = {
  date: string;
  hive: number;
  wikiViews: number | null;
  newsCount: number;
};

export type PublicHiveHistoryPoint = {
  date: string;
  hive: number;
};

export type HiveQualityMetrics = {
  signalToNoise: number;
  voiceBreadth: number;
  duplicatesFiltered: number;
};

export type HiveDriverPillar = "news" | "youtube" | "discussion";

export type HiveDriver = {
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  pillar: HiveDriverPillar;
};

export type HiveScoreResult = {
  topic: string;
  arena?: string | null;
  hive: number;
  tier: "Surging" | "Hot" | "Active" | "Quiet";
  delta7d: number;
  sharePct: number | null;
  shareArenaPct?: number | null;
  shareArenaDelta7d?: number | null;
  shareArenaHistory?: number[] | undefined;
  rank: number | null;
  rankArena?: number | null;
  arenaCount?: number | null;
  totalCount?: number | null;
  quality: HiveQualityMetrics;
  pillars: HivePillars;
  drivers?: HiveDriver[];
  details: {
    news24h: number;
    news7d: number;
    uniquePublishers: number;
    tier1Publishers: number;
    youtubeWeeklyViews: number;
    youtubeVideosFound: number;
    uniqueChannels: number;
    verifiedChannels: number;
    wikiDailyViews: number | null;
    wikiVelocity7dPct: number | null;
    discussionStories: number;
    trendingMatch: boolean;
  };
  history: HiveHistoryPoint[];
  historySource?: "snapshots" | "modelled";
  snapshotAt?: string | null;
  updatedAt: string;
};

export type PublicHiveScoreResult = {
  topic: string;
  arena?: string | null;
  hive: number;
  tier: "Surging" | "Hot" | "Active" | "Quiet";
  delta7d: number;
  sharePct: number | null;
  shareArenaPct?: number | null;
  shareArenaDelta7d?: number | null;
  shareArenaHistory?: number[] | undefined;
  rank: number | null;
  rankArena?: number | null;
  arenaCount?: number | null;
  totalCount?: number | null;
  quality: {
    signalToNoise: number;
    voiceBreadth: number;
  };
  pillars?: HivePillars;
  drivers?: HiveDriver[];
  history: PublicHiveHistoryPoint[];
  historySource?: "snapshots" | "modelled";
  snapshotAt?: string | null;
  updatedAt: string;
};

export type ParsedNewsItem = {
  title: string;
  sourceDomain: string;
  sourceName: string;
  publishedAtMs: number;
  url?: string | undefined;
};

export type ParsedVideoItem = {
  title: string;
  channel: string;
  verified: boolean;
  views: number;
  durationSeconds: number | null;
  ageHours: number | null;
  url?: string | undefined;
};

export type ParsedDiscussionItem = {
  title: string;
  author: string;
  points: number;
  comments: number;
  url?: string | undefined;
  publishedAtMs?: number | undefined;
};

const CACHE_TTL_MS = 15 * 60 * 1000;
const topicCache = new Map<string, { timestamp: number; data: HiveScoreResult }>();
let trendsCache: { timestamp: number; items: Array<{ title: string; traffic: number }> } = {
  timestamp: 0,
  items: [],
};

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "that",
  "this",
  "into",
  "over",
  "under",
  "after",
  "before",
  "about",
  "what",
  "when",
  "where",
  "which",
  "will",
  "would",
  "could",
  "should",
  "have",
  "has",
  "had",
  "are",
  "was",
  "were",
  "been",
  "being",
  "not",
  "but",
  "out",
  "new",
  "now",
  "how",
  "why",
  "who",
  "all",
  "more",
  "most",
  "some",
  "than",
  "then",
  "them",
  "they",
  "their",
  "your",
  "our",
  "its",
  "his",
  "her",
  "she",
  "you",
  "can",
  "may",
  "just",
  "like",
  "here",
  "there",
  "news",
  "update",
  "latest",
  "today",
  "video",
  "official",
  "full",
  "live",
  "watch",
]);

/**
 * Domain-agnostic publisher credibility tiers (global news, business, science,
 * tech, culture, entertainment, sports, gaming, finance).
 */
const TIER_1_PUBLISHERS = new Set([
  "reuters.com",
  "apnews.com",
  "bloomberg.com",
  "ft.com",
  "wsj.com",
  "nytimes.com",
  "economist.com",
  "bbc.com",
  "bbc.co.uk",
  "cnbc.com",
  "washingtonpost.com",
  "theguardian.com",
  "barrons.com",
  "forbes.com",
  "axios.com",
  "politico.com",
  "npr.org",
  "pbs.org",
  "theatlantic.com",
  "newyorker.com",
  "time.com",
  "techcrunch.com",
  "theverge.com",
  "wired.com",
  "arstechnica.com",
  "technologyreview.com",
  "nature.com",
  "science.org",
  "scientificamerican.com",
  "theinformation.com",
  "semafor.com",
  "404media.co",
  "zdnet.com",
  "engadget.com",
  "cnet.com",
  "tomshardware.com",
  "venturebeat.com",
  "variety.com",
  "deadline.com",
  "hollywoodreporter.com",
  "rollingstone.com",
  "billboard.com",
  "pitchfork.com",
  "vulture.com",
  "espn.com",
  "theathletic.com",
  "si.com",
  "ign.com",
  "eurogamer.net",
  "polygon.com",
  "pcgamer.com",
  "complex.com",
  "people.com",
  "vanityfair.com",
  "coindesk.com",
  "theblock.co",
  "blockworks.co",
  "marketwatch.com",
  "morningstar.com",
]);

const TIER_2_PUBLISHERS = new Set([
  "cnn.com",
  "usatoday.com",
  "nbcnews.com",
  "abcnews.go.com",
  "cbsnews.com",
  "foxnews.com",
  "foxbusiness.com",
  "latimes.com",
  "chicagotribune.com",
  "bostonglobe.com",
  "businessinsider.com",
  "insider.com",
  "fastcompany.com",
  "inc.com",
  "fortune.com",
  "qz.com",
  "mashable.com",
  "gizmodo.com",
  "decrypt.co",
  "cointelegraph.com",
  "bleacherreport.com",
  "cbssports.com",
  "nbcsports.com",
  "skysports.com",
  "thegrio.com",
  "hypebeast.com",
  "gamespot.com",
  "dexerto.com",
  "space.com",
  "nasaspaceflight.com",
  "electrek.co",
  "yahoo.com",
  "finance.yahoo.com",
  "msn.com",
  "independent.co.uk",
  "telegraph.co.uk",
  "sky.com",
  "tmz.com",
  "ew.com",
  "kotaku.com",
  "seekingalpha.com",
]);

const PR_WIRE_PUBLISHERS = new Set([
  "prnewswire.com",
  "globenewswire.com",
  "businesswire.com",
  "accesswire.com",
  "einpresswire.com",
  "openpr.com",
  "newswire.com",
  "prweb.com",
]);

const SPAM_PATTERNS =
  /\b(100x|1000x|free\s+giveaway|airdrop\s+claim|guaranteed\s+profit|click\s+link\s+in\s+bio|must\s+watch\s+before\s+deleted|you\s+won'?t\s+believe|buy\s+now\s+before)\b/i;

const LIVE_INTENT_QUERY_PATTERN =
  /\b(news|today|latest|update|updates|2026|2025|price|stock|release|launch|delay|announcement|earnings|lawsuit|controversy|review|vs|explained|why|live|score|schedule|prediction|ipo|rate|drama|new)\b/i;

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function tierForScore(score: number): HiveScoreResult["tier"] {
  if (score >= 80) return "Surging";
  if (score >= 60) return "Hot";
  if (score >= 40) return "Active";
  return "Quiet";
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&#x27;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function stripPublisherSuffix(headline: string): string {
  const cleaned = decodeHtmlEntities(headline);
  const idx = cleaned.lastIndexOf(" - ");
  if (idx > 14) {
    return cleaned.slice(0, idx).trim();
  }
  return cleaned;
}

export function normalizeDomain(rawUrlOrDomain: string): string {
  const raw = rawUrlOrDomain.trim().toLowerCase();
  if (!raw) return "";
  try {
    const withProto =
      raw.startsWith("http://") || raw.startsWith("https://") ? raw : `https://${raw}`;
    const host = new URL(withProto).hostname.toLowerCase();
    return host.replace(/^www\./, "");
  } catch {
    return raw.replace(/^www\./, "").split("/")[0] || "";
  }
}

export function getPublisherAuthority(domain: string): number {
  const host = normalizeDomain(domain);
  if (!host) return 0.75;
  if (PR_WIRE_PUBLISHERS.has(host)) return 0.45;
  if (TIER_1_PUBLISHERS.has(host)) return 1.55;
  if (TIER_2_PUBLISHERS.has(host)) return 1.15;
  // Match subdomains of trusted outlets (e.g. edition.cnn.com, markets.ft.com)
  const parts = host.split(".");
  if (parts.length > 2) {
    const root2 = parts.slice(-2).join(".");
    const root3 = parts.slice(-3).join(".");
    if (PR_WIRE_PUBLISHERS.has(root2)) return 0.45;
    if (TIER_1_PUBLISHERS.has(root2) || TIER_1_PUBLISHERS.has(root3)) return 1.55;
    if (TIER_2_PUBLISHERS.has(root2) || TIER_2_PUBLISHERS.has(root3)) return 1.15;
  }
  return 0.75;
}

function normalizeForTokens(input: string): string {
  return decodeHtmlEntities(input)
    .toLowerCase()
    .replace(/s\s*&\s*p/g, "sp500")
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractTokens(input: string, minLength = 2): string[] {
  const norm = normalizeForTokens(input);
  if (!norm) return [];
  return norm.split(" ").filter((t) => t.length >= minLength && !STOP_WORDS.has(t));
}

/**
 * Measures contextual topic relevance so off-topic search recommendations or
 * unrelated clickbait do not inflate a topic's Hive score.
 */
const DISAMBIGUATION_NEGATIVE_TERMS: Record<string, string[]> = {
  cursor: ["-mouse", "-pointer", "-sql", "-database"],
  apple: ["-fruit", "-orchard", "-pie", "-cider"],
  gemini: ["-horoscope", "-zodiac", "-astrology"],
  gold: ["-jewelry", "-medal", "-olympic"],
  xrp: ["-printer", "-xerox"],
};

export function buildDisambiguatedQuery(
  topic: string,
  aliases?: string[] | undefined,
  wikiArticle?: string | undefined,
): string {
  const cleanTopic = topic.trim();
  const key = cleanTopic.toLowerCase();
  const cleanAliases = (aliases || [])
    .map((a) => a.trim())
    .filter((a) => a.length >= 2 && a.toLowerCase() !== key);
  const negatives = DISAMBIGUATION_NEGATIVE_TERMS[key] || [];
  const isSingleWord = !cleanTopic.includes(" ");
  const hasExplicitDisambiguation = cleanAliases.length > 0 || negatives.length > 0;

  if (!isSingleWord && !hasExplicitDisambiguation) {
    return cleanTopic;
  }

  const primaryClause =
    cleanAliases.length > 0
      ? `("${cleanTopic}" OR "${cleanAliases.slice(0, 2).join('" OR "')}")`
      : wikiArticle && wikiArticle.replace(/_/g, " ").toLowerCase() !== key
        ? `("${cleanTopic}" OR "${wikiArticle.replace(/_/g, " ")}")`
        : `"${cleanTopic}"`;

  return negatives.length > 0 ? `${primaryClause} ${negatives.join(" ")}` : primaryClause;
}

const BENCHMARK_TOPIC_PATTERN = /\b(s&p\s*500|nasdaq|gold|crude\s*oil|dollar\s*index)\b/i;
const INDEX_CHURN_NOISE_PATTERN =
  /\(\s*(nyse|nasdaq|tsx|asx|lse|otc)\s*:|\b(dropped from|added to|removed from|replaces .+ in|mining\.com\.au|why unhedged)\b/i;

export function isRelevantDriverHeadline(
  title: string,
  topic: string,
  aliases?: string[] | undefined,
): boolean {
  const cleanTitle = stripPublisherSuffix(title);
  if (!cleanTitle) return false;
  if (BENCHMARK_TOPIC_PATTERN.test(topic) && INDEX_CHURN_NOISE_PATTERN.test(cleanTitle)) {
    return false;
  }
  return (
    computeContextualRelevance(cleanTitle, topic, aliases) >= 0.72 &&
    computeSpamMultiplier(cleanTitle) >= 0.65
  );
}

export function computeContextualRelevance(
  text: string,
  topic: string,
  aliases?: string[] | undefined,
): number {
  const normText = normalizeForTokens(text);
  const normTopic = normalizeForTokens(topic);
  if (!normText || !normTopic) return 0.2;
  if (normText.includes(normTopic)) return 1.0;

  if (aliases && aliases.length > 0) {
    for (const alias of aliases) {
      const normAlias = normalizeForTokens(alias);
      if (normAlias.length >= 2 && normText.includes(normAlias)) return 0.92;
    }
  }

  const topicTokens = extractTokens(topic, 2);
  if (topicTokens.length === 0) return 0.5;

  const textTokens = extractTokens(text, 2);
  const textSet = new Set(textTokens);
  let matched = 0;
  let strongMatch = false;

  for (const token of topicTokens) {
    const exact = textSet.has(token);
    const stemMatch =
      !exact &&
      token.length >= 4 &&
      textTokens.some((candidate) => candidate.startsWith(token) || token.startsWith(candidate));
    if (exact || stemMatch) {
      matched += 1;
      if (token.length >= 4) strongMatch = true;
    }
  }

  const ratio = matched / topicTokens.length;
  if (ratio >= 1) return 1.0;
  if (ratio >= 0.5) return 0.75;
  if (matched >= 1 && strongMatch) return 0.48;
  if (matched >= 1) return 0.3;
  return 0.1;
}

/**
 * Penalizes clickbait, promotional spam, shouting ALL-CAPS headlines, and punctuation spam.
 */
export function computeSpamMultiplier(title: string): number {
  const clean = decodeHtmlEntities(title);
  if (!clean) return 0.5;
  let mult = 1.0;
  if (SPAM_PATTERNS.test(clean)) {
    mult *= 0.35;
  }
  const letters = clean.replace(/[^A-Za-z]/g, "");
  if (letters.length >= 16) {
    const upper = clean.replace(/[^A-Z]/g, "").length;
    if (upper / letters.length >= 0.72) {
      mult *= 0.6;
    }
  }
  if (/!{3,}|\?{3,}|[!?]{4,}/.test(clean)) {
    mult *= 0.7;
  }
  return Math.max(0.25, mult);
}

export function jaccardSimilarity(tokensA: Set<string>, tokensB: Set<string>): number {
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let intersection = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) intersection += 1;
  }
  const union = tokensA.size + tokensB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

function isNearDuplicateHeadline(candidate: Set<string>, seen: Set<string>[]): boolean {
  if (candidate.size < 3) return false;
  for (const existing of seen) {
    if (existing.size < 3) continue;
    const jaccard = jaccardSimilarity(candidate, existing);
    if (jaccard >= 0.6) return true;
    let overlap = 0;
    for (const t of candidate) {
      if (existing.has(t)) overlap += 1;
    }
    const minSize = Math.min(candidate.size, existing.size);
    if (minSize >= 4 && overlap / minSize >= 0.8) return true;
  }
  return false;
}

function parseApproxTraffic(raw: string): number {
  const digits = raw.replace(/[^0-9]/g, "");
  return digits ? Number(digits) : 0;
}

export function parseYoutubeViews(raw: string | undefined): number {
  if (!raw) return 0;
  const clean = raw.replace(/views?/i, "").trim();
  const compact = clean.match(/^([\d.]+)\s*([KMB])$/i);
  if (compact) {
    const num = Number(compact[1]);
    const unit = (compact[2] || "").toUpperCase();
    const mult = unit === "B" ? 1e9 : unit === "M" ? 1e6 : 1e3;
    return Number.isFinite(num) ? Math.round(num * mult) : 0;
  }
  const digits = clean.replace(/[^0-9]/g, "");
  return digits ? Number(digits) : 0;
}

export function parseDurationSeconds(raw: string | undefined): number | null {
  if (!raw) return null;
  const parts = raw
    .trim()
    .split(":")
    .map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n))) return null;
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  if (parts.length === 3) return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0);
  return null;
}

export function parseRelativeAgeHours(raw: string | undefined): number | null {
  if (!raw) return null;
  const match = raw.toLowerCase().match(/(\d+)\s*(minute|hour|day|week|month|year)s?/);
  if (!match) return null;
  const n = Number(match[1]);
  const unit = match[2];
  if (!Number.isFinite(n)) return null;
  if (unit === "minute") return Math.max(0.1, n / 60);
  if (unit === "hour") return n;
  if (unit === "day") return n * 24;
  if (unit === "week") return n * 24 * 7;
  if (unit === "month") return n * 24 * 30;
  return n * 24 * 365;
}

/**
 * Pure quality-over-quantity news scoring:
 * - Authority tier weighting (Tier 1 > Tier 2 > long-tail > PR wire)
 * - Headline syndicate/reprint deduplication (highest-authority original kept at 1.0x, reprints discounted to 0.25x)
 * - Per-publisher diminishing returns (1 / sqrt(k)) so one prolific outlet cannot spam
 * - Contextual relevance + spam filtering
 * - Exponential 48h recency decay + independent voice breadth bonus
 */
export function scoreNewsQuality(
  items: ParsedNewsItem[],
  topic: string,
  nowMs = Date.now(),
): {
  score: number;
  news24h: number;
  news7d: number;
  uniquePublishers: number;
  tier1Publishers: number;
  duplicatesFiltered: number;
  rawCount: number;
  effectiveQualitySum: number;
  dailyQuality: Record<string, number>;
} {
  if (items.length === 0) {
    return {
      score: 10,
      news24h: 0,
      news7d: 0,
      uniquePublishers: 0,
      tier1Publishers: 0,
      duplicatesFiltered: 0,
      rawCount: 0,
      effectiveQualitySum: 0,
      dailyQuality: {},
    };
  }

  const dayMs = 24 * 60 * 60 * 1000;
  // Sort highest-authority and newest first so original reporting beats syndicated reprints
  const sorted = [...items].sort((a, b) => {
    const authDiff = getPublisherAuthority(b.sourceDomain) - getPublisherAuthority(a.sourceDomain);
    if (Math.abs(authDiff) > 0.01) return authDiff;
    return b.publishedAtMs - a.publishedAtMs;
  });

  const seenHeadlineTokens: Set<string>[] = [];
  const publisherCounts = new Map<string, number>();
  const uniquePublisherSet = new Set<string>();
  const tier1PublisherSet = new Set<string>();
  const dailyQuality: Record<string, number> = {};

  let news24h = 0;
  let news7d = 0;
  let duplicatesFiltered = 0;
  let weeklyQualitySum = 0;
  let freshQualitySum = 0;

  for (const item of sorted) {
    const ageMs = Math.max(0, nowMs - item.publishedAtMs);
    const isoDay = new Date(item.publishedAtMs).toISOString().slice(0, 10);
    const cleanTitle = stripPublisherSuffix(item.title);
    const relevance = computeContextualRelevance(cleanTitle, topic);
    const spam = computeSpamMultiplier(cleanTitle);
    const authority = getPublisherAuthority(item.sourceDomain);

    const headlineTokens = new Set(extractTokens(cleanTitle, 3));
    const isDuplicate = isNearDuplicateHeadline(headlineTokens, seenHeadlineTokens);
    let dupMultiplier = 1.0;
    if (isDuplicate) {
      dupMultiplier = 0.25;
      duplicatesFiltered += 1;
    } else if (headlineTokens.size >= 3) {
      seenHeadlineTokens.push(headlineTokens);
    }

    const domainKey =
      normalizeDomain(item.sourceDomain) || item.sourceName.trim().toLowerCase() || "unknown";
    const occurrence = (publisherCounts.get(domainKey) || 0) + 1;
    publisherCounts.set(domainKey, occurrence);
    const domainDecay = occurrence <= 4 ? 1 / Math.sqrt(occurrence) : 0.25;

    const qualityWeight = relevance * spam * authority * dupMultiplier * domainDecay;

    if (ageMs <= 30 * dayMs) {
      dailyQuality[isoDay] = (dailyQuality[isoDay] || 0) + qualityWeight;
    }

    if (ageMs <= dayMs) news24h += 1;
    if (ageMs <= 7 * dayMs) {
      news7d += 1;
      weeklyQualitySum += qualityWeight;
      const ageHours = ageMs / (60 * 60 * 1000);
      const recency = Math.exp(-ageHours / 48);
      freshQualitySum += qualityWeight * recency;

      if (relevance >= 0.45 && dupMultiplier === 1.0 && authority >= 0.7 && spam >= 0.6) {
        uniquePublisherSet.add(domainKey);
        if (authority >= 1.5) {
          tier1PublisherSet.add(domainKey);
        }
      }
    }
  }

  const recencyMomentum = Math.min(
    40,
    (Math.log10(freshQualitySum * 1.9 + 1) / Math.log10(120)) * 40,
  );
  const sustainedQuality = Math.min(
    32,
    (Math.log10(weeklyQualitySum * 1.3 + 1) / Math.log10(170)) * 32,
  );
  const voiceBreadthBonus = Math.min(
    22,
    (Math.log10(uniquePublisherSet.size + 1) / Math.log10(38)) * 16 +
      Math.min(6, tier1PublisherSet.size * 1.35),
  );

  return {
    score: clampScore(recencyMomentum + sustainedQuality + voiceBreadthBonus),
    news24h,
    news7d,
    uniquePublishers: uniquePublisherSet.size,
    tier1Publishers: tier1PublisherSet.size,
    duplicatesFiltered,
    rawCount: news7d || items.length,
    effectiveQualitySum: weeklyQualitySum,
    dailyQuality,
  };
}

/**
 * Pure quality-over-quantity video scoring:
 * - Verified creator authority weighting
 * - Content depth weighting (substantive >=4m videos > short clips > <60s shorts)
 * - Per-channel diminishing returns (1 / sqrt(k)) to stop single-channel spam
 * - Contextual relevance + clickbait/spam filtering + recency decay
 */
export function scoreYoutubeQuality(
  videos: ParsedVideoItem[],
  topic: string,
): {
  score: number;
  weeklyViews: number;
  videosFound: number;
  uniqueChannels: number;
  verifiedChannels: number;
  rawCount: number;
  effectiveQualityUnits: number;
} {
  if (videos.length === 0) {
    return {
      score: 12,
      weeklyViews: 0,
      videosFound: 0,
      uniqueChannels: 0,
      verifiedChannels: 0,
      rawCount: 0,
      effectiveQualityUnits: 0,
    };
  }

  const sorted = [...videos].slice(0, 18).sort((a, b) => {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    return b.views - a.views;
  });

  const channelCounts = new Map<string, number>();
  const uniqueChannelSet = new Set<string>();
  const verifiedChannelSet = new Set<string>();

  let rawWeeklyViews = 0;
  let weightedViews = 0;
  let qualityUnits = 0;

  for (const video of sorted) {
    rawWeeklyViews += video.views;
    const relevance = computeContextualRelevance(video.title, topic);
    const spam = computeSpamMultiplier(video.title);
    const creatorAuth = video.verified ? 1.35 : 0.82;
    const depthWeight =
      video.durationSeconds === null
        ? 1.0
        : video.durationSeconds < 60
          ? 0.55
          : video.durationSeconds < 240
            ? 1.0
            : video.durationSeconds <= 3600
              ? 1.25
              : 1.15;
    const recencyWeight =
      video.ageHours === null
        ? 0.85
        : video.ageHours <= 24
          ? 1.25
          : video.ageHours <= 72
            ? 1.05
            : 0.78;

    const channelKey = video.channel.trim().toLowerCase() || "unknown";
    const occurrence = (channelCounts.get(channelKey) || 0) + 1;
    channelCounts.set(channelKey, occurrence);
    const channelDecay = 1 / Math.sqrt(occurrence);

    const multiplier = relevance * spam * creatorAuth * depthWeight * recencyWeight * channelDecay;
    weightedViews += video.views * multiplier;
    qualityUnits += Math.log10(Math.max(10, video.views + 10)) * multiplier;

    if (relevance >= 0.45 && spam >= 0.6) {
      uniqueChannelSet.add(channelKey);
      if (video.verified) {
        verifiedChannelSet.add(channelKey);
      }
    }
  }

  const reachComponent =
    weightedViews > 0 ? Math.max(0, Math.min(48, (Math.log10(weightedViews + 1) - 2.2) * 9.6)) : 4;
  const depthEngagementComponent = Math.min(
    32,
    (Math.log10(qualityUnits + 1) / Math.log10(75)) * 32,
  );
  const creatorDiversityComponent = Math.min(
    20,
    Math.min(13, uniqueChannelSet.size * 1.15) + Math.min(7, verifiedChannelSet.size * 1.4),
  );

  return {
    score: clampScore(reachComponent + depthEngagementComponent + creatorDiversityComponent),
    weeklyViews: rawWeeklyViews,
    videosFound: sorted.length,
    uniqueChannels: uniqueChannelSet.size,
    verifiedChannels: verifiedChannelSet.size,
    rawCount: sorted.length,
    effectiveQualityUnits: qualityUnits,
  };
}

/**
 * Optional high-signal analytical discussion scorer.
 * Returns score = null when no substantive discussion wave exists so non-tech topics
 * (sports, culture, entertainment) are never penalized.
 */
export function scoreDiscussionQuality(
  items: ParsedDiscussionItem[],
  topic: string,
): {
  score: number | null;
  relevantStories: number;
  uniqueAuthors: number;
} {
  const authorCounts = new Map<string, number>();
  const uniqueAuthors = new Set<string>();
  let relevantStories = 0;
  let weightedEngagement = 0;

  for (const item of items) {
    const relevance = computeContextualRelevance(item.title, topic);
    if (relevance < 0.48) continue;
    const spam = computeSpamMultiplier(item.title);
    const authorKey = item.author.trim().toLowerCase() || "unknown";
    const occurrence = (authorCounts.get(authorKey) || 0) + 1;
    authorCounts.set(authorKey, occurrence);
    const authorDecay = 1 / Math.sqrt(occurrence);

    relevantStories += 1;
    uniqueAuthors.add(authorKey);
    weightedEngagement += (item.points + item.comments * 1.2) * relevance * spam * authorDecay;
  }

  // Non-penalizing gate: only activate when a genuine analytical discussion wave is present
  if (relevantStories < 2 && weightedEngagement < 60) {
    return { score: null, relevantStories, uniqueAuthors: uniqueAuthors.size };
  }

  const engagementPart = Math.min(60, Math.log10(weightedEngagement + 1) * 18);
  const authorPart = Math.min(25, uniqueAuthors.size * 2.5);
  const volumePart = Math.min(15, relevantStories * 1.5);

  return {
    score: clampScore(engagementPart + authorPart + volumePart),
    relevantStories,
    uniqueAuthors: uniqueAuthors.size,
  };
}

async function fetchGoogleDailyTrends(): Promise<Array<{ title: string; traffic: number }>> {
  if (Date.now() - trendsCache.timestamp < CACHE_TTL_MS && trendsCache.items.length > 0) {
    return trendsCache.items;
  }
  try {
    const res = await fetch("https://trends.google.com/trending/rss?geo=US", {
      headers: { "User-Agent": "WiggleRoom/2.0" },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return trendsCache.items;
    const xml = await res.text();
    const items: Array<{ title: string; traffic: number }> = [];
    const blocks = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
    for (const block of blocks) {
      const titleMatch = block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
      const trafficMatch = block.match(/<ht:approx_traffic>([^<]+)<\/ht:approx_traffic>/i);
      const title = titleMatch?.[1]?.trim().toLowerCase();
      if (title) {
        items.push({ title, traffic: parseApproxTraffic(trafficMatch?.[1] || "") });
      }
    }
    trendsCache = { timestamp: Date.now(), items };
    return items;
  } catch {
    return trendsCache.items;
  }
}

async function fetchNewsSignal(
  topic: string,
  searchQuery?: string,
): Promise<{
  score: number | null;
  news24h: number;
  news7d: number;
  uniquePublishers: number;
  tier1Publishers: number;
  duplicatesFiltered: number;
  rawCount: number;
  effectiveQualitySum: number;
  dailyQuality: Record<string, number>;
  drivers: HiveDriver[];
}> {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(searchQuery || topic)}&hl=en-US&gl=US&ceid=US:en`;
    const res = await fetch(url, {
      headers: { "User-Agent": "WiggleRoom/2.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return {
        score: null,
        news24h: 0,
        news7d: 0,
        uniquePublishers: 0,
        tier1Publishers: 0,
        duplicatesFiltered: 0,
        rawCount: 0,
        effectiveQualitySum: 0,
        dailyQuality: {},
        drivers: [],
      };
    }
    const xml = await res.text();
    const itemBlocks = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
    const parsedItems: ParsedNewsItem[] = [];

    for (const block of itemBlocks) {
      const titleMatch = block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
      const linkMatch = block.match(/<link>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i);
      const pubDateMatch = block.match(/<pubDate>([^<]+)<\/pubDate>/i);
      const sourceMatch = block.match(/<source(?:\s+url="([^"]+)")?[^>]*>([\s\S]*?)<\/source>/i);
      const ts = Date.parse(pubDateMatch?.[1] || "");
      if (Number.isNaN(ts)) continue;
      parsedItems.push({
        title: titleMatch?.[1] || "",
        sourceDomain: sourceMatch?.[1] || "",
        sourceName: decodeHtmlEntities(sourceMatch?.[2] || ""),
        publishedAtMs: ts,
        url: (linkMatch?.[1] || "").trim() || undefined,
      });
    }

    const scored = scoreNewsQuality(parsedItems, topic);
    const nowMs = Date.now();
    const sevenDaysMs = 7 * 24 * 3600 * 1000;
    const drivers: HiveDriver[] = parsedItems
      .filter((item) => {
        if (!item.url || !item.title) return false;
        if (nowMs - item.publishedAtMs > sevenDaysMs || item.publishedAtMs > nowMs + 3600 * 1000) {
          return false;
        }
        return isRelevantDriverHeadline(item.title, topic);
      })
      .sort((a, b) => {
        const scoreA =
          computeContextualRelevance(stripPublisherSuffix(a.title), topic) *
          getPublisherAuthority(a.sourceDomain);
        const scoreB =
          computeContextualRelevance(stripPublisherSuffix(b.title), topic) *
          getPublisherAuthority(b.sourceDomain);
        if (Math.abs(scoreB - scoreA) > 0.15) return scoreB - scoreA;
        return b.publishedAtMs - a.publishedAtMs;
      })
      .slice(0, 4)
      .map((item) => {
        const source = item.sourceName || item.sourceDomain || "News";
        let cleanTitle = decodeHtmlEntities(item.title).trim();
        if (source && cleanTitle.endsWith(` - ${source}`)) {
          cleanTitle = cleanTitle.slice(0, -` - ${source}`.length).trim();
        }
        return {
          title: cleanTitle,
          source,
          url: item.url!,
          publishedAt: new Date(item.publishedAtMs).toISOString(),
          pillar: "news" as const,
        };
      });

    return { ...scored, drivers };
  } catch {
    return {
      score: null,
      news24h: 0,
      news7d: 0,
      uniquePublishers: 0,
      tier1Publishers: 0,
      duplicatesFiltered: 0,
      rawCount: 0,
      effectiveQualitySum: 0,
      dailyQuality: {},
      drivers: [] as HiveDriver[],
    };
  }
}

async function fetchYoutubeSignal(
  topic: string,
  searchQuery?: string,
): Promise<{
  score: number | null;
  weeklyViews: number;
  videosFound: number;
  uniqueChannels: number;
  verifiedChannels: number;
  rawCount: number;
  effectiveQualityUnits: number;
  drivers: HiveDriver[];
}> {
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery || topic)}&sp=EgIIAw%253D%253D`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return {
        score: null,
        weeklyViews: 0,
        videosFound: 0,
        uniqueChannels: 0,
        verifiedChannels: 0,
        rawCount: 0,
        effectiveQualityUnits: 0,
        drivers: [],
      };
    }
    const html = await res.text();
    const match = html.match(/var ytInitialData = (\{.+?\});<\/script>/);
    if (!match?.[1]) {
      return {
        score: null,
        weeklyViews: 0,
        videosFound: 0,
        uniqueChannels: 0,
        verifiedChannels: 0,
        rawCount: 0,
        effectiveQualityUnits: 0,
        drivers: [],
      };
    }

    type YtVideoRenderer = {
      videoId?: string;
      title?: { simpleText?: string; runs?: Array<{ text?: string }> };
      ownerText?: { runs?: Array<{ text?: string }> };
      longBylineText?: { runs?: Array<{ text?: string }> };
      ownerBadges?: Array<{ metadataBadgeRenderer?: { style?: string } }>;
      viewCountText?: { simpleText?: string; runs?: Array<{ text?: string }> };
      lengthText?: { simpleText?: string };
      publishedTimeText?: { simpleText?: string };
    };

    const data = JSON.parse(match[1]) as {
      contents?: {
        twoColumnSearchResultsRenderer?: {
          primaryContents?: {
            sectionListRenderer?: {
              contents?: Array<{
                itemSectionRenderer?: {
                  contents?: Array<{
                    videoRenderer?: YtVideoRenderer;
                  }>;
                };
              }>;
            };
          };
        };
      };
    };

    const sections =
      data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer
        ?.contents || [];
    const parsedVideos: ParsedVideoItem[] = [];

    for (const section of sections) {
      const contents = section?.itemSectionRenderer?.contents || [];
      for (const item of contents) {
        const v = item.videoRenderer;
        if (!v) continue;
        const title = v.title?.runs?.map((r) => r.text || "").join("") || v.title?.simpleText || "";
        const channel = v.ownerText?.runs?.[0]?.text || v.longBylineText?.runs?.[0]?.text || "";
        const verified = Array.isArray(v.ownerBadges)
          ? v.ownerBadges.some((b) => /VERIFIED/i.test(b?.metadataBadgeRenderer?.style || ""))
          : false;
        const viewText =
          v.viewCountText?.simpleText ||
          v.viewCountText?.runs?.map((r) => r.text || "").join("") ||
          "";
        parsedVideos.push({
          title,
          channel,
          verified,
          views: parseYoutubeViews(viewText),
          durationSeconds: parseDurationSeconds(v.lengthText?.simpleText),
          ageHours: parseRelativeAgeHours(v.publishedTimeText?.simpleText),
          url: v.videoId ? `https://www.youtube.com/watch?v=${v.videoId}` : undefined,
        });
        if (parsedVideos.length >= 18) break;
      }
      if (parsedVideos.length >= 18) break;
    }

    const scored = scoreYoutubeQuality(parsedVideos, topic);
    const nowMs = Date.now();
    const drivers: HiveDriver[] = parsedVideos
      .filter((v) => {
        if (!v.url || !v.title) return false;
        if (v.ageHours === null || v.ageHours < 0 || v.ageHours > 7 * 24) return false;
        return (
          computeContextualRelevance(v.title, topic) >= 0.45 &&
          computeSpamMultiplier(v.title) >= 0.65
        );
      })
      .sort((a, b) => b.views - a.views)
      .slice(0, 3)
      .map((v) => ({
        title: decodeHtmlEntities(v.title).trim(),
        source: v.channel || "YouTube",
        url: v.url!,
        publishedAt: new Date(nowMs - (v.ageHours || 0) * 3600 * 1000).toISOString(),
        pillar: "youtube" as const,
      }));

    return { ...scored, drivers };
  } catch {
    return {
      score: null,
      weeklyViews: 0,
      videosFound: 0,
      uniqueChannels: 0,
      verifiedChannels: 0,
      rawCount: 0,
      effectiveQualityUnits: 0,
      drivers: [] as HiveDriver[],
    };
  }
}

async function fetchWikipediaSignal(article: string): Promise<{
  score: number | null;
  dailyViews: number | null;
  velocity7dPct: number | null;
  dailySeries: Array<{ date: string; views: number }>;
}> {
  try {
    const now = new Date();
    const end = new Date(now.getTime() - 24 * 3600 * 1000);
    const start = new Date(now.getTime() - 31 * 24 * 3600 * 1000);
    const fmt = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "") + "00";
    // /all-access/user excludes automated spiders and bots
    const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${encodeURIComponent(article)}/daily/${fmt(start)}/${fmt(end)}`;
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "WiggleRoom/2.0" },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return { score: null, dailyViews: null, velocity7dPct: null, dailySeries: [] };
    const data = (await res.json()) as { items?: Array<{ timestamp?: string; views?: number }> };
    const items = data.items || [];
    if (items.length < 5) {
      return { score: null, dailyViews: null, velocity7dPct: null, dailySeries: [] };
    }
    const dailySeries = items.map((item) => {
      const ts = item.timestamp || "";
      const date =
        ts.length >= 8
          ? `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`
          : new Date().toISOString().slice(0, 10);
      return { date, views: Number(item.views) || 0 };
    });
    const views = dailySeries.map((d) => d.views);
    const avg30d = Math.max(1, views.reduce((a, b) => a + b, 0) / views.length);
    const recent3 = views.slice(-3);
    const recentAvg = recent3.reduce((a, b) => a + b, 0) / recent3.length;
    const dailyViews = views[views.length - 1] ?? Math.round(recentAvg);
    const velocity7dPct = Math.round(((recentAvg - avg30d) / avg30d) * 1000) / 10;
    const volumeBase = Math.log10(Math.max(10, dailyViews)) * 17;
    const spikeBonus = Math.max(-12, Math.min(18, velocity7dPct * 0.35));
    return {
      score: clampScore(volumeBase + spikeBonus),
      dailyViews,
      velocity7dPct,
      dailySeries,
    };
  } catch {
    return { score: null, dailyViews: null, velocity7dPct: null, dailySeries: [] };
  }
}

async function fetchDiscussionSignal(
  topic: string,
  searchQuery?: string,
): Promise<{
  score: number | null;
  relevantStories: number;
  uniqueAuthors: number;
  drivers: HiveDriver[];
}> {
  try {
    const sevenDaysAgoSec = Math.floor((Date.now() - 7 * 24 * 3600 * 1000) / 1000);
    const url = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(searchQuery || topic)}&tags=story&numericFilters=created_at_i>${sevenDaysAgoSec}&hitsPerPage=25`;
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "WiggleRoom/2.0" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { score: null, relevantStories: 0, uniqueAuthors: 0, drivers: [] };
    const data = (await res.json()) as {
      hits?: Array<{
        objectID?: string;
        url?: string;
        title?: string;
        author?: string;
        points?: number;
        num_comments?: number;
        created_at_i?: number;
      }>;
    };
    const items: ParsedDiscussionItem[] = (data.hits || []).map((hit) => ({
      title: hit.title || "",
      author: hit.author || "",
      points: Number(hit.points) || 0,
      comments: Number(hit.num_comments) || 0,
      url:
        hit.url ||
        (hit.objectID ? `https://news.ycombinator.com/item?id=${hit.objectID}` : undefined),
      publishedAtMs: typeof hit.created_at_i === "number" ? hit.created_at_i * 1000 : undefined,
    }));
    const scored = scoreDiscussionQuality(items, topic);
    const nowMs = Date.now();
    const sevenDaysMs = 7 * 24 * 3600 * 1000;
    const drivers: HiveDriver[] = items
      .filter((item) => {
        if (!item.url || !item.title || !item.publishedAtMs) return false;
        if (nowMs - item.publishedAtMs > sevenDaysMs) return false;
        return (
          computeContextualRelevance(item.title, topic) >= 0.45 &&
          computeSpamMultiplier(item.title) >= 0.65
        );
      })
      .sort((a, b) => b.points + b.comments * 2 - (a.points + a.comments * 2))
      .slice(0, 3)
      .map((item) => ({
        title: decodeHtmlEntities(item.title).trim(),
        source: "Hacker News",
        url: item.url!,
        publishedAt: new Date(item.publishedAtMs!).toISOString(),
        pillar: "discussion" as const,
      }));
    return { ...scored, drivers };
  } catch {
    return { score: null, relevantStories: 0, uniqueAuthors: 0, drivers: [] };
  }
}

async function fetchSearchSignal(
  topic: string,
  trends: Array<{ title: string; traffic: number }>,
): Promise<{ score: number | null; trendingMatch: boolean }> {
  const lower = topic.toLowerCase();
  const words = lower.split(/\s+/).filter((w) => w.length >= 3);
  const matchedTrend = trends.find(
    (t) => t.title.includes(lower) || (words.length > 0 && words.every((w) => t.title.includes(w))),
  );
  if (matchedTrend) {
    const trafficBonus =
      matchedTrend.traffic > 0 ? Math.min(18, Math.log10(matchedTrend.traffic) * 3.4) : 10;
    return { score: clampScore(80 + trafficBonus), trendingMatch: true };
  }
  try {
    const res = await fetch(
      `https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(topic)}`,
      { signal: AbortSignal.timeout(3500) },
    );
    const json = res.ok ? ((await res.json()) as [string, string[]]) : null;
    const rawSuggestions = Array.isArray(json?.[1]) ? json[1] : [];
    const uniqueSuggestions = Array.from(
      new Set(rawSuggestions.map((s) => String(s).trim().toLowerCase()).filter(Boolean)),
    );
    if (uniqueSuggestions.length === 0) {
      return { score: null, trendingMatch: false };
    }
    const liveIntentCount = uniqueSuggestions.filter((s) =>
      LIVE_INTENT_QUERY_PATTERN.test(s),
    ).length;
    const breadthScore = Math.min(32, uniqueSuggestions.length * 3.2);
    const liveIntentScore = Math.min(28, liveIntentCount * 5.6);
    return {
      score: clampScore(8 + breadthScore + liveIntentScore),
      trendingMatch: false,
    };
  } catch {
    return { score: null, trendingMatch: false };
  }
}

export function computeCompositeHive(pillars: HivePillars): number {
  const weights: Array<[keyof HivePillars, number]> = [
    ["news", 0.34],
    ["youtube", 0.28],
    ["wikipedia", 0.24],
    ["search", 0.14],
    ["discussion", 0.12],
  ];
  let weightedSum = 0;
  let totalWeight = 0;
  for (const [key, weight] of weights) {
    const val = pillars[key];
    if (typeof val === "number" && Number.isFinite(val)) {
      weightedSum += val * weight;
      totalWeight += weight;
    }
  }
  if (totalWeight === 0) return 50;
  return clampScore(weightedSum / totalWeight);
}

export function buildHiveHistory(
  currentHive: number,
  dailySeries: Array<{ date: string; views: number }>,
  dailyCoverageWeight: Record<string, number>,
): HiveHistoryPoint[] {
  const dates: string[] = [];
  if (dailySeries.length > 0) {
    for (const item of dailySeries) dates.push(item.date);
  } else {
    const now = Date.now();
    for (let i = 13; i >= 0; i--) {
      dates.push(new Date(now - i * 86400000).toISOString().slice(0, 10));
    }
  }
  const today = new Date().toISOString().slice(0, 10);
  if (!dates.includes(today) && (dailyCoverageWeight[today] || 0) > 0) {
    dates.push(today);
  }
  const viewsByDate = new Map(dailySeries.map((d) => [d.date, d.views]));
  const sortedViews = dailySeries.map((d) => d.views).sort((a, b) => a - b);
  const medianViews =
    sortedViews.length > 0 ? Math.max(1, sortedViews[Math.floor(sortedViews.length / 2)] ?? 1) : 1;

  // When a full daily readership baseline exists, avoid artificial RSS cutoff cliffs
  // by only applying a bounded relative coverage impulse inside the observed RSS window.
  const rssEntries = Object.entries(dailyCoverageWeight).filter(([, w]) => w > 0);
  const rssDates = rssEntries.map(([d]) => d).sort();
  const earliestRssDate = rssDates[0] || "";
  const rssMean =
    rssEntries.length > 0 ? rssEntries.reduce((sum, [, w]) => sum + w, 0) / rssEntries.length : 0;

  const lastOrganicViews =
    dailySeries.length > 0 ? dailySeries[dailySeries.length - 1]!.views : null;

  const rawPoints = dates.map((date) => {
    const wikiViews = viewsByDate.has(date) ? viewsByDate.get(date)! : null;
    const coverageWeight = dailyCoverageWeight[date] || 0;
    let delta = 0;
    if (dailySeries.length > 0) {
      const effectiveViews = wikiViews ?? lastOrganicViews ?? medianViews;
      const logRatio = Math.log2((effectiveViews + 15) / (medianViews + 15));
      // Smooth tanh compression prevents quiet baseline days from clamping into a flat horizontal line
      delta += Math.tanh(logRatio / 2.2) * 26;
      if (rssEntries.length >= 2 && earliestRssDate && date >= earliestRssDate && rssMean > 0) {
        const covRatio = Math.log2((coverageWeight + 0.5) / (rssMean + 0.5));
        delta += Math.tanh(covRatio / 1.8) * 5.5;
      }
    } else if (coverageWeight > 0) {
      delta += Math.min(18, Math.log10(coverageWeight + 1) * 14);
    }
    return {
      date,
      wikiViews,
      newsCount: Math.round(coverageWeight * 10) / 10,
      raw: currentHive + delta,
    };
  });

  // Anchor final point to the live composite Hive index with soft-knee boundary compression
  // so high-momentum peaks preserve their relative shape instead of flat-clipping at 100.
  const softBound = (val: number): number => {
    if (!Number.isFinite(val)) return 0;
    if (val > 88) return clampScore(88 + 11 * Math.tanh((val - 88) / 14));
    if (val < 12) return clampScore(12 - 11 * Math.tanh((12 - val) / 14));
    return clampScore(val);
  };
  const lastRaw = rawPoints[rawPoints.length - 1]?.raw ?? currentHive;
  const offset = currentHive - lastRaw;
  return rawPoints.map((p, idx) => ({
    date: p.date,
    hive: idx === rawPoints.length - 1 ? currentHive : softBound(p.raw + offset),
    wikiViews: p.wikiViews,
    newsCount: p.newsCount,
  }));
}

export function computeHiveDelta7d(history: Array<{ hive: number }>): number {
  if (history.length < 2) return 0;
  const latest = history[history.length - 1]?.hive ?? 0;
  const baselineIdx = Math.max(0, history.length - 8);
  const baseline = history[baselineIdx]?.hive ?? latest;
  return Math.round(latest - baseline);
}

/**
 * Computes relative Hive Share (%) and rank across a tracked universe of topics,
 * using a convex power-law attention weighting so dominant narratives command
 * meaningfully larger share than quiet topics (summing to ~100%).
 */
export function computeHiveShares(
  entries: Record<string, { hive: number; delta7d?: number; topic?: string; name?: string }>,
): Record<string, { sharePct: number; rank: number }> {
  const keys = Object.keys(entries);
  if (keys.length === 0) return {};

  const weights = new Map<string, number>();
  let totalWeight = 0;
  for (const id of keys) {
    const hive = Math.max(1, entries[id]?.hive ?? 0);
    const weight = Math.pow(hive / 10, 2.4);
    weights.set(id, weight);
    totalWeight += weight;
  }

  const ranked = [...keys].sort((a, b) => {
    const entryA = entries[a];
    const entryB = entries[b];
    const hiveDiff = (entryB?.hive ?? 0) - (entryA?.hive ?? 0);
    if (hiveDiff !== 0) return hiveDiff;
    const deltaDiff = (entryB?.delta7d ?? 0) - (entryA?.delta7d ?? 0);
    if (deltaDiff !== 0) return deltaDiff;
    const labelA = entryA?.topic || entryA?.name || a;
    const labelB = entryB?.topic || entryB?.name || b;
    const labelCmp = labelA.localeCompare(labelB);
    return labelCmp !== 0 ? labelCmp : a.localeCompare(b);
  });

  const shares: Record<string, { sharePct: number; rank: number }> = {};
  ranked.forEach((id, idx) => {
    const w = weights.get(id) ?? 0;
    const sharePct = totalWeight > 0 ? Math.round((w / totalWeight) * 10000) / 100 : 0;
    shares[id] = { sharePct, rank: idx + 1 };
  });
  return shares;
}

const DRIVER_WINDOW_MS = 7 * 24 * 3600 * 1000;

export function selectTopHiveDrivers(
  candidates: HiveDriver[],
  nowMs = Date.now(),
  maxCount = 5,
): HiveDriver[] {
  const valid = candidates.filter((driver) => {
    if (!driver?.title?.trim() || !driver?.url?.trim() || !driver?.source?.trim()) return false;
    const ts = Date.parse(driver.publishedAt);
    if (Number.isNaN(ts)) return false;
    if (nowMs - ts > DRIVER_WINDOW_MS || ts > nowMs + 3600 * 1000) return false;
    return true;
  });

  const byPillar: Record<HiveDriverPillar, HiveDriver[]> = {
    news: valid.filter((d) => d.pillar === "news"),
    youtube: valid.filter((d) => d.pillar === "youtube"),
    discussion: valid.filter((d) => d.pillar === "discussion"),
  };

  const selected: HiveDriver[] = [];
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();

  const tryPush = (driver: HiveDriver | undefined): boolean => {
    if (!driver) return false;
    const urlKey = driver.url.trim().toLowerCase();
    const titleKey = normalizeForTokens(driver.title);
    if (seenUrls.has(urlKey) || (titleKey && seenTitles.has(titleKey))) return false;
    seenUrls.add(urlKey);
    if (titleKey) seenTitles.add(titleKey);
    selected.push(driver);
    return true;
  };

  const order: HiveDriverPillar[] = ["news", "youtube", "discussion"];
  let idx = 0;
  while (selected.length < maxCount) {
    let addedInPass = false;
    for (const pillar of order) {
      if (selected.length >= maxCount) break;
      const candidate = byPillar[pillar][idx];
      if (candidate && tryPush(candidate)) {
        addedInPass = true;
      }
    }
    if (!addedInPass) {
      const hasMore = order.some((p) => idx + 1 < byPillar[p].length);
      if (!hasMore) break;
    }
    idx += 1;
  }

  return selected;
}

export function toPublicHiveResult(result: HiveScoreResult): PublicHiveScoreResult {
  const nowMs = Date.now();
  return {
    topic: result.topic,
    ...(result.arena != null ? { arena: result.arena } : {}),
    hive: result.hive,
    tier: result.tier,
    delta7d: result.delta7d,
    sharePct: result.sharePct,
    ...(result.shareArenaPct != null ? { shareArenaPct: result.shareArenaPct } : {}),
    ...(result.shareArenaDelta7d != null ? { shareArenaDelta7d: result.shareArenaDelta7d } : {}),
    ...(result.shareArenaHistory?.length ? { shareArenaHistory: result.shareArenaHistory } : {}),
    rank: result.rank,
    ...(result.rankArena != null ? { rankArena: result.rankArena } : {}),
    ...(result.arenaCount != null ? { arenaCount: result.arenaCount } : {}),
    ...(result.totalCount != null ? { totalCount: result.totalCount } : {}),
    quality: {
      signalToNoise: result.quality.signalToNoise,
      voiceBreadth: result.quality.voiceBreadth,
    },
    pillars: result.pillars,
    drivers: selectTopHiveDrivers(result.drivers || [], nowMs, 5),
    history: result.history.map((point) => ({ date: point.date, hive: point.hive })),
    historySource: result.historySource || "modelled",
    ...(result.snapshotAt !== undefined ? { snapshotAt: result.snapshotAt } : {}),
    updatedAt: result.updatedAt,
  };
}

export async function computeTopicHive(
  topic: string,
  wikiArticle?: string,
  aliases?: string[],
): Promise<HiveScoreResult> {
  const key = `${topic.trim().toLowerCase()}::${(wikiArticle || "").toLowerCase()}::${(aliases || []).join("|").toLowerCase()}`;
  const cached = topicCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  const providerQuery = buildDisambiguatedQuery(topic, aliases, wikiArticle);

  const [trends, news, youtube, wikipedia, discussion] = await Promise.all([
    fetchGoogleDailyTrends(),
    fetchNewsSignal(topic, providerQuery),
    fetchYoutubeSignal(topic, providerQuery),
    fetchWikipediaSignal(wikiArticle || topic.replace(/\s+/g, "_")),
    fetchDiscussionSignal(topic, providerQuery),
  ]);

  const search = await fetchSearchSignal(topic, trends);

  const pillars: HivePillars = {
    news: news.score,
    youtube: youtube.score,
    wikipedia: wikipedia.score,
    search: search.score,
    discussion: discussion.score,
  };

  const hive = computeCompositeHive(pillars);
  const history = buildHiveHistory(hive, wikipedia.dailySeries, news.dailyQuality);
  const delta7d = computeHiveDelta7d(history);

  // Quality diagnostics (signal-to-noise & independent voice breadth)
  const rawNewsRatio =
    news.rawCount > 0 ? Math.min(1.2, news.effectiveQualitySum / news.rawCount) : 0.7;
  const signalToNoise = clampScore(rawNewsRatio * 83);
  const totalIndependentVoices =
    news.uniquePublishers + youtube.uniqueChannels + discussion.uniqueAuthors;
  const voiceBreadth = clampScore((Math.log10(totalIndependentVoices + 1) / Math.log10(110)) * 100);

  const result: HiveScoreResult = {
    topic,
    hive,
    tier: tierForScore(hive),
    delta7d,
    sharePct: null,
    rank: null,
    quality: {
      signalToNoise,
      voiceBreadth,
      duplicatesFiltered: news.duplicatesFiltered,
    },
    pillars,
    drivers: selectTopHiveDrivers([
      ...(news.drivers || []),
      ...(youtube.drivers || []),
      ...(discussion.drivers || []),
    ]),
    details: {
      news24h: news.news24h,
      news7d: news.news7d,
      uniquePublishers: news.uniquePublishers,
      tier1Publishers: news.tier1Publishers,
      youtubeWeeklyViews: youtube.weeklyViews,
      youtubeVideosFound: youtube.videosFound,
      uniqueChannels: youtube.uniqueChannels,
      verifiedChannels: youtube.verifiedChannels,
      wikiDailyViews: wikipedia.dailyViews,
      wikiVelocity7dPct: wikipedia.velocity7dPct,
      discussionStories: discussion.relevantStories,
      trendingMatch: search.trendingMatch,
    },
    history,
    updatedAt: new Date().toISOString(),
  };

  topicCache.set(key, { timestamp: Date.now(), data: result });
  return result;
}

type RegistryEntityEntry = {
  id: string;
  topic: string;
  wiki?: string;
  arena?: string;
  aliases?: string[];
};

let registryUniverseCache: {
  timestamp: number;
  results: Record<string, HiveScoreResult>;
} | null = null;

async function loadActiveRegistryEntities(): Promise<RegistryEntityEntry[]> {
  const dbUrl = typeof process !== "undefined" ? process.env?.["DATABASE_URL"] : undefined;
  if (dbUrl) {
    try {
      const { default: postgres } = await import("postgres");
      const sql = postgres(dbUrl, { ssl: "require", max: 1, idle_timeout: 5 });
      try {
        const rows = await sql<
          Array<{
            id: string;
            name: string;
            arena: string;
            wikipedia_article: string | null;
            aliases: string[] | null;
          }>
        >`
          SELECT id, name, arena, wikipedia_article, aliases
          FROM public.entities
          WHERE is_active = true
          ORDER BY created_at DESC
        `;
        if (rows.length > 0) {
          return rows.map((r) => ({
            id: r.id,
            topic: r.name,
            arena: r.arena,
            ...(r.wikipedia_article ? { wiki: r.wikipedia_article } : {}),
            ...(Array.isArray(r.aliases) && r.aliases.length > 0 ? { aliases: r.aliases } : {}),
          }));
        }
      } finally {
        await sql.end({ timeout: 2 });
      }
    } catch {
      // Fall through to Supabase REST fallback
    }
  }

  const sbUrl =
    typeof process !== "undefined"
      ? process.env?.["VITE_SUPABASE_URL"] || process.env?.["SUPABASE_URL"]
      : undefined;
  const sbKey =
    typeof process !== "undefined"
      ? process.env?.["VITE_SUPABASE_PUBLISHABLE_KEY"] || process.env?.["SUPABASE_ANON_KEY"]
      : undefined;
  if (sbUrl && sbKey) {
    try {
      const res = await fetch(
        `${sbUrl.replace(/\/$/, "")}/rest/v1/entities?is_active=eq.true&select=id,name,arena,wikipedia_article`,
        {
          headers: {
            apikey: sbKey,
            Authorization: `Bearer ${sbKey}`,
            Accept: "application/json",
          },
        },
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          id: string;
          name: string;
          arena: string;
          wikipedia_article: string | null;
        }>;
        if (Array.isArray(rows) && rows.length > 0) {
          return rows.map((r) => ({
            id: r.id,
            topic: r.name,
            arena: r.arena,
            ...(r.wikipedia_article ? { wiki: r.wikipedia_article } : {}),
          }));
        }
      }
    } catch {
      // Fall back to caller-supplied entries if registry unavailable
    }
  }

  return [];
}

export function applyFixedUniverseShares(
  scored: Record<string, HiveScoreResult>,
  arenaById: Map<string, string>,
): Record<string, HiveScoreResult> {
  const allIds = Object.keys(scored);
  const totalCount = allIds.length;
  const overallShares = computeHiveShares(scored);

  // Group by arena and compute per-arena shares summing to 100% (±0.1 rounding)
  const byArena = new Map<string, Record<string, HiveScoreResult>>();
  for (const id of allIds) {
    const arena = arenaById.get(id) || scored[id]?.arena || "general";
    if (!byArena.has(arena)) byArena.set(arena, {});
    byArena.get(arena)![id] = scored[id]!;
  }

  const arenaSharesById = new Map<
    string,
    {
      arena: string;
      shareArenaPct: number;
      shareArenaDelta7d: number | null;
      shareArenaHistory?: number[];
      rankArena: number;
      arenaCount: number;
    }
  >();
  for (const [arena, group] of byArena.entries()) {
    const groupShares = computeHiveShares(group);
    const groupIds = Object.keys(group);
    const arenaCount = groupIds.length;

    // 7-day baseline shares within the same fixed arena group
    const baselineGroup: Record<string, { hive: number }> = {};
    let hasBaseline = false;
    for (const id of groupIds) {
      const hist = group[id]?.history || [];
      if (hist.length >= 2) hasBaseline = true;
      const baselineIdx = Math.max(0, hist.length - 8);
      const baselineHive = hist[baselineIdx]?.hive ?? group[id]?.hive ?? 0;
      baselineGroup[id] = { hive: baselineHive };
    }
    const baselineShares = hasBaseline ? computeHiveShares(baselineGroup) : null;

    // Snapshot-backed share history when entities in the arena have recorded snapshot points
    const anySnapshotHistory = groupIds.some((id) => group[id]?.historySource === "snapshots");
    const shareHistoryById = new Map<string, number[]>();
    if (anySnapshotHistory) {
      const dateSet = new Set<string>();
      for (const id of groupIds) {
        for (const pt of group[id]?.history || []) {
          if (pt.date) dateSet.add(pt.date);
        }
      }
      const dates = Array.from(dateSet).sort();
      if (dates.length >= 2) {
        const hiveByIdDate = new Map<string, Map<string, number>>();
        for (const id of groupIds) {
          hiveByIdDate.set(id, new Map((group[id]?.history || []).map((p) => [p.date, p.hive])));
          shareHistoryById.set(id, []);
        }
        for (const date of dates) {
          const dayGroup: Record<string, { hive: number }> = {};
          for (const id of groupIds) {
            dayGroup[id] = { hive: hiveByIdDate.get(id)?.get(date) ?? group[id]?.hive ?? 0 };
          }
          const dayShares = computeHiveShares(dayGroup);
          for (const id of groupIds) {
            shareHistoryById.get(id)!.push(dayShares[id]?.sharePct ?? 0);
          }
        }
      }
    }

    for (const [id, info] of Object.entries(groupShares)) {
      const basePct = baselineShares?.[id]?.sharePct;
      const shareArenaDelta7d =
        typeof basePct === "number" ? Math.round((info.sharePct - basePct) * 10) / 10 : null;
      const hist = shareHistoryById.get(id);
      arenaSharesById.set(id, {
        arena,
        shareArenaPct: info.sharePct,
        shareArenaDelta7d,
        ...(hist && hist.length >= 2 ? { shareArenaHistory: hist } : {}),
        rankArena: info.rank,
        arenaCount,
      });
    }
  }

  const enriched: Record<string, HiveScoreResult> = {};
  for (const id of allIds) {
    const current = scored[id]!;
    const overall = overallShares[id];
    const arenaInfo = arenaSharesById.get(id);
    enriched[id] = {
      ...current,
      arena: arenaInfo?.arena ?? current.arena ?? null,
      sharePct: overall?.sharePct ?? null,
      rank: overall?.rank ?? null,
      shareArenaPct: arenaInfo?.shareArenaPct ?? null,
      shareArenaDelta7d: arenaInfo?.shareArenaDelta7d ?? null,
      ...(arenaInfo?.shareArenaHistory ? { shareArenaHistory: arenaInfo.shareArenaHistory } : {}),
      rankArena: arenaInfo?.rankArena ?? null,
      arenaCount: arenaInfo?.arenaCount ?? null,
      totalCount,
    };
  }
  return enriched;
}

async function loadStoredHiveSnapshots(): Promise<{
  latestSnapshotAt: string | null;
  byTopic: Map<string, Array<{ date: string; hive: number }>>;
}> {
  const byTopic = new Map<string, Array<{ date: string; hive: number }>>();
  let latestSnapshotAt: string | null = null;

  const ingestRows = (
    rows: Array<{
      topic_id: string;
      snapshot_date: string;
      hive: number;
      snapshot_at?: string;
      updated_at?: string;
    }>,
  ) => {
    const perTopicDay = new Map<string, Map<string, number>>();
    for (const row of rows) {
      const ts = row.snapshot_at || row.updated_at || null;
      if (ts && (!latestSnapshotAt || ts > latestSnapshotAt)) {
        latestSnapshotAt = ts;
      }
      const dateStr = String(row.snapshot_date || "").slice(0, 10);
      if (!dateStr || typeof row.hive !== "number") continue;
      if (!perTopicDay.has(row.topic_id)) perTopicDay.set(row.topic_id, new Map());
      // Keep latest snapshot per day (rows ordered ASC or overwrite with latest)
      perTopicDay.get(row.topic_id)!.set(dateStr, clampScore(row.hive));
    }
    for (const [topicId, dayMap] of perTopicDay.entries()) {
      const series = Array.from(dayMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, hive]) => ({ date, hive }));
      byTopic.set(topicId, series);
    }
  };

  const dbUrl = typeof process !== "undefined" ? process.env?.["DATABASE_URL"] : undefined;
  if (dbUrl) {
    try {
      const { default: postgres } = await import("postgres");
      const sql = postgres(dbUrl, { ssl: "require", max: 1, idle_timeout: 5 });
      try {
        const rows = await sql<
          Array<{ topic_id: string; snapshot_date: string; hive: number; snapshot_at: string }>
        >`
          SELECT topic_id, snapshot_date::text AS snapshot_date, hive, snapshot_at::text AS snapshot_at
          FROM public.hive_snapshots
          WHERE snapshot_at >= now() - interval '90 days'
          ORDER BY snapshot_at ASC
        `;
        ingestRows(rows);
        return { latestSnapshotAt, byTopic };
      } finally {
        await sql.end({ timeout: 2 });
      }
    } catch {
      // Fall through to Supabase REST
    }
  }

  const sbUrl =
    typeof process !== "undefined"
      ? process.env?.["VITE_SUPABASE_URL"] || process.env?.["SUPABASE_URL"]
      : undefined;
  const sbKey =
    typeof process !== "undefined"
      ? process.env?.["VITE_SUPABASE_PUBLISHABLE_KEY"] || process.env?.["SUPABASE_ANON_KEY"]
      : undefined;
  if (sbUrl && sbKey) {
    try {
      const res = await fetch(
        `${sbUrl.replace(/\/$/, "")}/rest/v1/hive_snapshots?select=topic_id,snapshot_date,hive,snapshot_at&order=snapshot_at.asc&limit=2000`,
        {
          headers: {
            apikey: sbKey,
            Authorization: `Bearer ${sbKey}`,
            Accept: "application/json",
          },
        },
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          topic_id: string;
          snapshot_date: string;
          hive: number;
          snapshot_at: string;
        }>;
        if (Array.isArray(rows)) ingestRows(rows);
      }
    } catch {
      // Non-fatal fallback
    }
  }

  return { latestSnapshotAt, byTopic };
}

export async function getRegistryHiveUniverse(
  forceRefresh = false,
): Promise<Record<string, HiveScoreResult>> {
  if (
    !forceRefresh &&
    registryUniverseCache &&
    Date.now() - registryUniverseCache.timestamp < CACHE_TTL_MS
  ) {
    return registryUniverseCache.results;
  }

  const [registry, storedSnapshots] = await Promise.all([
    loadActiveRegistryEntities(),
    loadStoredHiveSnapshots(),
  ]);
  if (registry.length === 0) return {};

  const scored: Record<string, HiveScoreResult> = {};
  const arenaById = new Map<string, string>();
  for (let i = 0; i < registry.length; i += 4) {
    const batch = registry.slice(i, i + 4);
    const settled = await Promise.all(
      batch.map(async (item) => {
        if (item.arena) arenaById.set(item.id, item.arena);
        const computed = await computeTopicHive(item.topic, item.wiki, item.aliases);
        const realSeries = storedSnapshots.byTopic.get(item.id) || [];
        const hasEnoughSnapshots = realSeries.length >= 7;
        let finalHistory = computed.history;
        if (hasEnoughSnapshots) {
          finalHistory = realSeries.map((pt) => ({
            date: pt.date,
            hive: pt.hive,
            wikiViews: null,
            newsCount: 0,
          }));
        } else if (realSeries.length > 0) {
          const snapMap = new Map(realSeries.map((p) => [p.date, p.hive]));
          finalHistory = computed.history.map((pt) =>
            snapMap.has(pt.date) ? { ...pt, hive: snapMap.get(pt.date)! } : pt,
          );
        }
        return [
          item.id,
          {
            ...computed,
            history: finalHistory,
            historySource: hasEnoughSnapshots ? ("snapshots" as const) : ("modelled" as const),
            snapshotAt: storedSnapshots.latestSnapshotAt,
          },
        ] as const;
      }),
    );
    for (const [id, value] of settled) {
      scored[id] = value;
    }
  }

  const enriched = applyFixedUniverseShares(scored, arenaById);
  registryUniverseCache = { timestamp: Date.now(), results: enriched };
  return enriched;
}

export async function getHiveBatch(
  entries: Array<{ id: string; topic: string; wiki?: string; arena?: string }>,
): Promise<Record<string, HiveScoreResult>> {
  const universe = await getRegistryHiveUniverse();
  if (Object.keys(universe).length > 0) {
    if (entries.length === 0) return universe;
    const subset: Record<string, HiveScoreResult> = {};
    for (const item of entries) {
      if (universe[item.id]) {
        subset[item.id] = universe[item.id]!;
      } else {
        subset[item.id] = await computeTopicHive(item.topic, item.wiki);
      }
    }
    return subset;
  }

  // Fallback when running without DB registry (e.g. isolated unit tests)
  const results: Record<string, HiveScoreResult> = {};
  const arenaById = new Map<string, string>();
  for (let i = 0; i < entries.length; i += 4) {
    const batch = entries.slice(i, i + 4);
    const settled = await Promise.all(
      batch.map(async (item) => {
        if (item.arena) arenaById.set(item.id, item.arena);
        return [item.id, await computeTopicHive(item.topic, item.wiki)] as const;
      }),
    );
    for (const [id, value] of settled) {
      results[id] = value;
    }
  }

  return applyFixedUniverseShares(results, arenaById);
}

export async function persistHiveSnapshots(
  results: Record<string, HiveScoreResult | PublicHiveScoreResult>,
): Promise<{ inserted: number; snapshotAt: string }> {
  const dbUrl = typeof process !== "undefined" ? process.env?.["DATABASE_URL"] : undefined;
  const entries = Object.entries(results);
  if (!dbUrl) {
    throw new Error("[hive-snapshot-cron] DATABASE_URL is not configured.");
  }
  if (entries.length === 0) {
    throw new Error("[hive-snapshot-cron] No entities available to snapshot.");
  }

  const { default: postgres } = await import("postgres");
  const sql = postgres(dbUrl, { ssl: "require", max: 1, idle_timeout: 5 });
  const nowIso = new Date().toISOString();
  const snapshotDate = nowIso.slice(0, 10);
  try {
    for (const [topicId, item] of entries) {
      const pillars = "pillars" in item && item.pillars ? item.pillars : {};
      await sql`
        INSERT INTO public.hive_snapshots (
          topic_id,
          snapshot_date,
          snapshot_at,
          hive,
          tier,
          delta_7d,
          share_pct,
          share_arena,
          share_overall,
          rank,
          rank_arena,
          rank_overall,
          pillars,
          history,
          updated_at
        )
        VALUES (
          ${topicId},
          ${snapshotDate},
          ${nowIso},
          ${item.hive},
          ${item.tier},
          ${item.delta7d},
          ${item.sharePct},
          ${item.shareArenaPct ?? null},
          ${item.sharePct},
          ${item.rank},
          ${item.rankArena ?? null},
          ${item.rank},
          ${sql.json(pillars)},
          ${sql.json(item.history)},
          ${nowIso}
        )
      `;
    }
    return { inserted: entries.length, snapshotAt: nowIso };
  } catch (err) {
    console.error("[hive-snapshot-cron] Failed to persist hive_snapshots:", err);
    throw err;
  } finally {
    await sql.end({ timeout: 2 });
  }
}
