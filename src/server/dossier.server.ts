import type { PolymarketOdds, WikidataProfile } from "@/data/wiggle";
import type { WikipediaSummary } from "@/lib/wikipedia";
import { findServerEntity } from "@/server/bootstrap.server";
import { fetchWikidataProfile } from "@/server/wikidata.server";
// @ts-expect-error untyped JS server module
import { resolveSingleMarketOdds } from "@/server/legacy/market-odds";

export interface EntityDossierPayload {
  wikidata: WikidataProfile | null;
  wikipedia: WikipediaSummary | null;
  polymarket: PolymarketOdds | null;
}

const WIKI_SUMMARY_TTL_MS = 60 * 60 * 1000;
const wikiSummaryCache = new Map<string, { timestamp: number; summary: WikipediaSummary | null }>();

async function fetchWikipediaSummaryServer(
  rawTitle?: string | null,
): Promise<WikipediaSummary | null> {
  if (!rawTitle) return null;
  const title = rawTitle.trim().replace(/\s+/g, "_");
  if (!title) return null;

  const key = title.toLowerCase();
  const cached = wikiSummaryCache.get(key);
  if (cached && Date.now() - cached.timestamp < WIKI_SUMMARY_TTL_MS) {
    return cached.summary;
  }

  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
      {
        headers: {
          Accept: "application/json",
          "User-Agent": "WiggleRoom/2.0 (https://wiggleroom.app; attention-index)",
        },
        signal: AbortSignal.timeout(7000),
      },
    );
    if (!res.ok) {
      wikiSummaryCache.set(key, { timestamp: Date.now(), summary: null });
      return null;
    }
    const data = (await res.json()) as {
      type?: string;
      title?: string;
      extract?: string;
      content_urls?: { desktop?: { page?: string } };
    };
    if (data.type === "disambiguation" || !data.extract?.trim()) {
      wikiSummaryCache.set(key, { timestamp: Date.now(), summary: null });
      return null;
    }
    const summary: WikipediaSummary = {
      title: data.title || title.replace(/_/g, " "),
      extract: data.extract.trim(),
      url:
        data.content_urls?.desktop?.page ||
        `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
    };
    wikiSummaryCache.set(key, { timestamp: Date.now(), summary });
    return summary;
  } catch {
    return null;
  }
}

export async function getEntityDossier(input: {
  slug: string;
  qid?: string | null;
  wikipedia?: string | null;
  name?: string | null;
}): Promise<EntityDossierPayload> {
  const entity = await findServerEntity(input.slug);
  const qid = input.qid || entity?.wikidataQid || null;
  const wikiTarget =
    input.wikipedia ||
    entity?.externalIds?.wikipedia_title ||
    entity?.wikipediaArticle ||
    entity?.name ||
    input.name ||
    null;
  const marketQuery = entity?.name || input.name || input.slug;

  const [wikidata, initialWiki, rawMarket] = await Promise.all([
    fetchWikidataProfile({
      qid,
      slug: entity?.slug || input.slug,
      wikipedia: wikiTarget,
    }).catch(() => null),
    fetchWikipediaSummaryServer(wikiTarget),
    resolveSingleMarketOdds(marketQuery).catch(() => null),
  ]);

  const wikipedia =
    initialWiki ||
    (wikidata?.wikipediaTitle ? await fetchWikipediaSummaryServer(wikidata.wikipediaTitle) : null);

  const polymarket: PolymarketOdds | null =
    rawMarket?.question && typeof rawMarket?.probability === "number"
      ? {
          source: String(rawMarket.source || "Polymarket"),
          question: String(rawMarket.question),
          probability: Math.round(rawMarket.probability),
          volume24h: Number(rawMarket.volume24h || 0),
          url: rawMarket.url ? String(rawMarket.url) : null,
          updatedAt: rawMarket.updatedAt ? String(rawMarket.updatedAt) : undefined,
        }
      : null;

  return { wikidata, wikipedia, polymarket };
}
