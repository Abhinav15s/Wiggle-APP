import {
  INITIAL_REAL_ENTITIES,
  normalizeArena,
  normalizeEntityType,
  type ChangeEvent,
  type DriverItem,
  type Entity,
  type EventKind,
  type ExternalIds,
} from "@/data/wiggle";
import { getHiveBatch, toPublicHiveResult, type PublicHiveScoreResult } from "@/server/hive.server";

export interface BootstrapPayload {
  entities: Entity[];
  events: ChangeEvent[];
  isLive: boolean;
  snapshotAt: string | null;
  generatedAt: string;
}

type DbEntityRow = {
  id: string;
  slug: string;
  name: string;
  type?: string | null;
  arena?: string | null;
  role?: string | null;
  description?: string | null;
  aliases?: string[] | null;
  wikipedia_article?: string | null;
  tags?: string[] | null;
  external_ids?: ExternalIds | null;
};

const BOOTSTRAP_TTL_MS = 60 * 1000;
let bootstrapCache: { timestamp: number; payload: BootstrapPayload } | null = null;
let inflightRefresh: Promise<BootstrapPayload> | null = null;

function readEnv(key: string): string | undefined {
  const fromProc = typeof process !== "undefined" ? process.env?.[key] : undefined;
  if (fromProc) return fromProc;
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return metaEnv?.[key];
}

async function fetchDbEntitiesServer(): Promise<DbEntityRow[]> {
  const sbUrl = readEnv("VITE_SUPABASE_URL") || readEnv("SUPABASE_URL");
  const sbKey =
    readEnv("VITE_SUPABASE_PUBLISHABLE_KEY") ||
    readEnv("SUPABASE_PUBLISHABLE_KEY") ||
    readEnv("SUPABASE_ANON_KEY");
  if (!sbUrl || !sbKey) return [];

  try {
    const res = await fetch(
      `${sbUrl.replace(/\/$/, "")}/rest/v1/entities?is_active=eq.true&select=*&order=created_at.desc`,
      {
        headers: {
          apikey: sbKey,
          Authorization: `Bearer ${sbKey}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as DbEntityRow[];
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

function buildEventsOnServer(entities: Entity[]): ChangeEvent[] {
  const out: ChangeEvent[] = [];
  const seen = new Set<string>();
  const nowMs = Date.now();
  const sevenDaysMs = 7 * 24 * 3600 * 1000;

  for (const entity of entities) {
    for (const driver of entity.drivers) {
      const ts = Date.parse(driver.publishedAt);
      if (Number.isNaN(ts) || nowMs - ts > sevenDaysMs) continue;
      const key = `${entity.slug}::${driver.url}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const kind: EventKind =
        driver.pillar === "youtube"
          ? "Attention"
          : driver.pillar === "discussion"
            ? "Development"
            : Math.abs(entity.delta7d) >= 8
              ? "Attention"
              : "Development";

      out.push({
        id: `evt-${entity.id}-${out.length + 1}`,
        date: new Date(ts).toISOString().slice(0, 10),
        kind,
        entity: entity.slug,
        title: driver.title,
        detail: `${entity.name} (${entity.arena}) — Hive ${entity.hive}/100 (${entity.delta7d >= 0 ? `+${entity.delta7d}` : entity.delta7d} pts · 7d).`,
        source: driver.source,
        url: driver.url,
        delta: entity.delta7d || null,
      });
    }
  }

  out.sort((a, b) => b.date.localeCompare(a.date));
  return out.slice(0, 48);
}

async function computeBootstrapPayload(): Promise<BootstrapPayload> {
  const dbRows = await fetchDbEntitiesServer();
  const rows: DbEntityRow[] =
    dbRows.length > 0
      ? dbRows
      : INITIAL_REAL_ENTITIES.map((e) => ({
          id: e.id,
          slug: e.slug,
          name: e.name,
          type: e.type.toLowerCase(),
          arena: e.rawArena,
          role: e.role,
          description: e.description,
          aliases: e.aliases ?? [],
          wikipedia_article: e.wikipediaArticle ?? null,
          tags: e.tags ?? [],
          external_ids: e.externalIds ?? {},
        }));

  let hiveById: Record<string, PublicHiveScoreResult> = {};
  try {
    const rawBatch = await getHiveBatch(
      rows.map((r) => ({
        id: r.id,
        topic: r.name,
        ...(r.wikipedia_article ? { wiki: r.wikipedia_article } : {}),
        ...(r.arena ? { arena: r.arena } : {}),
      })),
    );
    for (const [id, result] of Object.entries(rawBatch)) {
      hiveById[id] = toPublicHiveResult(result);
    }
  } catch {
    hiveById = {};
  }

  const nowMs = Date.now();
  const sevenDaysMs = 7 * 24 * 3600 * 1000;

  const mapped: Entity[] = rows.map((row, idx) => {
    const arena = normalizeArena(row.arena);
    const type = normalizeEntityType(row.type, row.name);
    const tags = Array.isArray(row.tags) ? row.tags.filter(Boolean) : [];
    const externalIds =
      row.external_ids && typeof row.external_ids === "object" ? row.external_ids : undefined;
    const wikipediaArticle = row.wikipedia_article || externalIds?.wikipedia_title || undefined;
    const wikipediaUrl = wikipediaArticle
      ? `https://en.wikipedia.org/wiki/${encodeURIComponent(wikipediaArticle)}`
      : undefined;

    const hiveItem = hiveById[row.id];
    const hive = Math.round(hiveItem?.hive ?? 0);
    const delta7d = Math.round(hiveItem?.delta7d ?? 0);
    const drivers: DriverItem[] = Array.isArray(hiveItem?.drivers)
      ? hiveItem.drivers.filter((d) => {
          const ts = Date.parse(d.publishedAt);
          return !Number.isNaN(ts) && nowMs - ts <= sevenDaysMs && ts <= nowMs + 3600 * 1000;
        })
      : [];

    const pillars = hiveItem?.pillars
      ? {
          news: hiveItem.pillars.news,
          youtube: hiveItem.pillars.youtube,
          wikipedia: hiveItem.pillars.wikipedia,
          search: hiveItem.pillars.search,
          discussion: hiveItem.pillars.discussion ?? null,
        }
      : {
          news: null,
          youtube: null,
          wikipedia: null,
          search: null,
          discussion: null,
        };
    const history = Array.isArray(hiveItem?.history)
      ? hiveItem.history.map((pt) => Math.round(pt.hive))
      : [];

    const facts: string[] = [];
    if (tags.length > 0) facts.push(`Focus: ${tags.join(", ")}`);
    if (wikipediaUrl) facts.push(`Wikipedia: ${wikipediaUrl}`);

    const topDriver = drivers[0];
    const why = topDriver
      ? `${topDriver.source}: ${topDriver.title}`
      : row.description || "Tracked across news, YouTube, Wikipedia, search, and discussion.";

    const cleanTags = tags.filter((t) => t.toLowerCase() !== arena.toLowerCase());
    const role =
      (row.role && row.role.trim()) ||
      (cleanTags.length > 0 ? cleanTags.slice(0, 2).join(" · ") : type);

    return {
      id: row.id,
      slug: row.slug || row.id,
      name: row.name,
      type,
      arena,
      rawArena: row.arena || "tech",
      role,
      description: row.description || "",
      hive,
      delta7d,
      sharePct: typeof hiveItem?.sharePct === "number" ? hiveItem.sharePct : null,
      shareArenaPct: typeof hiveItem?.shareArenaPct === "number" ? hiveItem.shareArenaPct : null,
      shareArenaDelta7d:
        typeof hiveItem?.shareArenaDelta7d === "number" ? hiveItem.shareArenaDelta7d : null,
      shareHistory: hiveItem?.shareArenaHistory,
      rank: typeof hiveItem?.rank === "number" ? hiveItem.rank : idx + 1,
      rankArena: typeof hiveItem?.rankArena === "number" ? hiveItem.rankArena : null,
      pillars,
      influence: { institutional: null, financial: null, media: null, cultural: null },
      facts,
      why,
      history,
      historySource: hiveItem?.historySource || "modelled",
      drivers,
      wikipediaArticle,
      wikipediaUrl,
      wikidataQid: externalIds?.wikidata_qid,
      externalIds,
      aliases: Array.isArray(row.aliases) ? row.aliases : undefined,
      tags,
      snapshotAt: hiveItem?.snapshotAt ?? null,
      updatedAt: hiveItem?.updatedAt ?? null,
      polymarket: null,
    };
  });

  mapped.sort(
    (a, b) =>
      b.hive - a.hive ||
      (b.sharePct ?? 0) - (a.sharePct ?? 0) ||
      b.delta7d - a.delta7d ||
      a.name.localeCompare(b.name),
  );
  const entities = mapped.map((e, i) => ({ ...e, rank: i + 1 }));
  const events = buildEventsOnServer(entities);
  const isLive = Object.keys(hiveById).length > 0;
  const snapshotAt =
    entities.find((e) => e.updatedAt)?.updatedAt ||
    entities.find((e) => e.snapshotAt)?.snapshotAt ||
    null;

  const payload: BootstrapPayload = {
    entities,
    events,
    isLive,
    snapshotAt,
    generatedAt: new Date().toISOString(),
  };

  bootstrapCache = { timestamp: Date.now(), payload };
  return payload;
}

export async function getBootstrapPayload(forceRefresh = false): Promise<BootstrapPayload> {
  const now = Date.now();
  const canForce =
    forceRefresh && (!bootstrapCache || now - bootstrapCache.timestamp >= BOOTSTRAP_TTL_MS);

  if (!canForce && bootstrapCache) {
    if (now - bootstrapCache.timestamp < BOOTSTRAP_TTL_MS) {
      return bootstrapCache.payload;
    }
    // Stale-while-revalidate: return cached payload immediately while refreshing in background
    if (!inflightRefresh) {
      inflightRefresh = computeBootstrapPayload().finally(() => {
        inflightRefresh = null;
      });
    }
    return bootstrapCache.payload;
  }

  if (!inflightRefresh) {
    inflightRefresh = computeBootstrapPayload().finally(() => {
      inflightRefresh = null;
    });
  }
  return inflightRefresh;
}

export async function findServerEntity(slugOrId: string): Promise<Entity | undefined> {
  const needle = String(slugOrId || "")
    .trim()
    .toLowerCase();
  if (!needle) return undefined;
  const { entities } = await getBootstrapPayload();
  return entities.find(
    (e) =>
      e.slug.toLowerCase() === needle ||
      e.id.toLowerCase() === needle ||
      e.externalIds?.legacy_slug?.toLowerCase() === needle,
  );
}
