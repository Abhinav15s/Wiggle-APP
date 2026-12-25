import type { Entity, WikidataProfile } from "@/data/wiggle";

const memoryCache = new Map<string, WikidataProfile | null>();

export async function fetchEntityWikidata(
  entity: Pick<Entity, "slug" | "wikidataQid" | "wikipediaArticle" | "wikipediaUrl">,
): Promise<WikidataProfile | null> {
  const key = entity.wikidataQid || entity.slug;
  if (memoryCache.has(key)) {
    return memoryCache.get(key) ?? null;
  }

  if (typeof window !== "undefined" && window.sessionStorage) {
    try {
      const raw = window.sessionStorage.getItem(`wr_wikidata_v2_${key}`);
      if (raw) {
        const parsed = JSON.parse(raw) as WikidataProfile;
        memoryCache.set(key, parsed);
        return parsed;
      }
    } catch {
      // ignore storage errors
    }
  }

  const params = new URLSearchParams({ v: "2" });
  if (entity.wikidataQid) params.set("qid", entity.wikidataQid);
  if (entity.slug) params.set("slug", entity.slug);
  const wiki = entity.wikipediaUrl || entity.wikipediaArticle;
  if (wiki) params.set("wikipedia", wiki);

  try {
    const res = await fetch(`/api/public/wikidata?${params.toString()}`, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const payload = (await res.json()) as { profile?: WikidataProfile | null };
    const profile = payload?.profile ?? null;
    memoryCache.set(key, profile);
    if (profile && typeof window !== "undefined" && window.sessionStorage) {
      try {
        window.sessionStorage.setItem(`wr_wikidata_v2_${key}`, JSON.stringify(profile));
      } catch {
        // ignore quota errors
      }
    }
    return profile;
  } catch {
    return null;
  }
}
