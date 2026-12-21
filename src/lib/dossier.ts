import type { Entity, PolymarketOdds, WikidataProfile } from "@/data/wiggle";
import type { WikipediaSummary } from "@/lib/wikipedia";

export interface EntityDossier {
  wikidata: WikidataProfile | null;
  wikipedia: WikipediaSummary | null;
  polymarket: PolymarketOdds | null;
}

const memoryCache = new Map<string, EntityDossier>();

export async function fetchEntityDossier(
  entity: Pick<Entity, "slug" | "name" | "wikidataQid" | "wikipediaArticle" | "externalIds">,
): Promise<EntityDossier> {
  const key = entity.slug;
  const hit = memoryCache.get(key);
  if (hit) return hit;

  if (typeof window !== "undefined" && window.sessionStorage) {
    try {
      const raw = window.sessionStorage.getItem(`wr_dossier_v1_${key}`);
      if (raw) {
        const parsed = JSON.parse(raw) as EntityDossier;
        memoryCache.set(key, parsed);
        return parsed;
      }
    } catch {
      // ignore storage errors
    }
  }

  const params = new URLSearchParams({ slug: entity.slug, name: entity.name });
  const qid = entity.wikidataQid || entity.externalIds?.wikidata_qid;
  if (qid) params.set("qid", qid);
  const wiki = entity.externalIds?.wikipedia_title || entity.wikipediaArticle;
  if (wiki) params.set("wikipedia", wiki);

  try {
    const res = await fetch(`/api/public/entity-dossier?${params.toString()}`, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return { wikidata: null, wikipedia: null, polymarket: null };
    const dossier = (await res.json()) as EntityDossier;
    memoryCache.set(key, dossier);
    if (typeof window !== "undefined" && window.sessionStorage) {
      try {
        window.sessionStorage.setItem(`wr_dossier_v1_${key}`, JSON.stringify(dossier));
      } catch {
        // ignore quota errors
      }
    }
    return dossier;
  } catch {
    return { wikidata: null, wikipedia: null, polymarket: null };
  }
}
