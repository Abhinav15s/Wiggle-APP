import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "../WorkspaceLayout";
import { CURATED_ENTITIES } from "../utils/signals/entitiesSeedData";
import {
  fetchActiveEntities,
  submitQuickVote,
  fetchSignalsLeaderboard,
} from "../utils/signals/signalsService";
import {
  fetchAccountWatchlist,
  syncAccountWatchlist,
  saveAccountWatchlistItem,
  deleteAccountWatchlistItem,
} from "../utils/signals/quickCallService";
import {
  hydrateSignalsWithHive,
  hydrateSignalsWithQuotes,
  mergeLiveSignalData,
} from "../utils/signals/liveTelemetryHydrator";
import { ProposeTopicModal } from "./signals/ProposeTopicModal";
import { ReportModal } from "./signals/ReportModal";
import { ResolutionCriteriaModal } from "./signals/ResolutionCriteriaModal";
import { ScoringMethodologyModal } from "./signals/ScoringMethodologyModal";
import { FEATURE_FORECASTING } from "@/lib/featureFlags";
import SignalExplore from "./signals/SignalExplore";
import SignalWorkspace from "./signals/SignalWorkspace";
import HiveShareBreakdown from "./signals/HiveShareBreakdown";
import {
  ArenaTag,
  categoryNames,
  getPublicArenas,
  signalCategory,
  evidencePercent,
} from "./signals/SignalVisuals";
import useQuickCalls from "./signals/useQuickCalls";

const INITIAL_ENTITIES = CURATED_ENTITIES.map((e) => ({
  ...e,
  entityName: e.name,
  title: e.name,
  domain:
    e.arena === "culture"
      ? "attention"
      : e.arena === "politics"
        ? "politics"
        : e.arena === "macro"
          ? "business_macro"
          : e.arena === "crypto"
            ? "crypto"
            : "ai_tech",
  forecasterCount: 0,
  topForecasters: [],
}));

const ARENA_PARAM_BY_ID = {
  tech: "Tech & AI",
  politics: "Politics",
  culture: "Culture",
  macro: "Economics",
  crypto: "Crypto",
};

function normalizeArenaParam(raw) {
  if (!raw) return "all";
  const needle = String(raw).trim().toLowerCase();
  if (!needle || needle === "all") return "all";
  if (needle === "tech" || needle === "tech & ai" || needle === "ai_tech") return "tech";
  if (needle === "politics") return "politics";
  if (needle === "culture" || needle === "attention") return "culture";
  if (needle === "macro" || needle === "economics" || needle === "business" || needle === "business_macro") {
    return "macro";
  }
  if (needle === "crypto") return "crypto";
  return "all";
}

export default function SignalsView({ user, onOpenAuth, initialSignalId, initialArena }) {
  const [signals, setSignals] = useState(INITIAL_ENTITIES);
  const [preview, setPreview] = useState(true);
  const [selectedId, setSelectedId] = useState(initialSignalId || null);
  const [initialScrollMovers] = useState(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("view") === "movers";
  });
  const [view, setView] = useState(() => {
    if (typeof window === "undefined") return "attention";
    const param = new URLSearchParams(window.location.search).get("view");
    return param === "watchlist" ? "watchlist" : "attention";
  });
  const workspace = useWorkspace();
  const [localQuery, setLocalQuery] = useState("");
  const query = workspace?.searchQuery ?? localQuery;
  const setQuery = workspace?.setSearchQuery ?? setLocalQuery;
  const [category, setCategory] = useState(() => normalizeArenaParam(initialArena));
  const [sort, setSort] = useState("share");
  const [watchlist, setWatchlist] = useState([]);
  const [direction, setDirection] = useState("YES");
  const [, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [modal, setModal] = useState(() => {
    if (typeof window === "undefined") return null;
    const action = new URLSearchParams(window.location.search).get("action");
    return action && ["propose", "methodology"].includes(action) ? action : null;
  });
  const [, setLeaderboard] = useState([]);
  const [liveFeed, setLiveFeed] = useState({
    status: "syncing",
    updatedAt: null,
    snapshotAt: null,
  });
  const [reloadNonce, setReloadNonce] = useState(0);
  const quick = useQuickCalls({ user, signals, preview });

  const scrollToMovers = useCallback(() => {
    if (typeof document === "undefined") return;
    requestAnimationFrame(() => {
      const el = document.getElementById("movers");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }, []);

  useEffect(() => {
    workspace?.setWatchlistCount?.(watchlist.length);
  }, [watchlist.length, workspace]);

  useEffect(() => {
    if (selectedId) {
      workspace?.setActiveSection?.("entity");
    } else if (view === "watchlist") {
      workspace?.setActiveSection?.("watchlist");
    } else {
      workspace?.setActiveSection?.((prev) => (prev === "movers" ? "movers" : "leaderboard"));
    }
  }, [selectedId, view, workspace]);

  useEffect(() => {
    if (initialScrollMovers && !selectedId && liveFeed.status !== "syncing") {
      workspace?.setActiveSection?.("movers");
      scrollToMovers();
    }
  }, [initialScrollMovers, selectedId, liveFeed.status, scrollToMovers, workspace]);

  useEffect(() => {
    let alive = true;
    let guestIds = [];
    try {
      const entitySaved = JSON.parse(localStorage.getItem("wr_entity_watchlist") || "null");
      const legacySaved = JSON.parse(localStorage.getItem("wr_signals_watchlist") || "[]");
      if (Array.isArray(entitySaved)) guestIds = entitySaved;
      else if (Array.isArray(legacySaved)) guestIds = legacySaved;
    } catch {}

    if (!user?.id) {
      setWatchlist(guestIds);
      return () => {
        alive = false;
      };
    }

    (async () => {
      try {
        if (guestIds.length > 0) {
          await syncAccountWatchlist(guestIds, user.id);
          try {
            localStorage.removeItem("wr_entity_watchlist");
            localStorage.removeItem("wr_signals_watchlist");
          } catch {}
        }
        const remote = await fetchAccountWatchlist(user.id);
        if (alive) setWatchlist(remote);
      } catch {
        if (alive) setWatchlist(guestIds);
      }
    })();

    return () => {
      alive = false;
    };
  }, [user?.id]);

  useEffect(() => {
    let alive = true;
    setLiveFeed((prev) =>
      prev.status === "live" ? prev : { status: "syncing", updatedAt: null, snapshotAt: null },
    );

    const applyLiveFeeds = (baseSignals) => {
      const liveState = { quotes: null, hive: null };
      const commit = () => {
        if (!alive) return;
        const hiveValues = Object.values(liveState.hive || {});
        const hasHive = hiveValues.length > 0;
        const hasAny = Boolean(liveState.quotes) || hasHive;
        if (!hasAny) return;
        setSignals((prev) => mergeLiveSignalData(prev.length ? prev : baseSignals, liveState));
        if (hasHive) {
          const snapshotAt =
            hiveValues.find((item) => item?.snapshotAt)?.snapshotAt || null;
          const updatedAt =
            snapshotAt ||
            hiveValues.find((item) => item?.updatedAt)?.updatedAt ||
            new Date().toISOString();
          setLiveFeed({ status: "live", updatedAt, snapshotAt });
        }
      };

      Promise.allSettled([
        hydrateSignalsWithQuotes().then((quotes) => {
          liveState.quotes = quotes;
          commit();
        }),
        hydrateSignalsWithHive(baseSignals).then((hive) => {
          liveState.hive = hive;
          commit();
        }),
      ]).then(() => {
        if (!alive) return;
        setLiveFeed((prev) =>
          prev.status === "live"
            ? prev
            : { status: "error", updatedAt: null, snapshotAt: null },
        );
      });
    };

    fetchActiveEntities()
      .then((data) => {
        if (!alive) return;
        if (data.length) {
          setSignals((prev) => {
            if (prev.some((s) => typeof s.hiveScore === "number")) return prev;
            return data;
          });
          setPreview(false);
          applyLiveFeeds(data);
        } else {
          applyLiveFeeds(INITIAL_ENTITIES);
        }
      })
      .catch(() => {
        if (alive) applyLiveFeeds(INITIAL_ENTITIES);
      });

    if (FEATURE_FORECASTING) {
      fetchSignalsLeaderboard()
        .then((data) => {
          if (alive) setLeaderboard(data);
        })
        .catch(() => {});
    }

    return () => {
      alive = false;
    };
  }, [user?.id, reloadNonce]);

  const handleRetryLiveFeed = useCallback(() => {
    try {
      sessionStorage.removeItem("wr_live_hive_index_v6");
    } catch {}
    setLiveFeed({ status: "syncing", updatedAt: null, snapshotAt: null });
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    setSelectedId(initialSignalId || null);
  }, [initialSignalId]);

  useEffect(() => {
    if (initialArena !== undefined) {
      setCategory(normalizeArenaParam(initialArena));
    }
  }, [initialArena]);

  const updateCategory = useCallback((nextCat) => {
    setCategory((prev) => {
      const resolved = typeof nextCat === "function" ? nextCat(prev) : nextCat;
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        const arenaLabel = ARENA_PARAM_BY_ID[resolved];
        if (arenaLabel) {
          url.searchParams.set("arena", arenaLabel);
        } else {
          url.searchParams.delete("arena");
        }
        window.history.replaceState(window.history.state, "", url);
      }
      return resolved;
    });
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [selectedId]);

  useEffect(() => {
    const act = (event) => {
      const { type, view: nextView } = event.detail || {};
      if (type === "view" && nextView === "movers") {
        navigateSignal(null);
        setView("attention");
        workspace?.setActiveSection?.("movers");
        scrollToMovers();
      } else if (type === "view" && ["attention", "watchlist"].includes(nextView)) {
        workspace?.setActiveSection?.(nextView === "watchlist" ? "watchlist" : "leaderboard");
        changeView(nextView);
      } else if (type === "view" && nextView === "discover") {
        workspace?.setActiveSection?.("leaderboard");
        changeView("attention");
      } else if (type === "propose") {
        setModal("propose");
      } else if (type === "methodology") {
        setModal("methodology");
      } else if (type === "search") {
        setSelectedId((prev) => {
          if (prev && typeof window !== "undefined") {
            window.history.pushState(window.history.state, "", "/");
          }
          return null;
        });
        setView((prev) => (prev === "watchlist" ? "watchlist" : "attention"));
      }
    };
    window.addEventListener("wr-signals-action", act);
    return () => window.removeEventListener("wr-signals-action", act);
  });

  useEffect(() => {
    const sync = () => {
      const params = new URLSearchParams(window.location.search);
      if (params.has("arena")) {
        setCategory(normalizeArenaParam(params.get("arena")));
      } else {
        setCategory("all");
      }
      const entityMatch = window.location.pathname.match(/^\/entity\/([^/?#]+)/);
      if (entityMatch?.[1]) {
        try {
          setSelectedId(decodeURIComponent(entityMatch[1]));
        } catch {
          setSelectedId(entityMatch[1]);
        }
        return;
      }
      setSelectedId(params.get("signal"));
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("action")) {
      url.searchParams.delete("action");
      window.history.replaceState(window.history.state, "", url);
    }
  }, []);

  const publicArenas = useMemo(() => getPublicArenas(signals), [signals]);
  const selected = signals.find((s) => {
    if (!selectedId) return false;
    if (s.id === selectedId || s.slug === selectedId) return true;
    const needle = String(selectedId).toLowerCase();
    return s.id?.toLowerCase() === needle || s.slug?.toLowerCase() === needle;
  });
  const filtered = useMemo(
    () =>
      signals
        .filter(
          (s) =>
            (view !== "watchlist" || watchlist.includes(s.id)) &&
            (category === "all" || signalCategory(s) === category) &&
            `${s.title} ${s.entityName || ""} ${s.observableTicker || ""}`
              .toLowerCase()
              .includes(query.toLowerCase()),
        )
        .sort((a, b) => {
          if (sort === "hive") {
            return (
              (b.hiveScore ?? b.rawCrowdProbability ?? 0) -
              (a.hiveScore ?? a.rawCrowdProbability ?? 0)
            );
          }
          if (sort === "movers") {
            return (b.hiveDelta7d ?? 0) - (a.hiveDelta7d ?? 0);
          }
          return (
            (b.hiveSharePct ?? 0) - (a.hiveSharePct ?? 0) ||
            (b.hiveScore ?? b.rawCrowdProbability ?? 0) -
              (a.hiveScore ?? a.rawCrowdProbability ?? 0)
          );
        }),
    [signals, view, watchlist, category, query, sort],
  );

  function navigateSignal(idOrSlug) {
    if (typeof window !== "undefined") {
      if (idOrSlug) {
        const target = signals.find((s) => s.id === idOrSlug || s.slug === idOrSlug);
        const slug = target?.slug || idOrSlug;
        window.history.pushState(window.history.state, "", `/entity/${encodeURIComponent(slug)}`);
      } else {
        window.history.pushState(window.history.state, "", "/");
      }
    }
    setSelectedId(idOrSlug);
    setFeedback("");
    setDirection("YES");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function changeView(next) {
    navigateSignal(null);
    setView(next);
    setQuery("");
    updateCategory("all");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (next === "watchlist") {
        url.searchParams.set("view", "watchlist");
      } else {
        url.searchParams.delete("view");
      }
      window.history.replaceState(window.history.state, "", url);
    }
  }

  function toggleSave(id) {
    const removing = watchlist.includes(id);
    const next = removing ? watchlist.filter((x) => x !== id) : [...watchlist, id];
    setWatchlist(next);
    if (user?.id) {
      const op = removing
        ? deleteAccountWatchlistItem(id, user.id)
        : saveAccountWatchlistItem(id, user.id);
      op.catch(() => {});
    } else {
      try {
        localStorage.setItem("wr_entity_watchlist", JSON.stringify(next));
      } catch {}
    }
  }

  async function recordCall() {
    if (!user) {
      onOpenAuth?.("login");
      return;
    }
    if (!selected) return;
    setBusy(true);
    setFeedback("");
    try {
      const forecast = await submitQuickVote(
        selected,
        selected.domain === "attention" ? (direction === "YES" ? "HIGHER" : "LOWER") : direction,
        user,
      );
      setSignals((prev) =>
        prev.map((s) => (s.id === selected.id ? { ...s, userForecast: forecast } : s)),
      );
      setFeedback("Your call has been recorded.");
    } catch (e) {
      setFeedback(
        preview
          ? "This prediction is a source preview. Calls can be saved once it is published."
          : e.message || "Your call could not be saved. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  void recordCall;

  async function share() {
    if (!selected) return;
    try {
      const slug = selected.slug || selected.id;
      await navigator.clipboard.writeText(
        `${window.location.origin}/entity/${encodeURIComponent(slug)}`,
      );
      setFeedback("Entity link copied.");
    } catch {
      setFeedback("Copy the entity address from your browser.");
    }
  }

  function download() {
    if (!selected) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            title: selected.title,
            evidence: evidencePercent(selected),
            hive: selected.hiveScore ?? selected.rawCrowdProbability,
            hiveDelta7d: selected.hiveDelta7d ?? null,
            hiveSharePct: selected.hiveSharePct ?? null,
            hiveHistory: selected.hiveData?.history || [],
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selected.slug || selected.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const hasHydratedHive = useMemo(
    () => signals.some((s) => typeof s.hiveScore === "number"),
    [signals],
  );
  const isInitialLoading = liveFeed.status === "syncing" && !hasHydratedHive;

  return (
    <div className="forecast-app">
      {selected && (
        <div className="border-b bg-card/60">
          <nav
            aria-label="Breadcrumb"
            className="mx-auto max-w-7xl px-4 sm:px-6 flex items-center gap-1.5 py-2 text-xs text-muted-foreground min-w-0"
          >
          <button
            type="button"
            onClick={() => navigateSignal(null)}
            className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-8 rounded-[4px] px-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-card transition-colors cursor-pointer"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            <span>{view === "watchlist" ? "Watchlist" : "Leaderboard"}</span>
          </button>
          <span aria-hidden="true" className="text-border">
            /
          </span>
          <button
            type="button"
            onClick={() => {
              const cat = signalCategory(selected);
              navigateSignal(null);
              setView("attention");
              updateCategory(cat);
            }}
            className="inline-flex items-center min-h-11 sm:min-h-8 rounded-[4px] px-2 hover:bg-card transition-colors cursor-pointer"
          >
            <ArenaTag arena={signalCategory(selected)} />
          </button>
          <span aria-hidden="true" className="hidden sm:inline text-border">
            /
          </span>
          <span className="hidden sm:inline text-xs font-medium text-foreground truncate max-w-[240px]">
            {selected.entityName || selected.observableTicker}
          </span>
          </nav>
        </div>
      )}

      {!selected && view === "watchlist" && (
        <div className="border-b bg-card/60">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 flex items-center justify-between gap-3 py-2.5">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {["all", "tech", "politics", "culture", "macro", "crypto"]
              .filter((id) => id === "all" || publicArenas.size === 0 || publicArenas.has(id))
              .map((id) => {
                const isCatActive = category === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isCatActive}
                    onClick={() => setCategory(id)}
                    className={`shrink-0 min-h-11 sm:min-h-8 px-3 text-xs border-b-2 transition-colors cursor-pointer ${
                      isCatActive
                        ? "border-primary text-foreground font-semibold"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {categoryNames[id]}
                  </button>
                );
              })}
          </div>
          <label className="forecast-sort flex items-center gap-1.5 rounded-[4px] border border-border bg-card px-2.5 min-h-11 sm:min-h-8 text-muted-foreground shrink-0 cursor-pointer">
            <SlidersHorizontal aria-hidden="true" className="size-3.5 shrink-0" />
            <select
              aria-label="Sort watchlist"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="text-xs bg-transparent text-foreground pr-1 outline-none cursor-pointer"
            >
              <option value="share" className="bg-card text-foreground">
                Attention Share
              </option>
              <option value="hive" className="bg-card text-foreground">
                Hive score
              </option>
              <option value="movers" className="bg-card text-foreground">
                7d change
              </option>
            </select>
          </label>
          </div>
        </div>
      )}

      {FEATURE_FORECASTING && quick.notice && (
        <div role="status" className="quick-call-notice">
          <p>{quick.notice}</p>
          {user && (
            <Button variant="link" size="sm" onClick={quick.retrySave}>
              Retry saving
            </Button>
          )}
        </div>
      )}

      {selected ? (
        <SignalWorkspace
          key={selected.id}
          signal={selected}
          signals={signals}
          onSelectSignal={(s) => navigateSignal(s.id)}
          saved={watchlist.includes(selected.id)}
          onSave={toggleSave}
          onMethodology={() => setModal("methodology")}
          onReport={() => setModal("report")}
          onShare={share}
          onDownload={download}
          feedback={feedback}
          preview={preview}
        />
      ) : view === "attention" ? (
        <HiveShareBreakdown
          signals={signals}
          publicArenas={publicArenas}
          category={category}
          onSelectCategory={updateCategory}
          query={query}
          onClearQuery={() => setQuery("")}
          watchlist={watchlist}
          onSave={toggleSave}
          onSelectSignal={(s) => navigateSignal(s.id)}
          isLoading={isInitialLoading}
          liveFeed={liveFeed}
          hasHydratedHive={hasHydratedHive}
          onRetryLiveFeed={handleRetryLiveFeed}
        />
      ) : (
        <SignalExplore
          signals={signals}
          filtered={filtered}
          watchlist={watchlist}
          query={query}
          setQuery={setQuery}
          category={category}
          setCategory={updateCategory}
          sort={sort}
          setSort={setSort}
          view={view}
          onChoose={(s) => navigateSignal(s.id)}
          onSave={toggleSave}
          onView={changeView}
        />
      )}

      <ProposeTopicModal
        isOpen={modal === "propose"}
        onClose={() => setModal(null)}
        user={user}
        onOpenAuth={onOpenAuth}
        onTopicCreated={(_topic, newSignals) => {
          if (newSignals?.length) setSignals((prev) => [...newSignals, ...prev]);
        }}
        onSelectSignal={(id) => {
          navigateSignal(id);
          setModal(null);
        }}
      />
      {selected && (
        <>
          <ReportModal
            isOpen={modal === "report"}
            onClose={() => setModal(null)}
            signal={selected}
            user={user}
          />
          {FEATURE_FORECASTING && (
            <ResolutionCriteriaModal
              isOpen={modal === "rules"}
              onClose={() => setModal(null)}
              signal={selected}
            />
          )}
        </>
      )}
      <ScoringMethodologyModal
        isOpen={modal === "methodology"}
        onClose={() => setModal(null)}
        signal={selected || signals[0]}
      />
    </div>
  );
}
