import React, { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  SlidersHorizontal,
  ArrowLeft,
  BarChart3,
} from "lucide-react";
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
  EntityBadge,
  categoryNames,
  getPublicArenas,
  signalCategory,
  evidencePercent,
  hiveScoreValue,
  pluralize,
  useScrollFade,
} from "./signals/SignalVisuals";
import useQuickCalls from "./signals/useQuickCalls";
import { callLabels } from "../utils/signals/quickCallRules";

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

export default function SignalsView({ user, onOpenAuth, initialSignalId }) {
  const [signals, setSignals] = useState(INITIAL_ENTITIES);
  const [preview, setPreview] = useState(true);
  const [selectedId, setSelectedId] = useState(initialSignalId || null);
  const [view, setView] = useState(() => {
    if (typeof window === "undefined") return "attention";
    const param = new URLSearchParams(window.location.search).get("view");
    return param && ["attention", "watchlist"].includes(param) ? param : "attention";
  });
  const workspace = useWorkspace();
  const [localQuery, setLocalQuery] = useState("");
  const query = workspace?.searchQuery ?? localQuery;
  const setQuery = workspace?.setSearchQuery ?? setLocalQuery;
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("featured");
  const [watchlist, setWatchlist] = useState([]);
  const [direction, setDirection] = useState("YES");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [modal, setModal] = useState(() => {
    if (typeof window === "undefined") return null;
    const action = new URLSearchParams(window.location.search).get("action");
    return action && ["propose", "methodology"].includes(action) ? action : null;
  });
  const [leaderboard, setLeaderboard] = useState([]);
  const [liveFeed, setLiveFeed] = useState({ status: "syncing", updatedAt: null });
  const quick = useQuickCalls({ user, signals, preview });
  const [claimDismissed, setClaimDismissed] = useState(false);
  const navScrollRef = useScrollFade();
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
    const applyLiveFeeds = (baseSignals) => {
      const liveState = { quotes: null, hive: null };
      const commit = () => {
        if (!alive) return;
        const hasAny = Boolean(liveState.quotes) || Object.keys(liveState.hive || {}).length > 0;
        if (!hasAny) return;
        setSignals((prev) => mergeLiveSignalData(prev.length ? prev : baseSignals, liveState));
        const snapshotAt =
          Object.values(liveState.hive || {}).find((item) => item?.snapshotAt)?.snapshotAt || null;
        setLiveFeed({ status: "live", updatedAt: snapshotAt });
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
          prev.status === "live" ? prev : { status: "idle", updatedAt: null },
        );
      });
    };

    fetchActiveEntities()
      .then((data) => {
        if (!alive) return;
        if (data.length) {
          setSignals(data);
          setPreview(false);
          applyLiveFeeds(data);
        } else {
          applyLiveFeeds(INITIAL_ENTITIES);
        }
      })
      .catch(() => {
        if (alive) applyLiveFeeds(INITIAL_ENTITIES);
      });
    fetchSignalsLeaderboard()
      .then((data) => {
        if (alive) setLeaderboard(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user?.id]);
  useEffect(() => {
    setSelectedId(initialSignalId || null);
  }, [initialSignalId]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [selectedId]);
  useEffect(() => {
    const act = (event) => {
      const { type, view: nextView } = event.detail || {};
      if (type === "view" && ["attention", "watchlist"].includes(nextView)) changeView(nextView);
      else if (type === "view" && nextView === "discover") changeView("attention");
      else if (type === "propose") setModal("propose");
      else if (type === "methodology") setModal("methodology");
      else if (type === "search") {
        setSelectedId(null);
        setView((prev) => (prev === "watchlist" ? "watchlist" : "attention"));
      }
    };
    window.addEventListener("wr-signals-action", act);
    return () => window.removeEventListener("wr-signals-action", act);
  }, []);
  useEffect(() => {
    const sync = () => {
      const entityMatch = window.location.pathname.match(/^\/entity\/([^/?#]+)/);
      if (entityMatch?.[1]) {
        try {
          setSelectedId(decodeURIComponent(entityMatch[1]));
        } catch {
          setSelectedId(entityMatch[1]);
        }
        return;
      }
      setSelectedId(new URLSearchParams(window.location.search).get("signal"));
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("view") || url.searchParams.has("action")) {
      url.searchParams.delete("view");
      url.searchParams.delete("action");
      window.history.replaceState(window.history.state, "", url);
    }
  }, []);
  const publicArenas = useMemo(() => getPublicArenas(signals), [signals]);
  const publicSignals = useMemo(
    () =>
      publicArenas.size > 0
        ? signals.filter((s) => publicArenas.has(signalCategory(s)))
        : signals,
    [signals, publicArenas],
  );
  const selected = signals.find((s) => {
    if (!selectedId) return false;
    if (s.id === selectedId || s.slug === selectedId) return true;
    const needle = String(selectedId).toLowerCase();
    return s.id?.toLowerCase() === needle || s.slug?.toLowerCase() === needle;
  });
  const filtered = useMemo(
    () =>
      publicSignals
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
          if (sort === "share") {
            return (b.hiveSharePct ?? 0) - (a.hiveSharePct ?? 0);
          }
          if (sort === "movers") {
            return (b.hiveDelta7d ?? 0) - (a.hiveDelta7d ?? 0);
          }
          const FEATURED_PRIORITY = {
            "sig-us-funding-cr-2026": 0,
            "sig-gta6-nov-2026": 1,
            "sig-ukraine-security-guarantees-2027": 2,
          };
          const aPin = FEATURED_PRIORITY[a.id];
          const bPin = FEATURED_PRIORITY[b.id];
          if (aPin !== undefined && bPin !== undefined) return aPin - bPin;
          if (aPin !== undefined) return -1;
          if (bPin !== undefined) return 1;
          const DOMAIN_ORDER = { politics: 0, culture: 1, macro: 2, tech: 3, crypto: 4 };
          return (DOMAIN_ORDER[signalCategory(a)] ?? 5) - (DOMAIN_ORDER[signalCategory(b)] ?? 5);
        }),
    [publicSignals, view, watchlist, category, query, sort],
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
    setCategory("all");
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
  return (
    <div className="forecast-app">
      <nav className="forecast-main-nav" aria-label="Signals navigation and filters">
        <div
          ref={navScrollRef}
          className="forecast-nav-list scroll-fade-x flex items-center gap-1 sm:gap-1.5 min-w-0"
        >
          {[
            ["attention", "Mindshare", BarChart3],
            ["watchlist", "Watchlist", Bookmark],
          ].map(([id, label, Icon]) => {
            const isActive = view === id && !selected;
            return (
              <Button
                key={id}
                variant="ghost"
                aria-current={isActive ? "page" : undefined}
                className={`forecast-nav-button ${isActive ? "is-active" : ""}`}
                onClick={() => changeView(id)}
              >
                <Icon className="forecast-nav-icon size-4" />
                <span>{label}</span>
                {id === "watchlist" && watchlist.length > 0 && (
                  <span className="ml-0.5 rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary leading-none tabular-nums">
                    {watchlist.length}
                  </span>
                )}
              </Button>
            );
          })}

          {selected ? (
            <>
              <span className="h-4 w-px bg-border mx-1.5 sm:mx-2.5 shrink-0" aria-hidden="true" />
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateSignal(null)}
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-card/80 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>{view === "watchlist" ? "Watchlist" : "Mindshare"}</span>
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
                    setCategory(cat);
                  }}
                  className="rounded-md px-1.5 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  {categoryNames[signalCategory(selected)]}
                </button>
                <span aria-hidden="true" className="hidden sm:inline text-border">
                  /
                </span>
                <span className="hidden sm:inline text-xs font-medium text-foreground/90 truncate max-w-[200px]">
                  {selected.entityName || selected.observableTicker}
                </span>
              </div>
            </>
          ) : (
            <>
              <span className="h-4 w-px bg-border mx-1 sm:mx-2 shrink-0" aria-hidden="true" />
              <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Arenas">
                {Object.entries(categoryNames)
                  .filter(([id]) => id === "all" || publicArenas.size === 0 || publicArenas.has(id))
                  .map(([id, label]) => {
                    const isCatActive = category === id;
                    return (
                      <Button
                        key={id}
                        variant="ghost"
                        size="sm"
                        aria-pressed={isCatActive}
                        className={`shrink-0 h-7 rounded-full px-3 text-xs transition-colors ${
                          isCatActive
                            ? "bg-primary/15 text-primary border border-primary/35 font-medium hover:bg-primary/20"
                            : "text-muted-foreground hover:text-foreground hover:bg-card/70"
                        }`}
                        onClick={(e) => {
                          setCategory(id);
                          e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
                        }}
                      >
                        {id === "all" ? "All arenas" : label}
                      </Button>
                    );
                  })}
              </div>
            </>
          )}
        </div>

        {!selected && view === "watchlist" && (
          <label className="forecast-sort flex items-center gap-1.5 rounded-md border border-border/75 bg-card/55 px-2.5 h-8 text-muted-foreground hover:border-border transition-colors shrink-0 cursor-pointer">
            <SlidersHorizontal className="size-3.5 shrink-0" />
            <select
              aria-label="Sort topics"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="text-xs bg-transparent text-foreground pr-1 outline-none cursor-pointer"
            >
              <option value="featured" className="bg-card text-foreground">
                Featured
              </option>
              <option value="hive" className="bg-card text-foreground">
                Highest Hive
              </option>
              <option value="share" className="bg-card text-foreground">
                Highest share
              </option>
              <option value="movers" className="bg-card text-foreground">
                7D risers
              </option>
            </select>
          </label>
        )}

        {!selected && view === "attention" && (
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border/75 bg-card/55 text-[11px] font-mono text-muted-foreground shrink-0">
            <span
              className={`size-1.5 rounded-full ${
                liveFeed.status === "live" ? "bg-signal-positive" : "bg-signal-attention"
              }`}
            />
            {liveFeed.status === "live" ? "Hive live" : "Hive index"} · {publicSignals.length}{" "}
            entities
          </span>
        )}
      </nav>
      {quick.notice && (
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
          signals={publicSignals}
          onSelectSignal={(s) => navigateSignal(s.id)}
          saved={watchlist.includes(selected.id)}
          onSave={toggleSave}
          onMethodology={() => setModal("methodology")}
          onReport={() => setModal("report")}
          onShare={share}
          onDownload={download}
          preview={preview}
        />
      ) : view === "attention" ? (
        <HiveShareBreakdown
          signals={publicSignals}
          category={category}
          onSelectCategory={(cat) => setCategory(cat)}
          query={query}
          onClearQuery={() => setQuery("")}
          watchlist={watchlist}
          onSave={toggleSave}
          onSelectSignal={(s) => navigateSignal(s.id)}
        />
      ) : (
        <SignalExplore
          signals={publicSignals}
          filtered={filtered}
          watchlist={watchlist}
          query={query}
          setQuery={setQuery}
          category={category}
          setCategory={setCategory}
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
