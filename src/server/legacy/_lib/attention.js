// =========================================================================
// WIGGLE ROOM: ATTENTION SHARE ATTENTION TELEMETRY (SERVER-SIDE ONLY)
// Computes 0–100 Attention Share Index from authentic Wikimedia Foundation Pageviews.
//
// Formula:
//   0–100 index = (latest 7-day mean views / trailing 90-day peak of 7-day mean) * 100
// =========================================================================

export const ATTENTION_CONFIG = {
  MIN_OBSERVED_DAYS: 60,
  MIN_AVG_DAILY_VIEWS: 1000,
  HISTORY_WINDOW_DAYS: 90,
  ROLLING_WINDOW_DAYS: 7,
  USER_AGENT: "WiggleRoomNews/2.0 (contact: admin@wiggleroom.app)",
};

const fetchWithTimeout = (url, options = {}, timeoutMs = 8000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
};

function formatWikiTimestamp(d) {
  return d.toISOString().slice(0, 10).replace(/-/g, "") + "00";
}

/**
 * Computes authentic 0–100 Attention Share Index from trailing Wikimedia daily pageviews.
 * Returns null on any network failure, invalid article, or insufficient data.
 * Zero-fabrication principle: Never invent or seed-fill missing data.
 *
 * @param {string} article - Canonical Wikipedia article title (e.g. "Cryptocurrency", "ChatGPT")
 * @returns {Promise<{
 *   index: number,
 *   latest7dMean: number,
 *   peak90dMean: number,
 *   observedDays: number,
 *   avgDailyViews: number,
 *   dailyHistory: Array<{ date: string, timestamp: string, views: number, index: number }>
 * } | null>}
 */
export async function fetchAttentionIndex(article) {
  if (!article || typeof article !== "string") return null;

  try {
    const end = new Date();
    // 97 days back so we have a full 90-day evaluation window after 7-day rolling warmup
    const start = new Date(
      Date.now() -
        (ATTENTION_CONFIG.HISTORY_WINDOW_DAYS + ATTENTION_CONFIG.ROLLING_WINDOW_DAYS) * 86400000,
    );
    const startFmt = formatWikiTimestamp(start);
    const endFmt = formatWikiTimestamp(end);

    const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia.org/all-access/all-agents/${encodeURIComponent(article)}/daily/${startFmt}/${endFmt}`;
    const res = await fetchWithTimeout(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": ATTENTION_CONFIG.USER_AGENT,
      },
    });

    if (!res.ok) {
      console.warn(
        `[Attention ShareIndex] Wikimedia API returned status ${res.status} for "${article}"`,
      );
      return null;
    }

    const data = await res.json();
    const items = data?.items;

    if (!Array.isArray(items) || items.length < ATTENTION_CONFIG.ROLLING_WINDOW_DAYS) {
      console.warn(
        `[Attention ShareIndex] Insufficient view items (${items?.length || 0}) for "${article}"`,
      );
      return null;
    }

    // 1. Calculate overall summary statistics
    const observedDays = items.length;
    const totalViews = items.reduce((acc, curr) => acc + (Number(curr.views) || 0), 0);
    const avgDailyViews = Math.round(totalViews / observedDays);

    // 2. Compute 7-day rolling means across all consecutive windows
    const rollingMeans = [];
    for (let i = ATTENTION_CONFIG.ROLLING_WINDOW_DAYS - 1; i < items.length; i++) {
      let windowSum = 0;
      for (let j = 0; j < ATTENTION_CONFIG.ROLLING_WINDOW_DAYS; j++) {
        windowSum += Number(items[i - j].views) || 0;
      }
      const mean = windowSum / ATTENTION_CONFIG.ROLLING_WINDOW_DAYS;
      const item = items[i];
      const year = item.timestamp.slice(0, 4);
      const month = item.timestamp.slice(4, 6);
      const day = item.timestamp.slice(6, 8);
      const isoDate = `${year}-${month}-${day}T00:00:00.000Z`;

      rollingMeans.push({
        rawDate: item.timestamp,
        date: isoDate,
        views: Number(item.views) || 0,
        mean7d: mean,
      });
    }

    if (rollingMeans.length === 0) return null;

    // 3. Peak 7-day mean over the trailing window
    let peak90dMean = 0;
    for (const point of rollingMeans) {
      if (point.mean7d > peak90dMean) {
        peak90dMean = point.mean7d;
      }
    }

    if (peak90dMean <= 0) return null;

    // 4. Build daily history snapshots with 0-100 index values
    const dailyHistory = rollingMeans.map((point) => {
      const rawIndex = (point.mean7d / peak90dMean) * 100;
      const index = Math.max(0, Math.min(100, Math.round(rawIndex * 10) / 10));
      return {
        date: point.date,
        timestamp: point.rawDate,
        views: point.views,
        mean7d: Math.round(point.mean7d),
        index,
      };
    });

    const latest = dailyHistory[dailyHistory.length - 1];
    const latest7dMean = latest.mean7d;
    const currentIndex = latest.index;

    return {
      index: currentIndex,
      latest7dMean,
      peak90dMean: Math.round(peak90dMean),
      observedDays,
      avgDailyViews,
      dailyHistory,
    };
  } catch (err) {
    console.warn(`[Attention ShareIndex] Fetch failure for "${article}":`, err.message);
    return null;
  }
}
