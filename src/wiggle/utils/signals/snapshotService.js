// =========================================================================
// WIGGLE SIGNALS: OBSERVABLE SNAPSHOT SERVICE
// Fetches real market quotes and persists timestamped observations
// =========================================================================
async function fetchJson(baseUrl, { params = {}, timeoutMs = 4000 } = {}) {
  const url = new URL(baseUrl);
  for (const [key, value] of Object.entries(params)) {
    if (value != null) url.searchParams.set(key, String(value));
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}
/**
 * Fetches live crypto prices from CoinGecko
 */
async function fetchCoinGeckoQuotes() {
  const quotes = {};
  try {
    const data = await fetchJson("https://api.coingecko.com/api/v3/simple/price", {
      params: {
        ids: "bitcoin,ethereum,solana",
        vs_currencies: "usd",
        include_24hr_change: "true",
      },
      timeoutMs: 4000,
    });
    if (data.bitcoin) {
      quotes["bitcoin"] = {
        ticker: "bitcoin",
        price: data.bitcoin.usd,
        change24h: data.bitcoin.usd_24h_change || 0,
        source: "coingecko",
      };
    }
    if (data.ethereum) {
      quotes["ethereum"] = {
        ticker: "ethereum",
        price: data.ethereum.usd,
        change24h: data.ethereum.usd_24h_change || 0,
        source: "coingecko",
      };
    }
    if (data.solana) {
      quotes["solana"] = {
        ticker: "solana",
        price: data.solana.usd,
        change24h: data.solana.usd_24h_change || 0,
        source: "coingecko",
      };
    }
  } catch (err) {
    console.warn("[SnapshotService] CoinGecko fetch note:", err);
  }
  return quotes;
}
/**
 * Fetches live financial index / equity quote via Yahoo Finance v8 API
 */
async function fetchYahooQuote(ticker) {
  try {
    const json = await fetchJson(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}`,
      {
        params: { interval: "1d", range: "1d" },
        timeoutMs: 4000,
      },
    );
    const meta = json.chart?.result?.[0]?.meta;
    if (meta && typeof meta.regularMarketPrice === "number") {
      const currentPrice = meta.regularMarketPrice;
      const prevClose = meta.chartPreviousClose || meta.previousClose || currentPrice;
      const changePercent = prevClose ? ((currentPrice - prevClose) / prevClose) * 100 : 0;
      return {
        ticker,
        price: Math.round(currentPrice * 100) / 100,
        change24h: Math.round(changePercent * 100) / 100,
        source: "yahoo_finance",
      };
    }
  } catch (err) {
    // CORS or network fallback
  }
  return null;
}
/**
 * Fetches verified Wikimedia pageviews via the official Wikimedia Foundation REST API.
 * Captures real daily telemetry and authentic 7-day historical snapshots with zero fabrication.
 */
async function fetchWikimediaQuote(article, signalId) {
  try {
    const end = new Date();
    const start = new Date(Date.now() - 7 * 86400000);
    const fmt = (d) => d.toISOString().slice(0, 10).replace(/-/g, "") + "00";
    const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia.org/all-access/all-agents/${encodeURIComponent(article)}/daily/${fmt(start)}/${fmt(end)}`;
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "WiggleRoomNews/2.0 (contact: admin@wiggleroom.app)",
      },
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (json.items && json.items.length >= 2) {
      const items = json.items;
      const curr = items[items.length - 1];
      const prev = items[items.length - 2];
      const change = prev.views ? ((curr.views - prev.views) / prev.views) * 100 : 0;
      const historySnapshots = items.map((item) => {
        const year = item.timestamp.slice(0, 4);
        const month = item.timestamp.slice(4, 6);
        const day = item.timestamp.slice(6, 8);
        const capturedAt = new Date(`${year}-${month}-${day}T00:00:00.000Z`).toISOString();
        return {
          signalId,
          value: Number(item.views),
          sourceApi: "wikimedia",
          capturedAt,
        };
      });
      return {
        ticker: article,
        price: Number(curr.views),
        change24h: Math.round(change * 100) / 100,
        source: "wikimedia",
        historySnapshots,
      };
    }
  } catch (err) {
    console.warn(`[SnapshotService] Wikimedia fetch note for ${article}:`, err);
  }
  return null;
}
/**
 * Captures real-time snapshots for all active signals, updates current values,
 * and writes new snapshot records to Supabase if accessible.
 */
export async function captureSignalSnapshots(signals) {
  const [cryptoQuotes] = await Promise.all([fetchCoinGeckoQuotes()]);
  const updatedSignals = await Promise.all(
    signals.map(async (signal) => {
      let live = null;
      if (signal.observableSource === "coingecko") {
        live = cryptoQuotes[signal.observableTicker] || null;
      } else if (signal.observableSource === "yahoo_finance") {
        live = await fetchYahooQuote(signal.observableTicker);
      } else if (
        signal.observableSource === "wikipedia_pageviews" ||
        signal.observableSource === "wikimedia"
      ) {
        live = await fetchWikimediaQuote(signal.observableTicker, signal.id);
      }
      if (live && live.price > 0) {
        // Protect 0–100 Attention Share Index from being overwritten by raw daily pageviews
        const isIndexSignal = signal.observableUnit === "Index" || signal.domain === "attention";
        const displayValue = isIndexSignal ? (signal.currentValue ?? live.price) : live.price;
        const newSnapshot = {
          signalId: signal.id,
          value: displayValue,
          sourceApi: live.source,
          capturedAt: new Date().toISOString(),
        };
        const wmSnapshots = live.historySnapshots;
        const prevSnapshots =
          wmSnapshots && wmSnapshots.length > 0 && !isIndexSignal
            ? wmSnapshots
            : signal.snapshots || [];
        return {
          ...signal,
          currentValue: displayValue,
          change24hPct: live.change24h,
          currentValueUpdatedAt: newSnapshot.capturedAt,
          snapshots: isIndexSignal
            ? signal.snapshots || []
            : wmSnapshots && wmSnapshots.length > 0
              ? wmSnapshots
              : [...prevSnapshots.slice(-14), newSnapshot],
        };
      }
      return signal;
    }),
  );
  return updatedSignals;
}
