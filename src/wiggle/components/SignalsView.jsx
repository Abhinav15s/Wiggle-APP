import React, { useEffect, useMemo, useState } from "react";
import {
  Compass,
  Bookmark,
  Target,
  SlidersHorizontal,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Trophy,
  BarChart3,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "../WorkspaceLayout";
import { CURATED_SIGNALS } from "../utils/signals/signalsSeedData";
import {
  fetchObservableSignals,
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
import SignalExplore from "./signals/SignalExplore";
import SignalWorkspace from "./signals/SignalWorkspace";
import HiveShareBreakdown from "./signals/HiveShareBreakdown";
import {
  EntityBadge,
  categoryNames,
  signalCategory,
  evidencePercent,
  hiveScoreValue,
  pluralize,
  useScrollFade,
} from "./signals/SignalVisuals";
import useQuickCalls from "./signals/useQuickCalls";
import { callLabels } from "../utils/signals/quickCallRules";

export default function SignalsView({ user, onOpenAuth, initialSignalId }) {
  const [signals, setSignals] = useState(() =>
    CURATED_SIGNALS.map((s) => ({ ...s, forecasterCount: 0, topForecasters: [] })),
  );
  const [preview, setPreview] = useState(true);
  const [selectedId, setSelectedId] = useState(initialSignalId || null);
  const [view, setView] = useState(() => {
    if (typeof window === "undefined") return "discover";
    const param = new URLSearchParams(window.location.search).get("view");
    return param && ["discover", "attention", "watchlist", "record"].includes(param)
      ? param
      : "discover";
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
      const saved = JSON.parse(localStorage.getItem("wr_signals_watchlist") || "[]");
      if (Array.isArray(saved)) guestIds = saved;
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
        setLiveFeed({ status: "live", updatedAt: new Date().toISOString() });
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

    fetchObservableSignals(user?.id)
      .then((data) => {
        if (!alive) return;
        if (data.length) {
          setSignals(data);
          setPreview(false);
          applyLiveFeeds(data);
        } else {
          applyLiveFeeds(CURATED_SIGNALS);
        }
      })
      .catch(() => {
        if (alive) applyLiveFeeds(CURATED_SIGNALS);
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
      if (type === "view" && ["discover", "attention", "watchlist", "record"].includes(nextView))
        changeView(nextView);
      else if (type === "propose") setModal("propose");
      else if (type === "methodology") setModal("methodology");
      else if (type === "search") {
        setSelectedId(null);
        setView((prev) => (prev === "record" ? "discover" : prev));
      }
    };
    window.addEventListener("wr-signals-action", act);
    return () => window.removeEventListener("wr-signals-action", act);
  }, []);
  useEffect(() => {
    const sync = () => setSelectedId(new URLSearchParams(window.location.search).get("signal"));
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
  const selected = signals.find((s) => s.id === selectedId);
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
          if (sort === "evidence") {
            return evidencePercent(b) - evidencePercent(a);
          }
          if (sort === "gap") {
            return (
              Math.abs((b.hiveScore ?? b.rawCrowdProbability ?? 0) - evidencePercent(b)) -
              Math.abs((a.hiveScore ?? a.rawCrowdProbability ?? 0) - evidencePercent(a))
            );
          }
          if (sort === "closing") {
            return new Date(a.closesAt) - new Date(b.closesAt);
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
    [signals, view, watchlist, category, query, sort],
  );
  function navigateSignal(id) {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("signal", id);
    else url.searchParams.delete("signal");
    window.history.pushState(window.history.state, "", url);
    setSelectedId(id);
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
        localStorage.setItem("wr_signals_watchlist", JSON.stringify(next));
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
      await navigator.clipboard.writeText(
        `${window.location.origin}/?signal=${encodeURIComponent(selected.id)}`,
      );
      setFeedback("Prediction link copied.");
    } catch {
      setFeedback("Copy the prediction address from your browser.");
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
            ["discover", "Discover", Compass],
            ["attention", "Attention", BarChart3],
            ["watchlist", "Watchlist", Bookmark],
            ["record", "Track record", Target],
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
                <span className={id === "record" ? "forecast-nav-label-full" : ""}>{label}</span>
                {id === "record" && <span className="forecast-nav-label-short">Record</span>}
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
                  <span>All signals</span>
                </button>
                <span aria-hidden="true" className="text-border">
                  /
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const cat = signalCategory(selected);
                    navigateSignal(null);
                    setView("discover");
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
          ) : (view === "discover" || view === "watchlist") ? (
            <>
              <span className="h-4 w-px bg-border mx-1 sm:mx-2 shrink-0" aria-hidden="true" />
              <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Categories">
                {Object.entries(categoryNames).map(([id, label]) => {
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
                      {label}
                    </Button>
                  );
                })}
              </div>
            </>
          ) : null}
        </div>

        {!selected && (view === "discover" || view === "watchlist") && (
          <label className="forecast-sort flex items-center gap-1.5 rounded-md border border-border/75 bg-card/55 px-2.5 h-8 text-muted-foreground hover:border-border transition-colors shrink-0 cursor-pointer">
            <SlidersHorizontal className="size-3.5 shrink-0" />
            <select
              aria-label="Sort signals"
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
              <option value="evidence" className="bg-card text-foreground">
                Highest evidence
              </option>
              <option value="gap" className="bg-card text-foreground">
                Largest gap
              </option>
              <option value="closing" className="bg-card text-foreground">
                Closing soon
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
            {liveFeed.status === "live" ? "Hive live" : "Hive index"} · {signals.length} entities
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
      {!user && quick.calls.length >= 2 && !claimDismissed && (
        <section className="quick-call-claim" aria-label="Save your calls">
          <div>
            <strong>
              {pluralize(quick.calls.length, preview ? "practice pick" : "call")} saved in this
              browser.
            </strong>
            <p>
              {preview
                ? "Practice picks stay here. Your profile keeps future published calls."
                : "Keep your published calls with your profile when you sign in."}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button size="sm" onClick={() => onOpenAuth?.("signup")}>
              {preview ? "Create my profile" : "Save my calls"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setClaimDismissed(true)}>
              Not now
            </Button>
          </div>
        </section>
      )}
      {selected ? (
        <SignalWorkspace
          key={selected.id}
          signal={selected}
          onBack={() => navigateSignal(null)}
          saved={watchlist.includes(selected.id)}
          onSave={toggleSave}
          direction={direction}
          setDirection={setDirection}
          busy={busy}
          onCall={recordCall}
          feedback={feedback}
          user={user}
          onRules={() => setModal("rules")}
          onMethodology={() => setModal("methodology")}
          onReport={() => setModal("report")}
          onShare={share}
          onDownload={download}
          preview={preview}
          quick={quick}
          liveFeed={liveFeed}
        />
      ) : view === "attention" ? (
        <HiveShareBreakdown
          signals={signals}
          onSelectCategory={(cat) => {
            setView("discover");
            setCategory(cat);
            setQuery("");
          }}
          onSelectSignal={(s) => navigateSignal(s.id)}
        />
      ) : view === "record" ? (
        <section className="forecast-record py-6 sm:py-8 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="forecast-eyebrow mb-1.5">MEASURED AGAINST REALITY</p>
              <h1 className="forecast-page-title">Track record</h1>
              <p className="text-xs sm:text-[13px] text-muted-foreground mt-2 max-w-2xl leading-relaxed">
                Timestamped directional calls and Brier-graded forecasts measured against verifiable
                real-world outcomes.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setModal("methodology")}
            >
              <ShieldCheck className="size-3.5" />
              Scoring methodology
            </Button>
          </div>

          {(() => {
            const activeQuickCalls = quick.calls.filter((c) =>
              signals.some((s) => s.id === c.signalId),
            );
            const likelyCount = activeQuickCalls.filter(
              (c) => c.direction === "underestimated",
            ).length;
            const unlikelyCount = activeQuickCalls.filter(
              (c) => c.direction === "overhyped",
            ).length;
            const scoredSignals = signals.filter((s) => s.userForecast);

            return (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-[10px] border border-border/80 bg-card/50 p-4">
                    <span className="text-xs text-muted-foreground">Quick calls recorded</span>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                      <strong className="font-display text-2xl font-semibold text-foreground leading-none">
                        {activeQuickCalls.length}
                      </strong>
                      <span className="text-[11px] font-mono text-muted-foreground">
                        {likelyCount} Likely · {unlikelyCount} Unlikely
                      </span>
                    </div>
                  </div>

                  <div className="rounded-[10px] border border-border/80 bg-card/50 p-4">
                    <span className="text-xs text-muted-foreground">Scored Brier forecasts</span>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                      <strong className="font-display text-2xl font-semibold text-foreground leading-none">
                        {user ? scoredSignals.length : "—"}
                      </strong>
                      <span className="text-[11px] font-mono text-muted-foreground">
                        {user ? `Across ${signals.length} signals` : "Account required"}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-[10px] border border-border/80 bg-card/50 p-4">
                    <span className="text-xs text-muted-foreground">Calibration metric</span>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                      <strong className="font-display text-lg font-semibold text-primary leading-none">
                        Brier score
                      </strong>
                      <span className="text-[11px] font-mono text-muted-foreground">
                        0.000 = perfect
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
                  <div className="space-y-5">
                    {/* Quick Calls Panel */}
                    <div className="rounded-[10px] border border-border/80 bg-card/45 p-5">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h2 className="font-display text-lg font-semibold">Your quick calls</h2>
                        <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
                          {pluralize(activeQuickCalls.length, "call")}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mb-4">
                        Fast directional takes comparing online momentum against verified evidence.
                      </p>

                      {activeQuickCalls.length > 0 ? (
                        <div className="divide-y divide-border/60 border-t border-border/60">
                          {activeQuickCalls.map((c) => {
                            const matched = signals.find((s) => s.id === c.signalId);
                            const isLikely = c.direction === "underestimated";
                            return (
                              <div
                                key={`${c.signalId}-${c.ownerId || "account"}`}
                                className="py-3.5 flex items-center justify-between gap-4"
                              >
                                <button
                                  type="button"
                                  onClick={() => navigateSignal(c.signalId)}
                                  className="min-w-0 text-left group cursor-pointer"
                                >
                                  {matched && (
                                    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground mb-1">
                                      <EntityBadge signal={matched} className="size-4 text-[9px]" />
                                      <span className="font-medium text-foreground/80">
                                        {matched.entityName || matched.observableTicker}
                                      </span>
                                      <span>· {evidencePercent(matched)}% evidence</span>
                                      <span>· {hiveScoreValue(matched)}/100 Hive</span>
                                    </span>
                                  )}
                                  <span className="block text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                                    {matched?.title || c.title}
                                  </span>
                                </button>

                                <div className="shrink-0 text-right">
                                  <span
                                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                                      isLikely
                                        ? "border-signal-positive/35 bg-signal-positive/10 text-signal-positive"
                                        : "border-signal-attention/35 bg-signal-attention/10 text-signal-attention"
                                    }`}
                                  >
                                    {callLabels[c.direction]}
                                  </span>
                                  <p className="text-[10.5px] text-muted-foreground mt-1">
                                    {c.preview
                                      ? "Browser practice"
                                      : c.synced
                                        ? c.status === "resolved"
                                          ? "Resolved · synced"
                                          : "Saved to profile"
                                        : "Saved in browser"}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-lg border border-dashed border-border/80 bg-background/40 p-6 text-center">
                          <span className="inline-grid place-items-center size-9 rounded-lg bg-primary/15 text-primary mb-3">
                            <Target className="size-4" />
                          </span>
                          <h3 className="font-display text-base font-semibold">No calls yet</h3>
                          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                            Open any question on the radar, review its evidence and Hive curve, and
                            record whether it looks likely or unlikely.
                          </p>
                          <Button
                            size="sm"
                            className="mt-4 h-8 text-xs"
                            onClick={() => changeView("discover")}
                          >
                            Browse open questions
                            <ArrowRight className="size-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Scored Forecasts Panel */}
                    <div className="rounded-[10px] border border-border/80 bg-card/45 p-5">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h2 className="font-display text-lg font-semibold">
                          Scored Brier forecasts
                        </h2>
                        {user && (
                          <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
                            {pluralize(scoredSignals.length, "forecast")}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mb-4">
                        Formal directional stances graded against official primary resolution
                        records.
                      </p>

                      {user ? (
                        scoredSignals.length > 0 ? (
                          <div className="divide-y divide-border/60 border-t border-border/60">
                            {scoredSignals.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => navigateSignal(s.id)}
                                className="w-full py-3.5 flex items-center justify-between gap-4 text-left group cursor-pointer"
                              >
                                <span className="flex items-center gap-2.5 min-w-0">
                                  <EntityBadge signal={s} className="size-5 text-[9px] shrink-0" />
                                  <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate">
                                    {s.title}
                                  </span>
                                </span>
                                <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-foreground shrink-0" />
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground py-2">
                            No formal scored forecasts recorded on your profile yet.
                          </p>
                        )
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/40 px-4 py-3.5">
                          <p className="text-xs text-muted-foreground">
                            Sign in to lock timestamped Brier forecasts to your permanent profile.
                          </p>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => onOpenAuth?.("login")}
                          >
                            Sign in
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Leaderboard Column */}
                  <aside className="rounded-[10px] border border-border/80 bg-card/45 p-5">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h2 className="font-display text-lg font-semibold flex gap-2 items-center">
                        <Trophy className="size-4 text-signal-attention" />
                        Forecaster leaderboard
                      </h2>
                      <span className="text-[10.5px] font-mono text-muted-foreground">Brier</span>
                    </div>
                    <p className="text-xs text-muted-foreground mb-4">
                      Ranked by calibration accuracy across resolved questions. Lower Brier scores
                      rank higher.
                    </p>

                    {leaderboard.length > 0 ? (
                      <div className="divide-y divide-border/60 border-t border-border/60">
                        {leaderboard.map((person, i) => (
                          <div
                            key={person.userId}
                            className="flex items-center justify-between gap-3 py-3 text-xs tabular-nums"
                          >
                            <span className="font-mono text-muted-foreground w-5 shrink-0">
                              #{i + 1}
                            </span>
                            <span className="flex-1 font-medium text-foreground truncate">
                              {person.displayName}
                            </span>
                            <span className="font-mono font-semibold text-primary">
                              {person.brierScore.toFixed(3)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-lg border border-border/70 bg-background/40 p-4 text-xs text-muted-foreground leading-relaxed">
                        Leaderboard rankings populate automatically once active predictions pass
                        their official resolution dates and Brier scores settle.
                      </div>
                    )}
                  </aside>
                </div>
              </>
            );
          })()}
        </section>
      ) : (
        <SignalExplore
          signals={signals}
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
          user={user}
          onOpenAuth={onOpenAuth}
          onView={changeView}
          preview={preview}
          quick={quick}
          liveFeed={liveFeed}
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
          <ResolutionCriteriaModal
            isOpen={modal === "rules"}
            onClose={() => setModal(null)}
            signal={selected}
          />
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
