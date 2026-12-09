type Quote = { ticker: string; price: number; change24h: number; source: string };
export async function getSnapshots() {
  const snapshots: Quote[] = [];
  await Promise.allSettled([
    (async () => {
      const response = await fetch(
        "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true",
        { signal: AbortSignal.timeout(7000) },
      );
      if (!response.ok) return;
      const data = (await response.json()) as Record<
        string,
        { usd?: number; usd_24h_change?: number }
      >;
      for (const ticker of ["bitcoin", "ethereum", "solana"]) {
        const quote = data[ticker];
        if (typeof quote?.usd === "number")
          snapshots.push({
            ticker,
            price: quote.usd,
            change24h: quote.usd_24h_change ?? 0,
            source: "coingecko",
          });
      }
    })(),
    ...["NVDA", "TSLA", "XLK", "^GSPC", "^IXIC", "^FTSE", "GC=F", "CL=F", "GBPUSD=X", "^TNX"].map(
      async (ticker) => {
        const response = await fetch(
          `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?interval=1d&range=5d`,
          { headers: { "User-Agent": "WiggleRoom/2.0" }, signal: AbortSignal.timeout(7000) },
        );
        if (!response.ok) return;
        const data = (await response.json()) as {
          chart?: {
            result?: { meta?: { regularMarketPrice?: number; chartPreviousClose?: number } }[];
          };
        };
        const meta = data.chart?.result?.[0]?.meta;
        if (typeof meta?.regularMarketPrice !== "number") return;
        const previous = meta.chartPreviousClose;
        snapshots.push({
          ticker,
          price: meta.regularMarketPrice,
          change24h: previous ? (meta.regularMarketPrice / previous - 1) * 100 : 0,
          source: "yahoo_finance",
        });
      },
    ),
    ...[
      "ChatGPT",
      "Cryptocurrency",
      "Prediction_market",
      "Elon_Musk",
      "Climate_change",
      "Taylor_Swift",
      "Artificial_intelligence",
    ].map(async (ticker) => {
      const { fetchMindshareIndex } = await import("./legacy/_lib/attention.js");
      const data = await fetchMindshareIndex(ticker);
      if (data) snapshots.push({ ticker, price: data.index, change24h: 0, source: "wikimedia" });
    }),
  ]);
  return {
    status: snapshots.length ? "ok" : "unavailable",
    capturedAt: new Date().toISOString(),
    totalSnapshots: snapshots.length,
    snapshots,
  };
}

export async function marketTicker() {
  const data = await getSnapshots();
  const labels: Record<string, string> = {
    bitcoin: "BTC",
    ethereum: "ETH",
    solana: "SOL",
    "^GSPC": "S&P 500",
    "^IXIC": "Nasdaq",
    "GC=F": "Gold",
    "^FTSE": "FTSE 100",
  };
  return {
    timestamp: data.capturedAt,
    tickers: data.snapshots
      .filter((q) => labels[q.ticker])
      .map((q) => ({
        symbol: labels[q.ticker],
        name: labels[q.ticker],
        price: q.price,
        change24h: q.change24h,
        type: q.source === "coingecko" ? "crypto" : "index",
      })),
  };
}
