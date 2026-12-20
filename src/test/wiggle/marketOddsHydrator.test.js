import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  resolveMarketQuery,
  hydrateSignalsWithMarketOdds,
  resolveEntityWikiArticle,
  classifyMarketMatch,
  mergeLiveSignalData,
  resolveHiveTopic,
} from "../../wiggle/utils/signals/liveTelemetryHydrator";
import { computeCompositeHive, buildHiveHistory } from "../../server/hive.server";
import marketOddsHandler from "../../server/legacy/market-odds.js";
function makeSignal(overrides) {
  return {
    id: "sig-test",
    title: "Test Signal",
    slug: "sig-test",
    description: "Test description",
    domain: "ai_tech",
    observableSource: "yahoo_finance",
    observableTicker: "NVDA",
    observableUnit: "USD",
    forecastHorizonDays: 14,
    currentValue: 130,
    status: "active",
    createdAt: "2026-11-01T00:00:00Z",
    closesAt: "2026-12-31T00:00:00Z",
    resolvesAt: "2026-12-31T00:00:00Z",
    forecasterCount: 10,
    evidenceCount: 4,
    ...overrides,
  };
}
describe("Wedge 1 Live Market Odds & Attention Hydrator", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    try {
      sessionStorage.clear();
    } catch {}
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
  it("maps curated signals to accurate market search keywords and Wikipedia articles", () => {
    const nvda = makeSignal({
      id: "sig-nvda-14d",
      title: "NVIDIA Data Center Shipments",
      entityName: "NVIDIA",
      wikipediaArticle: "Nvidia",
    });
    const btc = makeSignal({
      id: "sig-btc-7d",
      title: "Bitcoin Price Action",
      observableTicker: "bitcoin",
    });
    const boe = makeSignal({
      id: "sig-ftse-14d",
      title: "Bank of England Rate Path",
      entityName: "Bank of England",
    });
    expect(resolveMarketQuery(nvda)).toBe("nvidia");
    expect(resolveEntityWikiArticle(nvda)).toBe("Nvidia");
    expect(resolveMarketQuery(btc)).toBe("bitcoin");
    expect(resolveMarketQuery(boe)).toBe("bank of england");
    // Direct vs Related market classification prevents misleading apples-to-oranges gaps
    expect(
      classifyMarketMatch(
        makeSignal({ id: "sig-boe", title: "Bank of England Rate Decision March Meeting" }),
        "Will the Bank of England increase the Bank Rate by 25 bps at the March meeting?",
        "bank of england",
      ),
    ).toBe("direct");
    expect(classifyMarketMatch(btc, "Will Satoshi move any Bitcoin in 2026?", "bitcoin")).toBe(
      "related",
    );
  });
  it("hydrates signals with live read-only market odds and developer momentum from /api/market-odds", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: {
          nvidia: {
            source: "Polymarket",
            question: "Will NVIDIA file Q3 10-Q by Dec 4?",
            probability: 72,
            volume24h: 190500,
            url: "https://polymarket.com/event/nvidia-q3",
            updatedAt: "2026-12-07T00:50:00.000Z",
            momentum: { githubRepos: 45200, arxivPapers: 1210 },
          },
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const nvda = makeSignal({
      id: "sig-nvda-14d",
      title: "NVIDIA Revenue Guidance",
      entityName: "NVIDIA",
    });
    const map = await hydrateSignalsWithMarketOdds([nvda]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain(
      "/api/public/market-odds?queries=nvidia&momentum=1",
    );
    expect(map["sig-nvda-14d"]).toMatchObject({
      source: "Polymarket",
      probability: 72,
      volume24h: 190500,
      githubRepos: 45200,
      arxivPapers: 1210,
    });
  });
  it("rejects non-GET requests on api/market-odds with HTTP 405", async () => {
    let statusCode = 0;
    let body = null;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        body = data;
        return this;
      },
    };
    await marketOddsHandler({ method: "POST", query: {} }, res);
    expect(statusCode).toBe(405);
    expect(body?.error).toContain("Method not allowed");
  });

  it("merges live quotes, attention telemetry, and direct vs related market odds cleanly", () => {
    const btc = makeSignal({
      id: "sig-btc-7d",
      observableSource: "coingecko",
      observableTicker: "bitcoin",
      currentValue: 89000,
    });
    const fed = makeSignal({
      id: "sig-fed-rate",
      observableSource: "fred_api",
      observableTicker: "FEDFUNDS",
      rawCrowdProbability: 50,
    });

    const merged = mergeLiveSignalData([btc, fed], {
      quotes: {
        capturedAt: "2026-12-08T20:00:00Z",
        byTicker: {
          bitcoin: { ticker: "bitcoin", price: 47595, change24h: -0.18, source: "coingecko" },
        },
      },
      telemetry: {
        "sig-fed-rate": { signalId: "sig-fed-rate", attentionIndex: 74, velocity7dPct: 12.4 },
      },
      marketOdds: {
        "sig-btc-7d": { source: "Polymarket", matchType: "related", probability: 3 },
        "sig-fed-rate": { source: "Polymarket", matchType: "direct", probability: 98 },
      },
      hive: {
        "sig-fed-rate": {
          topic: "Federal Reserve rate",
          hive: 86,
          tier: "Surging",
          delta7d: 7,
          sharePct: 12.4,
          rank: 1,
          history: [
            { date: "2026-12-01", hive: 79 },
            { date: "2026-12-08", hive: 86 },
          ],
        },
      },
    });

    expect(merged[0].currentValue).toBe(47595);
    expect(merged[0].change24hPct).toBe(-0.18);
    expect(merged[0].liveQuoteSource).toBe("coingecko");
    expect(merged[0].marketConsensusProb).toBeUndefined();
    expect(merged[1].rawCrowdProbability).toBe(86);
    expect(merged[1].hiveScore).toBe(86);
    expect(merged[1].hiveTier).toBe("Surging");
    expect(merged[1].hiveDelta7d).toBe(7);
    expect(merged[1].hiveSharePct).toBe(12.4);
    expect(merged[1].hiveRank).toBe(1);
    expect(merged[1].marketConsensusProb).toBe(98);
    expect(resolveHiveTopic(btc)).toBe("Bitcoin");
    expect(computeCompositeHive({ news: 100, youtube: 80, wikipedia: 60, search: 80 })).toBe(82);
    expect(computeCompositeHive({ news: null, youtube: null, wikipedia: 80, search: 40 })).toBe(65);
    const hist = buildHiveHistory(
      81,
      [
        { date: "2026-12-06", views: 5000 },
        { date: "2026-12-07", views: 7500 },
      ],
      { "2026-12-07": 12 },
    );
    expect(hist).toHaveLength(2);
    expect(hist[hist.length - 1].hive).toBe(81);
    expect(hist[1].hive).toBeGreaterThan(hist[0].hive);
  });
});
