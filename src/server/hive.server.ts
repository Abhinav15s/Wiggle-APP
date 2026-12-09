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

export type HiveScoreResult = {
  topic: string;
  hive: number;
  tier: "Surging" | "Hot" | "Active" | "Quiet";
  delta7d: number;
  sharePct: number | null;
  rank: number | null;
  quality: HiveQualityMetrics;
  pillars: HivePillars;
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
  updatedAt: string;
};

export type PublicHiveScoreResult = {
  topic: string;
  hive: number;
  tier: "Surging" | "Hot" | "Active" | "Quiet";
  delta7d: number;
  sharePct: number | null;
  rank: number | null;
  quality: {
    signalToNoise: number;
    voiceBreadth: number;
  };
  history: PublicHiveHistoryPoint[];
  updatedAt: string;
};

export type ParsedNewsItem = {
  title: string;
  sourceDomain: string;
  sourceName: string;
  publishedAtMs: number;
};

export type ParsedVideoItem = {
  title: string;
  channel: string;
  verified: boolean;
  views: number;
  durationSeconds: number | null;
  ageHours: number | null;
};

export type ParsedDiscussionItem = {
  title: string;
  author: string;
  points: number;
  comments: number;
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
export function computeContextualRelevance(text: string, topic: string): number {
  const normText = normalizeForTokens(text);
  const normTopic = normalizeForTokens(topic);
  if (!normText || !normTopic) return 0.2;
  if (normText.includes(normTopic)) return 1.0;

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
    44,
    (Math.log10(freshQualitySum * 2.5 + 1) / Math.log10(55)) * 44,
  );
  const sustainedQuality = Math.min(
    34,
    (Math.log10(weeklyQualitySum * 1.5 + 1) / Math.log10(80)) * 34,
  );
  const voiceBreadthBonus = Math.min(
    22,
    (Math.log10(uniquePublisherSet.size + 1) / Math.log10(32)) * 16 +
      Math.min(6, tier1PublisherSet.size * 1.5),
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

async function fetchNewsSignal(topic: string): Promise<{
  score: number | null;
  news24h: number;
  news7d: number;
  uniquePublishers: number;
  tier1Publishers: number;
  duplicatesFiltered: number;
  rawCount: number;
  effectiveQualitySum: number;
  dailyQuality: Record<string, number>;
}> {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(topic)}&hl=en-US&gl=US&ceid=US:en`;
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
      };
    }
    const xml = await res.text();
    const itemBlocks = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
    const parsedItems: ParsedNewsItem[] = [];

    for (const block of itemBlocks) {
      const titleMatch = block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
      const pubDateMatch = block.match(/<pubDate>([^<]+)<\/pubDate>/i);
      const sourceMatch = block.match(/<source(?:\s+url="([^"]+)")?[^>]*>([\s\S]*?)<\/source>/i);
      const ts = Date.parse(pubDateMatch?.[1] || "");
      if (Number.isNaN(ts)) continue;
      parsedItems.push({
        title: titleMatch?.[1] || "",
        sourceDomain: sourceMatch?.[1] || "",
        sourceName: decodeHtmlEntities(sourceMatch?.[2] || ""),
        publishedAtMs: ts,
      });
    }

    return scoreNewsQuality(parsedItems, topic);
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
    };
  }
}

async function fetchYoutubeSignal(topic: string): Promise<{
  score: number | null;
  weeklyViews: number;
  videosFound: number;
  uniqueChannels: number;
  verifiedChannels: number;
  rawCount: number;
  effectiveQualityUnits: number;
}> {
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(topic)}&sp=EgIIAw%253D%253D`;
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
      };
    }

    type YtVideoRenderer = {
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
        });
        if (parsedVideos.length >= 18) break;
      }
      if (parsedVideos.length >= 18) break;
    }

    return scoreYoutubeQuality(parsedVideos, topic);
  } catch {
    return {
      score: null,
      weeklyViews: 0,
      videosFound: 0,
      uniqueChannels: 0,
      verifiedChannels: 0,
      rawCount: 0,
      effectiveQualityUnits: 0,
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

async function fetchDiscussionSignal(topic: string): Promise<{
  score: number | null;
  relevantStories: number;
  uniqueAuthors: number;
}> {
  try {
    const sevenDaysAgoSec = Math.floor((Date.now() - 7 * 24 * 3600 * 1000) / 1000);
    const url = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(topic)}&tags=story&numericFilters=created_at_i>${sevenDaysAgoSec}&hitsPerPage=25`;
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "WiggleRoom/2.0" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { score: null, relevantStories: 0, uniqueAuthors: 0 };
    const data = (await res.json()) as {
      hits?: Array<{
        title?: string;
        author?: string;
        points?: number;
        num_comments?: number;
      }>;
    };
    const items: ParsedDiscussionItem[] = (data.hits || []).map((hit) => ({
      title: hit.title || "",
      author: hit.author || "",
      points: Number(hit.points) || 0,
      comments: Number(hit.num_comments) || 0,
    }));
    return scoreDiscussionQuality(items, topic);
  } catch {
    return { score: null, relevantStories: 0, uniqueAuthors: 0 };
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
    const breadthScore = Math.min(40, uniqueSuggestions.length * 4);
    const liveIntentScore = Math.min(36, liveIntentCount * 7.2);
    return {
      score: clampScore(10 + breadthScore + liveIntentScore),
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
  entries: Record<string, { hive: number }>,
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
    const diff = (entries[b]?.hive ?? 0) - (entries[a]?.hive ?? 0);
    return diff !== 0 ? diff : a.localeCompare(b);
  });

  const shares: Record<string, { sharePct: number; rank: number }> = {};
  ranked.forEach((id, idx) => {
    const w = weights.get(id) ?? 0;
    const sharePct = totalWeight > 0 ? Math.round((w / totalWeight) * 1000) / 10 : 0;
    shares[id] = { sharePct, rank: idx + 1 };
  });
  return shares;
}

export function toPublicHiveResult(result: HiveScoreResult): PublicHiveScoreResult {
  return {
    topic: result.topic,
    hive: result.hive,
    tier: result.tier,
    delta7d: result.delta7d,
    sharePct: result.sharePct,
    rank: result.rank,
    quality: {
      signalToNoise: result.quality.signalToNoise,
      voiceBreadth: result.quality.voiceBreadth,
    },
    history: result.history.map((point) => ({ date: point.date, hive: point.hive })),
    updatedAt: result.updatedAt,
  };
}

export async function computeTopicHive(
  topic: string,
  wikiArticle?: string,
): Promise<HiveScoreResult> {
  const key = `${topic.trim().toLowerCase()}::${(wikiArticle || "").toLowerCase()}`;
  const cached = topicCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  const [trends, news, youtube, wikipedia, discussion] = await Promise.all([
    fetchGoogleDailyTrends(),
    fetchNewsSignal(topic),
    fetchYoutubeSignal(topic),
    fetchWikipediaSignal(wikiArticle || topic.replace(/\s+/g, "_")),
    fetchDiscussionSignal(topic),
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

export async function getHiveBatch(
  entries: Array<{ id: string; topic: string; wiki?: string }>,
): Promise<Record<string, HiveScoreResult>> {
  const limited = entries.slice(0, 24);
  const results: Record<string, HiveScoreResult> = {};
  for (let i = 0; i < limited.length; i += 4) {
    const batch = limited.slice(i, i + 4);
    const settled = await Promise.all(
      batch.map(async (item) => [item.id, await computeTopicHive(item.topic, item.wiki)] as const),
    );
    for (const [id, value] of settled) {
      results[id] = value;
    }
  }

  const shares = computeHiveShares(results);
  for (const id of Object.keys(results)) {
    const current = results[id];
    const shareInfo = shares[id];
    if (current && shareInfo) {
      results[id] = {
        ...current,
        sharePct: shareInfo.sharePct,
        rank: shareInfo.rank,
      };
    }
  }
  return results;
}

export async function persistHiveSnapshots(
  results: Record<string, PublicHiveScoreResult>,
): Promise<void> {
  const dbUrl = typeof process !== "undefined" ? process.env?.["DATABASE_URL"] : undefined;
  const entries = Object.entries(results);
  if (!dbUrl || entries.length === 0) return;

  try {
    const { default: postgres } = await import("postgres");
    const sql = postgres(dbUrl, { ssl: "require", max: 1, idle_timeout: 5 });
    const snapshotDate = new Date().toISOString().slice(0, 10);
    try {
      for (const [topicId, item] of entries) {
        await sql`
          INSERT INTO public.hive_snapshots (
            topic_id, snapshot_date, hive, tier, delta_7d, share_pct, rank, history, updated_at
          )
          VALUES (
            ${topicId},
            ${snapshotDate},
            ${item.hive},
            ${item.tier},
            ${item.delta7d},
            ${item.sharePct},
            ${item.rank},
            ${sql.json(item.history)},
            now()
          )
          ON CONFLICT (topic_id, snapshot_date) DO UPDATE SET
            hive = EXCLUDED.hive,
            tier = EXCLUDED.tier,
            delta_7d = EXCLUDED.delta_7d,
            share_pct = EXCLUDED.share_pct,
            rank = EXCLUDED.rank,
            history = EXCLUDED.history,
            updated_at = now()
        `;
      }
    } finally {
      await sql.end({ timeout: 2 });
    }
  } catch {
    // Non-fatal: live scoring continues even if DB persistence is unavailable
  }
}
