import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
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
// @ts-expect-error untyped JS service
import { fetchActiveEntities } from "@/wiggle/utils/signals/signalsService";
// prettier-ignore
// @ts-expect-error untyped JS hydrator
import { hydrateSignalsWithHive, hydrateSignalsWithMarketOdds, mergeLiveSignalData } from "@/wiggle/utils/signals/liveTelemetryHydrator";

interface LiveState {
  entities: Entity[];
  events: ChangeEvent[];
  loading: boolean;
  isLive: boolean;
  snapshotLabel: string;
  getEntity: (slugOrId: string) => Entity | undefined;
  refresh: () => void;
}

const WiggleDataContext = createContext<LiveState | null>(null);

function formatSnapshotAge(iso: string | null | undefined): string {
  if (!iso) return "Updated just now";
  const ms = Date.now() - Date.parse(iso);
  if (!Number.isFinite(ms) || ms < 0) return "Updated just now";
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return "Updated just now";
  if (mins < 60) return `Updated ${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Updated ${hours}h ago`;
  return `Updated ${Math.floor(hours / 24)}d ago`;
}

type RawSignal = {
  id: string;
  slug?: string;
  name?: string;
  entityName?: string;
  type?: string;
  arena?: string;
  description?: string;
  tags?: string[] | undefined;
  aliases?: string[] | undefined;
  wikipediaArticle?: string | undefined;
  wikipediaUrl?: string | undefined;
  externalIds?: ExternalIds | undefined;
  external_ids?: ExternalIds | undefined;
  hiveScore?: number;
  rawCrowdProbability?: number;
  hiveDelta7d?: number;
  hiveSharePct?: number | null;
  hiveArenaSharePct?: number | null;
  hiveArenaShareDelta7d?: number | null;
  hiveArenaShareHistory?: number[] | undefined;
  hiveRank?: number | null;
  hiveArenaRank?: number | null;
  hivePillars?: Entity["pillars"] | null;
  hiveDrivers?: DriverItem[];
  hiveHistorySource?: "snapshots" | "modelled";
  hiveSnapshotAt?: string | null;
  liveMarket?: {
    source?: string | null;
    question?: string | null;
    probability?: number | null;
    volume24h?: number;
    url?: string | null;
    matchType?: string;
    updatedAt?: string;
  } | null;
  hiveData?: {
    hive?: number;
    delta7d?: number;
    pillars?: Entity["pillars"];
    drivers?: DriverItem[];
    history?: Array<{ date: string; hive: number }>;
    historySource?: "snapshots" | "modelled";
    snapshotAt?: string | null;
    updatedAt?: string | null;
  };
};

function toLiveEntities(rawSignals: RawSignal[]): Entity[] {
  const mapped = rawSignals.map((item, idx) => {
    const arena = normalizeArena(item.arena);
    const type = normalizeEntityType(item.type);
    const tags = Array.isArray(item.tags) ? item.tags : [];
    const drivers = Array.isArray(item.hiveDrivers)
      ? item.hiveDrivers
      : Array.isArray(item.hiveData?.drivers)
        ? item.hiveData.drivers
        : [];
    const hive = Math.round(item.hiveScore ?? item.hiveData?.hive ?? item.rawCrowdProbability ?? 0);
    const delta7d = Math.round(item.hiveDelta7d ?? item.hiveData?.delta7d ?? 0);
    const pillars = item.hivePillars ??
      item.hiveData?.pillars ?? {
        news: null,
        youtube: null,
        wikipedia: null,
        search: null,
        discussion: null,
      };
    const history = Array.isArray(item.hiveData?.history)
      ? item.hiveData.history.map((pt) => Math.round(pt.hive))
      : [];
    const facts: string[] = [];
    if (tags.length > 0) facts.push(`Focus: ${tags.join(", ")}`);
    if (item.wikipediaUrl) facts.push(`Wikipedia: ${item.wikipediaUrl}`);
    else if (item.wikipediaArticle) {
      facts.push(
        `Wikipedia: https://en.wikipedia.org/wiki/${encodeURIComponent(item.wikipediaArticle)}`,
      );
    }

    const topDriver = drivers[0];
    const why = topDriver
      ? `${topDriver.source}: ${topDriver.title}`
      : item.description || "Tracked across news, YouTube, Wikipedia, search, and discussion.";

    const polymarket =
      item.liveMarket?.question && typeof item.liveMarket.probability === "number"
        ? {
            source: item.liveMarket.source || "Polymarket",
            question: item.liveMarket.question,
            probability: Math.round(item.liveMarket.probability),
            volume24h: Number(item.liveMarket.volume24h || 0),
            url: item.liveMarket.url || null,
            matchType: item.liveMarket.matchType,
            updatedAt: item.liveMarket.updatedAt,
          }
        : null;

    const externalIds = item.externalIds || item.external_ids;
    const wikipediaArticle = item.wikipediaArticle || externalIds?.wikipedia_title;
    const wikidataQid = externalIds?.wikidata_qid;

    return {
      id: item.id,
      slug: item.slug || item.id,
      name: item.name || item.entityName || item.id,
      type,
      arena,
      rawArena: item.arena || "tech",
      role: tags.slice(0, 2).join(" · ") || type,
      description: item.description || "",
      hive,
      delta7d,
      sharePct: typeof item.hiveSharePct === "number" ? item.hiveSharePct : null,
      shareArenaPct: typeof item.hiveArenaSharePct === "number" ? item.hiveArenaSharePct : null,
      shareArenaDelta7d:
        typeof item.hiveArenaShareDelta7d === "number" ? item.hiveArenaShareDelta7d : null,
      shareHistory: Array.isArray(item.hiveArenaShareHistory)
        ? item.hiveArenaShareHistory
        : undefined,
      rank: typeof item.hiveRank === "number" ? item.hiveRank : idx + 1,
      rankArena: typeof item.hiveArenaRank === "number" ? item.hiveArenaRank : null,
      pillars,
      influence: { institutional: null, financial: null, media: null, cultural: null },
      facts,
      why,
      history,
      historySource: item.hiveHistorySource || item.hiveData?.historySource || "modelled",
      drivers,
      wikipediaArticle,
      wikipediaUrl: item.wikipediaUrl,
      wikidataQid,
      externalIds,
      aliases: item.aliases,
      tags,
      snapshotAt: item.hiveSnapshotAt || item.hiveData?.snapshotAt || null,
      updatedAt: item.hiveData?.updatedAt || null,
      polymarket,
    };
  });

  mapped.sort(
    (a, b) =>
      b.hive - a.hive ||
      (b.sharePct ?? 0) - (a.sharePct ?? 0) ||
      b.delta7d - a.delta7d ||
      a.name.localeCompare(b.name),
  );
  return mapped.map((e, i) => ({ ...e, rank: i + 1 }));
}

function buildEventsFromEntities(entities: Entity[]): ChangeEvent[] {
  const list: ChangeEvent[] = [];
  for (const entity of entities) {
    for (let i = 0; i < entity.drivers.length; i++) {
      const d = entity.drivers[i];
      if (!d?.title || !d?.url) continue;
      const kind: EventKind =
        d.pillar === "discussion"
          ? "Development"
          : d.pillar === "youtube"
            ? "Attention"
            : "Attention";
      list.push({
        id: `${entity.slug}-${i}-${d.publishedAt}`,
        date: d.publishedAt,
        kind,
        entity: entity.slug,
        title: d.title,
        detail: `${entity.name} · ${entity.arena} (${d.pillar} driver)`,
        source: d.source,
        url: d.url,
        delta: i === 0 ? entity.delta7d : null,
      });
    }
  }
  list.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  return list;
}

export function WiggleDataProvider({ children }: { children: ReactNode }) {
  const [entities, setEntities] = useState<Entity[]>(INITIAL_REAL_ENTITIES);
  const [loading, setLoading] = useState<boolean>(true);
  const [isLive, setIsLive] = useState<boolean>(false);
  const [snapshotAt, setSnapshotAt] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  const refresh = useCallback(() => {
    try {
      sessionStorage.removeItem("wr_live_hive_index_v6");
    } catch {
      // ignore storage errors
    }
    setNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);

    (async () => {
      let baseSignals: RawSignal[] = [];
      try {
        const dbEntities = await fetchActiveEntities();
        if (Array.isArray(dbEntities) && dbEntities.length > 0) {
          baseSignals = dbEntities;
        }
      } catch {
        // Fallback to curated seed entities
      }

      if (baseSignals.length === 0) {
        baseSignals = INITIAL_REAL_ENTITIES.map((e) => ({
          id: e.id,
          slug: e.slug,
          name: e.name,
          entityName: e.name,
          type: e.type === "Person" ? "person" : "company",
          arena: e.rawArena,
          description: e.description,
          tags: e.tags,
          aliases: e.aliases,
          wikipediaArticle: e.wikipediaArticle,
          wikipediaUrl: e.wikipediaUrl,
        }));
      }

      if (!alive) return;
      setEntities(toLiveEntities(baseSignals));

      try {
        const querySignals = baseSignals.map((s) => ({
          ...s,
          entityName: s.entityName || s.name || s.slug || s.id,
        }));
        const [hiveMap, marketOdds] = await Promise.all([
          hydrateSignalsWithHive(querySignals),
          hydrateSignalsWithMarketOdds(querySignals).catch(() => ({})),
        ]);
        if (!alive) return;
        const merged = mergeLiveSignalData(querySignals, {
          hive: hiveMap,
          marketOdds,
        }) as RawSignal[];
        const nextEntities = toLiveEntities(merged);
        setEntities(nextEntities);
        const hasHive = Object.keys(hiveMap || {}).length > 0;
        setIsLive(hasHive);
        const latest =
          nextEntities.find((e) => e.snapshotAt)?.snapshotAt ||
          nextEntities.find((e) => e.updatedAt)?.updatedAt ||
          null;
        setSnapshotAt(latest);
      } catch {
        if (alive) setIsLive(false);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [nonce]);

  const events = useMemo(() => buildEventsFromEntities(entities), [entities]);
  const snapshotLabel = useMemo(
    () => (loading && !isLive ? "Syncing live scores…" : formatSnapshotAge(snapshotAt)),
    [loading, isLive, snapshotAt],
  );

  const getEntity = useCallback(
    (slugOrId: string) => {
      const needle = String(slugOrId || "").toLowerCase();
      return entities.find((e) => e.slug.toLowerCase() === needle || e.id.toLowerCase() === needle);
    },
    [entities],
  );

  const value = useMemo(
    () => ({ entities, events, loading, isLive, snapshotLabel, getEntity, refresh }),
    [entities, events, loading, isLive, snapshotLabel, getEntity, refresh],
  );

  return <WiggleDataContext.Provider value={value}>{children}</WiggleDataContext.Provider>;
}

export function useWiggleData(): LiveState {
  const ctx = useContext(WiggleDataContext);
  if (!ctx) {
    return {
      entities: INITIAL_REAL_ENTITIES,
      events: [],
      loading: false,
      isLive: false,
      snapshotLabel: "Syncing live scores…",
      getEntity: (slugOrId: string) =>
        INITIAL_REAL_ENTITIES.find(
          (e) =>
            e.slug.toLowerCase() === slugOrId.toLowerCase() ||
            e.id.toLowerCase() === slugOrId.toLowerCase(),
        ),
      refresh: () => {},
    };
  }
  return ctx;
}
