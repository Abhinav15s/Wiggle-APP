import { describe, it, expect } from "vitest";
import {
  buildDisambiguatedQuery,
  computeContextualRelevance,
  isRelevantDriverHeadline,
  computeSpamMultiplier,
  getPublisherAuthority,
  scoreNewsQuality,
  scoreYoutubeQuality,
  scoreDiscussionQuality,
  computeCompositeHive,
  buildHiveHistory,
  computeHiveDelta7d,
  computeHiveShares,
  applyFixedUniverseShares,
  selectTopHiveDrivers,
  toPublicHiveResult,
  type ParsedNewsItem,
  type ParsedVideoItem,
  type HiveDriver,
  type HiveScoreResult,
} from "../../server/hive.server";

const NOW = Date.parse("2026-12-08T12:00:00Z");
const HOUR = 3600 * 1000;

describe("Hive v2 quality-over-quantity scoring methodology", () => {
  it("weights credible domain-agnostic Tier-1 publishers far higher than PR wires and unknown blogs", () => {
    expect(getPublisherAuthority("https://www.reuters.com/tech")).toBe(1.55);
    expect(getPublisherAuthority("https://www.variety.com/film")).toBe(1.55);
    expect(getPublisherAuthority("https://www.espn.com/nba")).toBe(1.55);
    expect(getPublisherAuthority("https://www.nature.com/articles")).toBe(1.55);
    expect(getPublisherAuthority("https://www.prnewswire.com/news")).toBe(0.45);
    expect(getPublisherAuthority("https://random-content-farm.biz")).toBe(0.75);

    const tier1Items: ParsedNewsItem[] = [
      {
        title: "OpenAI announces new reasoning architecture for enterprise labs - Reuters",
        sourceDomain: "https://www.reuters.com",
        sourceName: "Reuters",
        publishedAtMs: NOW - 3 * HOUR,
      },
      {
        title: "OpenAI expands global compute partnership across Europe - Bloomberg",
        sourceDomain: "https://www.bloomberg.com",
        sourceName: "Bloomberg",
        publishedAtMs: NOW - 6 * HOUR,
      },
      {
        title: "Inside OpenAI product roadmap and safety evaluations - The Verge",
        sourceDomain: "https://www.theverge.com",
        sourceName: "The Verge",
        publishedAtMs: NOW - 10 * HOUR,
      },
      {
        title: "OpenAI enterprise revenue accelerates amid developer adoption - FT",
        sourceDomain: "https://www.ft.com",
        sourceName: "Financial Times",
        publishedAtMs: NOW - 14 * HOUR,
      },
    ];

    const prWireItems: ParsedNewsItem[] = [
      {
        title: "OpenAI announces new reasoning architecture for enterprise labs - PR Newswire",
        sourceDomain: "https://www.prnewswire.com",
        sourceName: "PR Newswire",
        publishedAtMs: NOW - 3 * HOUR,
      },
      {
        title: "OpenAI expands global compute partnership across Europe - GlobeNewswire",
        sourceDomain: "https://www.globenewswire.com",
        sourceName: "GlobeNewswire",
        publishedAtMs: NOW - 6 * HOUR,
      },
      {
        title: "Inside OpenAI product roadmap and safety evaluations - Accesswire",
        sourceDomain: "https://www.accesswire.com",
        sourceName: "Accesswire",
        publishedAtMs: NOW - 10 * HOUR,
      },
      {
        title: "OpenAI enterprise revenue accelerates amid developer adoption - Business Wire",
        sourceDomain: "https://www.businesswire.com",
        sourceName: "Business Wire",
        publishedAtMs: NOW - 14 * HOUR,
      },
    ];

    const credible = scoreNewsQuality(tier1Items, "OpenAI", NOW);
    const prBlast = scoreNewsQuality(prWireItems, "OpenAI", NOW);

    expect(credible.tier1Publishers).toBe(4);
    expect(prBlast.tier1Publishers).toBe(0);
    expect(credible.score).toBeGreaterThan(prBlast.score + 20);
  });

  it("suppresses syndicated duplicate headlines compared to distinct independent reporting", () => {
    const domains = [
      "https://reuters.com",
      "https://yahoo.com",
      "https://msn.com",
      "https://blog1.example.com",
      "https://blog2.example.com",
      "https://blog3.example.com",
      "https://blog4.example.com",
      "https://blog5.example.com",
    ];

    const syndicated: ParsedNewsItem[] = domains.map((domain, idx) => ({
      title: `SpaceX Starship completes orbital propellant transfer milestone in Texas test - Outlet ${idx}`,
      sourceDomain: domain,
      sourceName: `Outlet ${idx}`,
      publishedAtMs: NOW - (idx + 1) * HOUR,
    }));

    const distinctAngles = [
      "SpaceX Starship completes orbital propellant transfer milestone in Texas test",
      "FAA reviews SpaceX Starship launch cadence for Florida pad expansion",
      "NASA outlines lunar lander schedule following latest SpaceX Starship flight",
      "SpaceX Starship heat shield redesign survives peak plasma reentry temperatures",
      "Satellite operators sign new commercial payload agreements on SpaceX Starship",
      "Telemetry data reveals SpaceX Starship Raptor engine efficiency gains",
      "Aerospace analysts weigh SpaceX Starship cost per kilogram against rivals",
      "Environmental assessment clears next SpaceX Starship booster catch window",
    ];

    const independent: ParsedNewsItem[] = domains.map((domain, idx) => ({
      title: `${distinctAngles[idx]} - Outlet ${idx}`,
      sourceDomain: domain,
      sourceName: `Outlet ${idx}`,
      publishedAtMs: NOW - (idx + 1) * HOUR,
    }));

    const dupResult = scoreNewsQuality(syndicated, "SpaceX Starship", NOW);
    const uniqueResult = scoreNewsQuality(independent, "SpaceX Starship", NOW);

    expect(dupResult.duplicatesFiltered).toBe(7);
    expect(uniqueResult.duplicatesFiltered).toBe(0);
    expect(uniqueResult.uniquePublishers).toBeGreaterThan(dupResult.uniquePublishers);
    expect(uniqueResult.score).toBeGreaterThan(dupResult.score + 15);
  });

  it("applies diminishing returns to a single prolific outlet vs diverse independent voices", () => {
    const distinctHeadlines = [
      "Druski announces new comedy arena tour dates across North America",
      "Druski debuts unscripted streaming special with guest comedians",
      "How Druski built Coulda Been Records into a viral entertainment brand",
      "Druski joins major sports broadcast halftime segment this weekend",
      "Critics review Druski latest character sketches and improv format",
      "Druski signs multi-year production partnership with Hollywood studio",
    ];

    const singleOutlet: ParsedNewsItem[] = distinctHeadlines.map((title, idx) => ({
      title: `${title} - SpamDaily`,
      sourceDomain: "https://spamdaily.example.com",
      sourceName: "SpamDaily",
      publishedAtMs: NOW - (idx + 2) * HOUR,
    }));

    const diverseOutlets: ParsedNewsItem[] = distinctHeadlines.map((title, idx) => ({
      title: `${title} - Pub${idx}`,
      sourceDomain: `https://outlet${idx}.example.com`,
      sourceName: `Pub${idx}`,
      publishedAtMs: NOW - (idx + 2) * HOUR,
    }));

    const single = scoreNewsQuality(singleOutlet, "Druski", NOW);
    const diverse = scoreNewsQuality(diverseOutlets, "Druski", NOW);

    expect(single.uniquePublishers).toBe(1);
    expect(diverse.uniquePublishers).toBe(6);
    expect(diverse.score).toBeGreaterThan(single.score + 12);
  });

  it("filters off-topic noise and penalizes clickbait/spam titles", () => {
    expect(
      computeContextualRelevance("SpaceX Starship booster catch analysis", "SpaceX Starship"),
    ).toBe(1.0);
    expect(
      computeContextualRelevance("Best pasta recipes for autumn dinners", "SpaceX Starship"),
    ).toBe(0.1);

    expect(computeSpamMultiplier("Federal Reserve holds interest rates steady")).toBe(1.0);
    expect(
      computeSpamMultiplier("FREE GIVEAWAY 100X GUARANTEED PROFIT CLICK LINK IN BIO!!!"),
    ).toBeLessThanOrEqual(0.35);
  });

  it("rewards verified creators, substantive long-form videos, and channel diversity over short-form spam", () => {
    const qualityVideos: ParsedVideoItem[] = Array.from({ length: 6 }, (_, idx) => ({
      title: `Deep dive breakdown of Bitcoin institutional flows part ${idx + 1}`,
      channel: `Verified Analyst ${idx + 1}`,
      verified: true,
      views: 80000,
      durationSeconds: 780, // 13 min substantive analysis
      ageHours: 12,
    }));

    const shortSpamVideos: ParsedVideoItem[] = Array.from({ length: 6 }, (_, idx) => ({
      title: `BITCOIN 100X GUARANTEED PROFIT MUST WATCH BEFORE DELETED!!! #${idx + 1}`,
      channel: "ClipFarm99",
      verified: false,
      views: 80000, // Exact same raw view count!
      durationSeconds: 32, // <60s short
      ageHours: 12,
    }));

    const qualityScore = scoreYoutubeQuality(qualityVideos, "Bitcoin");
    const spamScore = scoreYoutubeQuality(shortSpamVideos, "Bitcoin");

    expect(qualityScore.weeklyViews).toBe(spamScore.weeklyViews);
    expect(qualityScore.uniqueChannels).toBe(6);
    expect(spamScore.uniqueChannels).toBe(0); // Spam filtered from valid unique channels
    expect(qualityScore.score).toBeGreaterThan(spamScore.score + 30);
  });

  it("keeps analytical discussion non-penalizing for non-tech topics while boosting active tech waves", () => {
    const emptyDiscussion = scoreDiscussionQuality([], "Druski");
    expect(emptyDiscussion.score).toBeNull();

    // Non-tech topic with discussion = null scores identically on universal pillars
    const universalOnly = computeCompositeHive({
      news: 82,
      youtube: 88,
      wikipedia: 76,
      search: 70,
      discussion: null,
    });
    expect(universalOnly).toBe(81);

    // Active multi-author tech discussion activates cleanly
    const activeDiscussion = scoreDiscussionQuality(
      [
        {
          title: "OpenAI publishes new inference benchmark paper",
          author: "alice",
          points: 420,
          comments: 190,
        },
        {
          title: "OpenAI developer API pricing shifts analysis",
          author: "bob",
          points: 260,
          comments: 115,
        },
        {
          title: "Comparing OpenAI reasoning latency on production tasks",
          author: "carol",
          points: 185,
          comments: 84,
        },
      ],
      "OpenAI",
    );
    expect(activeDiscussion.score).not.toBeNull();
    expect(activeDiscussion.score!).toBeGreaterThan(65);
  });

  it("computes accurate 7-day momentum delta and power-law relative Hive Share (%)", () => {
    const history = [
      { hive: 52 },
      { hive: 54 },
      { hive: 55 },
      { hive: 58 },
      { hive: 61 },
      { hive: 64 },
      { hive: 68 },
      { hive: 71 },
    ];
    expect(computeHiveDelta7d(history)).toBe(19);

    const shares = computeHiveShares({
      a: { hive: 90 },
      b: { hive: 70 },
      c: { hive: 50 },
      d: { hive: 30 },
    });

    const a = shares["a"]!;
    const b = shares["b"]!;
    const c = shares["c"]!;
    const d = shares["d"]!;
    expect(a.rank).toBe(1);
    expect(b.rank).toBe(2);
    expect(c.rank).toBe(3);
    expect(d.rank).toBe(4);
    expect(a.sharePct).toBeGreaterThan(b.sharePct);
    expect(b.sharePct).toBeGreaterThan(c.sharePct);
    expect(c.sharePct).toBeGreaterThan(d.sharePct);

    const totalShare = Object.values(shares).reduce((sum, s) => sum + s.sharePct, 0);
    expect(totalShare).toBeGreaterThan(99.5);
    expect(totalShare).toBeLessThan(100.5);
  });

  it("does not invent artificial hockey-stick jumps on steady historical series when today has RSS news", () => {
    const today = new Date().toISOString().slice(0, 10);
    const nowMs = Date.now();
    const steadySeries = Array.from({ length: 14 }, (_, idx) => {
      const d = new Date(nowMs - (14 - idx) * 86400000).toISOString().slice(0, 10);
      return { date: d, views: 10000 };
    });
    const yesterday = steadySeries[steadySeries.length - 1]!.date;
    const hist = buildHiveHistory(80, steadySeries, {
      [yesterday]: 20,
      [today]: 24,
    });
    const delta7d = computeHiveDelta7d(hist);
    expect(Math.abs(delta7d)).toBeLessThanOrEqual(4);
    expect(hist[hist.length - 1]!.hive).toBe(80);
  });

  it("sanitizes public Hive API payloads so underlying data sources are never exposed", () => {
    const detailed: HiveScoreResult = {
      topic: "OpenAI",
      hive: 88,
      tier: "Surging",
      delta7d: 9,
      sharePct: 14.2,
      rank: 1,
      quality: { signalToNoise: 78, voiceBreadth: 84, duplicatesFiltered: 5 },
      pillars: { news: 90, youtube: 86, wikipedia: 89, search: 84, discussion: 91 },
      details: {
        news24h: 22,
        news7d: 85,
        uniquePublishers: 40,
        tier1Publishers: 9,
        youtubeWeeklyViews: 4500000,
        youtubeVideosFound: 15,
        uniqueChannels: 12,
        verifiedChannels: 7,
        wikiDailyViews: 95000,
        wikiVelocity7dPct: 14.2,
        discussionStories: 12,
        trendingMatch: true,
      },
      history: [{ date: "2026-12-08", hive: 88, wikiViews: 95000, newsCount: 18 }],
      updatedAt: "2026-12-08T12:00:00Z",
    };

    const publicPayload = toPublicHiveResult(detailed);
    const serialized = JSON.stringify(publicPayload).toLowerCase();

    expect(publicPayload.hive).toBe(88);
    expect(publicPayload.delta7d).toBe(9);
    expect(publicPayload.sharePct).toBe(14.2);
    expect(publicPayload.rank).toBe(1);
    expect(publicPayload.history).toEqual([{ date: "2026-12-08", hive: 88 }]);
    expect(publicPayload.pillars).toEqual({
      news: 90,
      youtube: 86,
      wikipedia: 89,
      search: 84,
      discussion: 91,
    });
    expect(publicPayload.drivers).toEqual([]);
    expect(serialized).not.toContain("wikidailyviews");
    expect(serialized).not.toContain("youtubeweeklyviews");
    expect(serialized).not.toContain("trendingmatch");
    expect(serialized).not.toContain("duplicatesfiltered");
  });

  it("selectTopHiveDrivers exposes up to 5 attributed drivers within 7 days and drops stale items", () => {
    const now = Date.now();
    const candidates: HiveDriver[] = [
      {
        title: "Anthropic ships Claude update",
        source: "Reuters",
        url: "https://www.reuters.com/anthropic-1",
        publishedAt: new Date(now - 6 * HOUR).toISOString(),
        pillar: "news",
      },
      {
        title: "Old coverage from 10 days ago",
        source: "Reuters",
        url: "https://www.reuters.com/old",
        publishedAt: new Date(now - 10 * 24 * HOUR).toISOString(),
        pillar: "news",
      },
      {
        title: "Claude deep dive walkthrough",
        source: "AI Explained",
        url: "https://www.youtube.com/watch?v=abc123",
        publishedAt: new Date(now - 2 * 24 * HOUR).toISOString(),
        pillar: "youtube",
      },
      {
        title: "Anthropic engineering discussion",
        source: "Hacker News",
        url: "https://news.ycombinator.com/item?id=999",
        publishedAt: new Date(now - 12 * HOUR).toISOString(),
        pillar: "discussion",
      },
    ];

    const selected = selectTopHiveDrivers(candidates, now, 5);
    expect(selected).toHaveLength(3);
    expect(selected.map((d) => d.pillar)).toEqual(["news", "youtube", "discussion"]);
    expect(selected.some((d) => d.url.includes("/old"))).toBe(false);
  });

  it("computes arena and overall shares summing to 100% (±0.1) in computeHiveShares", () => {
    const arenaGroup = {
      a: { hive: 88 },
      b: { hive: 81 },
      c: { hive: 75 },
      d: { hive: 69 },
      e: { hive: 64 },
      f: { hive: 58 },
      g: { hive: 52 },
      h: { hive: 47 },
    };
    const shares = computeHiveShares(arenaGroup);
    const sum = Object.values(shares).reduce((acc, item) => acc + item.sharePct, 0);
    expect(Math.abs(sum - 100)).toBeLessThanOrEqual(0.2);
    expect(shares["a"]?.rank).toBe(1);
    expect(shares["h"]?.rank).toBe(8);
  });

  it("breaks rank ties deterministically by Hive score, then 7d delta, then topic name", () => {
    const shares = computeHiveShares({
      b: { hive: 85, delta7d: 4, topic: "Beta" },
      a: { hive: 85, delta7d: 12, topic: "Alpha" },
      c: { hive: 85, delta7d: 4, topic: "Gamma" },
    });

    expect(shares["a"]?.rank).toBe(1);
    expect(shares["b"]?.rank).toBe(2);
    expect(shares["c"]?.rank).toBe(3);
  });

  it("builds disambiguated provider queries and matches entity aliases", () => {
    const q = buildDisambiguatedQuery("Cursor", ["Cursor AI", "Anysphere"], "Cursor_(code_editor)");
    expect(q).toContain('"Cursor"');
    expect(q).toContain('"Cursor AI"');
    expect(q).toContain("-mouse");
    expect(q).toContain("-sql");

    expect(
      computeContextualRelevance("Anysphere raises funding for AI editor", "Cursor", ["Anysphere"]),
    ).toBeGreaterThanOrEqual(0.9);
  });

  it("computes Attention Share per arena summing to 100% (±0.1) with 7d pp delta and snapshot history", () => {
    const makeItem = (
      topic: string,
      arena: string,
      hive: number,
      histScores: number[],
    ): HiveScoreResult => ({
      topic,
      arena,
      hive,
      tier: hive >= 80 ? "Surging" : "Hot",
      delta7d: histScores.length >= 8 ? hive - histScores[histScores.length - 8]! : 0,
      sharePct: null,
      rank: null,
      quality: { signalToNoise: 0.9, voiceBreadth: 0.8, duplicatesFiltered: 0 },
      pillars: { news: hive, youtube: hive, wikipedia: hive, search: hive, discussion: null },
      details: {
        news24h: 10,
        news7d: 40,
        uniquePublishers: 8,
        tier1Publishers: 4,
        youtubeWeeklyViews: 100000,
        youtubeVideosFound: 5,
        uniqueChannels: 5,
        verifiedChannels: 3,
        wikiDailyViews: 5000,
        wikiVelocity7dPct: 12,
        discussionStories: 4,
        trendingMatch: true,
      },
      history: histScores.map((h, i) => ({
        date: `2026-12-0${i + 1}`,
        hive: h,
        wikiViews: 5000,
        newsCount: 5,
      })),
      historySource: "snapshots",
      updatedAt: "2026-12-08T12:00:00Z",
    });

    // Tech arena: Alpha rises slightly (+4 Hive) while Beta surges (+30 Hive), so Alpha's Attention Share drops
    const scored: Record<string, HiveScoreResult> = {
      t1: makeItem("Alpha", "tech", 74, [70, 70, 70, 71, 72, 72, 73, 74]),
      t2: makeItem("Beta", "tech", 90, [60, 62, 65, 70, 75, 80, 85, 90]),
      t3: makeItem("Gamma", "tech", 55, [55, 55, 55, 55, 55, 55, 55, 55]),
      p1: makeItem("Senators", "politics", 82, [80, 80, 81, 81, 81, 82, 82, 82]),
      p2: makeItem("Parliament", "politics", 68, [70, 70, 69, 69, 69, 68, 68, 68]),
    };
    const arenaById = new Map([
      ["t1", "tech"],
      ["t2", "tech"],
      ["t3", "tech"],
      ["p1", "politics"],
      ["p2", "politics"],
    ]);

    const enriched = applyFixedUniverseShares(scored, arenaById);
    const techSum =
      (enriched["t1"]?.shareArenaPct ?? 0) +
      (enriched["t2"]?.shareArenaPct ?? 0) +
      (enriched["t3"]?.shareArenaPct ?? 0);
    const politicsSum = (enriched["p1"]?.shareArenaPct ?? 0) + (enriched["p2"]?.shareArenaPct ?? 0);

    expect(Math.abs(techSum - 100)).toBeLessThanOrEqual(0.1);
    expect(Math.abs(politicsSum - 100)).toBeLessThanOrEqual(0.1);

    // Alpha's Hive Score rose (+4), yet its Attention Share fell because Beta surged faster
    expect(enriched["t1"]?.delta7d).toBe(4);
    expect(enriched["t1"]?.shareArenaDelta7d).toBeLessThan(0);
    expect(enriched["t2"]?.shareArenaDelta7d).toBeGreaterThan(0);
    expect(enriched["t1"]?.shareArenaHistory?.length).toBe(8);
  });

  it("filters benchmark index-churn noise and prevents typical news from bunching above 85", () => {
    expect(
      isRelevantDriverHeadline(
        "The Mosaic Company(NYSE: MOS) dropped from S&P 500 - MarketScreener",
        "S&P 500",
      ),
    ).toBe(false);
    expect(
      isRelevantDriverHeadline(
        "S&P 500 rises as Federal Reserve signals rate pause - Reuters",
        "S&P 500",
      ),
    ).toBe(true);

    const titles = [
      "Nvidia unveils enterprise inference cluster architecture",
      "Nvidia quarterly datacenter demand holds steady",
      "Nvidia expands sovereign AI partnerships in Europe",
      "Nvidia updates CUDA compiler tooling for developers",
      "Nvidia suppliers ramp Blackwell packaging capacity",
      "Nvidia robotics simulation platform adds physics engine",
      "Nvidia automotive partners preview drive software",
      "Nvidia cloud partners report GPU availability",
      "Nvidia networking division ships Spectrum Ethernet switches",
      "Nvidia research team publishes sparse attention paper",
      "Nvidia workstation lineup targets CAD engineers",
      "Nvidia gaming division releases driver optimizations",
    ];
    const outlets = [
      "reuters.com",
      "bloomberg.com",
      "cnbc.com",
      "techcrunch.com",
      "wired.com",
      "ft.com",
    ];
    const typicalItems: ParsedNewsItem[] = titles.map((title, i) => ({
      title,
      sourceDomain: outlets[i % outlets.length]!,
      sourceName: outlets[i % outlets.length]!,
      publishedAtMs: NOW - (i + 1) * 6 * HOUR,
    }));
    const result = scoreNewsQuality(typicalItems, "Nvidia", NOW);
    expect(result.score).toBeGreaterThanOrEqual(45);
    expect(result.score).toBeLessThan(82);
  });
});
