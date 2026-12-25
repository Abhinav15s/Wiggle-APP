import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { INITIAL_REAL_ENTITIES, type ChangeEvent, type Entity } from "@/data/wiggle";
import { buildMockBootstrap } from "@/data/mock-data";

// Flip to false when ready to switch back to live /api/public/bootstrap data.
const USE_MOCK_DATA = true;

interface LiveState {
  entities: Entity[];
  events: ChangeEvent[];
  loading: boolean;
  isLive: boolean;
  snapshotAt: string | null;
  snapshotLabel: string;
  getEntity: (slugOrId: string) => Entity | undefined;
  refresh: () => void;
}

interface BootstrapResponse {
  entities?: Entity[];
  events?: ChangeEvent[];
  isLive?: boolean;
  snapshotAt?: string | null;
}

const BOOTSTRAP_STORAGE_KEY = "wr_bootstrap_v1";
const BOOTSTRAP_CACHE_TTL_MS = 60 * 1000;

const WiggleDataContext = createContext<LiveState | null>(null);

function formatSnapshotAge(iso: string | null): string {
  if (!iso) return "Live telemetry";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "Live telemetry";
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMin < 2) return "Updated just now";
  if (diffMin < 60) return `Updated ${diffMin}m ago`;
  const hrs = Math.round(diffMin / 60);
  if (hrs < 24) return `Updated ${hrs}h ago`;
  return `Updated ${Math.round(hrs / 24)}d ago`;
}

function readCachedBootstrap(): BootstrapResponse | null {
  if (typeof window === "undefined" || !window.sessionStorage) return null;
  try {
    const raw = window.sessionStorage.getItem(BOOTSTRAP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { timestamp?: number; data?: BootstrapResponse };
    if (
      parsed?.timestamp &&
      Date.now() - parsed.timestamp < BOOTSTRAP_CACHE_TTL_MS &&
      Array.isArray(parsed.data?.entities) &&
      parsed.data.entities.length > 0
    ) {
      return parsed.data;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function WiggleDataProvider({ children }: { children: ReactNode }) {
  const initialMock = useMemo(() => (USE_MOCK_DATA ? buildMockBootstrap() : null), []);
  const [entities, setEntities] = useState<Entity[]>(
    () => initialMock?.entities ?? INITIAL_REAL_ENTITIES,
  );
  const [events, setEvents] = useState<ChangeEvent[]>(() => initialMock?.events ?? []);
  const [loading, setLoading] = useState<boolean>(() => !USE_MOCK_DATA);
  const [isLive, setIsLive] = useState<boolean>(() => USE_MOCK_DATA);
  const [snapshotAt, setSnapshotAt] = useState<string | null>(
    () => initialMock?.snapshotAt ?? null,
  );
  const [nonce, setNonce] = useState(0);

  const refresh = useCallback(() => {
    if (USE_MOCK_DATA) {
      const next = buildMockBootstrap();
      setEntities(next.entities);
      setEvents(next.events);
      setSnapshotAt(next.snapshotAt);
      setLoading(false);
      return;
    }
    try {
      sessionStorage.removeItem(BOOTSTRAP_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (USE_MOCK_DATA) return;
    let alive = true;
    const force = nonce > 0;

    if (!force) {
      const cached = readCachedBootstrap();
      if (cached?.entities?.length) {
        setEntities(cached.entities);
        setEvents(Array.isArray(cached.events) ? cached.events : []);
        setIsLive(Boolean(cached.isLive));
        setSnapshotAt(cached.snapshotAt ?? null);
        setLoading(false);
        return () => {
          alive = false;
        };
      }
    }

    setLoading(true);
    fetch(force ? "/api/public/bootstrap?refresh=1" : "/api/public/bootstrap", {
      headers: { Accept: "application/json" },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as BootstrapResponse;
      })
      .then((payload) => {
        if (!alive) return;
        if (Array.isArray(payload.entities) && payload.entities.length > 0) {
          setEntities(payload.entities);
          setEvents(Array.isArray(payload.events) ? payload.events : []);
          setIsLive(Boolean(payload.isLive));
          setSnapshotAt(payload.snapshotAt ?? null);
          try {
            sessionStorage.setItem(
              BOOTSTRAP_STORAGE_KEY,
              JSON.stringify({ timestamp: Date.now(), data: payload }),
            );
          } catch {
            // ignore quota errors
          }
        }
      })
      .catch(() => {
        if (alive) setIsLive(false);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [nonce]);

  const snapshotLabel = useMemo(
    () => (loading && !isLive ? "Syncing live scores…" : formatSnapshotAge(snapshotAt)),
    [loading, isLive, snapshotAt],
  );

  const getEntity = useCallback(
    (slugOrId: string) => {
      const needle = String(slugOrId || "").toLowerCase();
      return entities.find(
        (e) =>
          e.slug.toLowerCase() === needle ||
          e.id.toLowerCase() === needle ||
          e.externalIds?.legacy_slug?.toLowerCase() === needle,
      );
    },
    [entities],
  );

  const value = useMemo<LiveState>(
    () => ({
      entities,
      events,
      loading,
      isLive,
      snapshotAt,
      snapshotLabel,
      getEntity,
      refresh,
    }),
    [entities, events, loading, isLive, snapshotAt, snapshotLabel, getEntity, refresh],
  );

  return <WiggleDataContext.Provider value={value}>{children}</WiggleDataContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWiggleData(): LiveState {
  const ctx = useContext(WiggleDataContext);
  if (!ctx) {
    throw new Error("useWiggleData must be used inside WiggleDataProvider");
  }
  return ctx;
}
