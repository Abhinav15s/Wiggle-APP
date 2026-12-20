import type { Entity } from "@/data/wiggle";

export interface WikipediaSummary {
  title: string;
  extract: string;
  url: string;
}

const summaryCache = new Map<string, WikipediaSummary | null>();

function extractWikiTitle(
  entity: Pick<Entity, "name" | "wikipediaArticle" | "wikipediaUrl" | "externalIds">,
  overrideTitle?: string,
): string | null {
  if (overrideTitle) return overrideTitle.replace(/\s+/g, "_");
  if (entity.externalIds?.wikipedia_title) {
    return entity.externalIds.wikipedia_title.replace(/\s+/g, "_");
  }
  if (entity.wikipediaArticle) {
    return entity.wikipediaArticle.replace(/\s+/g, "_");
  }
  if (entity.wikipediaUrl) {
    const match = entity.wikipediaUrl.match(/\/wiki\/([^?#]+)/);
    if (match?.[1]) return decodeURIComponent(match[1]);
  }
  return entity.name ? entity.name.replace(/\s+/g, "_") : null;
}

export async function fetchWikipediaSummary(
  entity: Pick<Entity, "slug" | "name" | "wikipediaArticle" | "wikipediaUrl" | "externalIds">,
  overrideTitle?: string,
): Promise<WikipediaSummary | null> {
  const title = extractWikiTitle(entity, overrideTitle);
  if (!title) return null;

  const cacheKey = title.toLowerCase();
  if (summaryCache.has(cacheKey)) {
    return summaryCache.get(cacheKey) ?? null;
  }

  if (typeof window !== "undefined" && window.sessionStorage) {
    try {
      const raw = window.sessionStorage.getItem(`wr_wiki_summary_v1_${cacheKey}`);
      if (raw) {
        const parsed = JSON.parse(raw) as WikipediaSummary;
        summaryCache.set(cacheKey, parsed);
        return parsed;
      }
    } catch {
      // ignore storage errors
    }
  }

  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
      { headers: { Accept: "application/json" } },
    );
    if (!res.ok) {
      summaryCache.set(cacheKey, null);
      return null;
    }
    const data = (await res.json()) as {
      type?: string;
      title?: string;
      extract?: string;
      content_urls?: { desktop?: { page?: string } };
    };
    if (data.type === "disambiguation" || !data.extract?.trim()) {
      summaryCache.set(cacheKey, null);
      return null;
    }
    const summary: WikipediaSummary = {
      title: data.title || title.replace(/_/g, " "),
      extract: data.extract.trim(),
      url:
        data.content_urls?.desktop?.page ||
        `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
    };
    summaryCache.set(cacheKey, summary);
    if (typeof window !== "undefined" && window.sessionStorage) {
      try {
        window.sessionStorage.setItem(`wr_wiki_summary_v1_${cacheKey}`, JSON.stringify(summary));
      } catch {
        // ignore quota errors
      }
    }
    return summary;
  } catch {
    return null;
  }
}
