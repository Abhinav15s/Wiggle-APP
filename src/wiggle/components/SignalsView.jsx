import React, { useEffect, useMemo, useState } from "react";
import {
  Compass,
  Bookmark,
  Target,
  SlidersHorizontal,
  ArrowLeft,
  Trophy,
  BarChart3,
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
  categoryNames,
  signalCategory,
  evidencePercent,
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
          if (sort === "gap") {
            return (
              Math.abs((b.rawCrowdProbability || 0) - evidencePercent(b)) -
              Math.abs((a.rawCrowdProbability || 0) - evidencePercent(a))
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
          className="forecast-nav-list scroll-fade-x flex items-center gap-1 sm:gap-2 min-w-0"
        >
          {[
            ["discover", "Discover", Compass],
            ["attention", "Attention", BarChart3],
            ["watchlist", "Watchlist", Bookmark],
            ["record", "Track record", Target],
          ].map(([id, label, Icon]) => (
            <Button
              key={id}
              variant="ghost"
              className={`forecast-nav-button ${view === id && !selected ? "is-active" : ""}`}
              onClick={() => changeView(id)}
            >
              <Icon className="forecast-nav-icon size-4" />
              <span className={id === "record" ? "forecast-nav-label-full" : ""}>{label}</span>
              {id === "record" && <span className="forecast-nav-label-short">Record</span>}
              {id === "watchlist" && watchlist.length > 0 && (
                <span className="text-[10px] text-primary">{watchlist.length}</span>
              )}
            </Button>
          ))}
          <span className="h-4 w-px bg-border mx-1 sm:mx-2 shrink-0" aria-hidden="true" />
          <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Categories">
            {Object.entries(categoryNames).map(([id, label]) => {
              const isCatActive =
                category === id && !selected && view !== "record" && view !== "attention";
              return (
                <Button
                  key={id}
                  variant={isCatActive ? "secondary" : "ghost"}
                  size="sm"
                  className={`shrink-0 h-8 rounded-full px-3 text-xs ${
                    isCatActive ? "text-primary font-medium" : "text-muted-foreground"
                  }`}
                  onClick={(e) => {
                    if (selected) navigateSignal(null);
                    if (view === "record" || view === "attention") setView("discover");
                    setCategory(id);
                    e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
                  }}
                >
                  {label}
                </Button>
              );
            })}
          </div>
        </div>
        {!selected && view !== "record" && view !== "attention" && (
          <label className="forecast-sort flex items-center gap-2 text-muted-foreground shrink-0">
            <SlidersHorizontal className="size-3.5" />
            <select
              aria-label="Sort signals"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="text-xs bg-background text-foreground py-2 outline-none"
            >
              <option value="featured">Featured</option>
              <option value="hive">Highest Hive</option>
              <option value="gap">Largest gap</option>
              <option value="closing">Closing date</option>
            </select>
          </label>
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
        <section className="forecast-record py-10">
          <p className="forecast-eyebrow mb-3">MEASURED AGAINST REALITY</p>
          <h1 className="forecast-page-title">Track record</h1>
          <div className="forecast-record-grid grid md:grid-cols-2 gap-12 mt-8">
            <div>
              <h2 className="font-display text-xl mb-4">Your quick calls</h2>
              {quick.calls.some((c) => signals.some((s) => s.id === c.signalId)) ? (
                <>
                  <p className="text-xs text-muted-foreground mb-4">
                    Directional takes, separate from scored probability forecasts.
                  </p>
                  {quick.calls
                    .filter((c) => signals.some((s) => s.id === c.signalId))
                    .map((c) => (
                    <div
                      key={`${c.signalId}-${c.ownerId || "account"}`}
                      className="quick-call-record"
                    >
                      <Button
                        variant="ghost"
                        className="h-auto p-0 text-left whitespace-normal justify-start"
                        disabled={!signals.some((s) => s.id === c.signalId)}
                        onClick={() => navigateSignal(c.signalId)}
                      >
                        <span className="text-sm">{c.title}</span>
                      </Button>
                      <div>
                        <strong className="text-primary text-xs">{callLabels[c.direction]}</strong>
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {c.preview
                            ? "Practice · browser only"
                            : c.synced
                              ? c.status === "resolved"
                                ? "Resolved · saved to profile"
                                : "Saved to profile"
                              : "Browser only · not scored"}
                        </p>
                      </div>
                    </div>
                  ))}
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground mb-4">No quick calls yet.</p>
                  <Button onClick={() => changeView("discover")}>Make your first call</Button>
                </>
              )}
              <h2 className="font-display text-xl mb-4 mt-10">Scored forecasts</h2>
              {user ? (
                signals.filter((s) => s.userForecast).length ? (
                  signals
                    .filter((s) => s.userForecast)
                    .map((s) => (
                      <Button
                        key={s.id}
                        variant="ghost"
                        className="h-auto py-4 w-full justify-between text-left whitespace-normal border-b border-border rounded-none"
                        onClick={() => navigateSignal(s.id)}
                      >
                        <span className="text-sm">{s.title}</span>
                        <ArrowLeft className="size-4 rotate-180 shrink-0" />
                      </Button>
                    ))
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No recorded forecasts on this catalogue yet.
                  </p>
                )
              ) : (
                <>
                  <p className="text-sm text-muted-foreground mb-4">
                    Sign in to keep scored forecasts on your profile.
                  </p>
                  <Button variant="outline" onClick={() => onOpenAuth?.("login")}>
                    Sign in
                  </Button>
                </>
              )}
            </div>
            <div>
              <h2 className="font-display text-xl mb-4 flex gap-2 items-center">
                <Trophy className="size-5 text-signal-attention" />
                Forecaster leaderboard
              </h2>
              {leaderboard.length ? (
                <div>
                  {leaderboard.map((person, i) => (
                    <div
                      key={person.userId}
                      className="flex items-center justify-between gap-4 border-b border-border py-4 text-sm"
                    >
                      <span className="text-muted-foreground w-6">{i + 1}</span>
                      <span className="flex-1">{person.displayName}</span>
                      <span className="font-mono text-primary">{person.brierScore.toFixed(3)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Rankings appear after predictions have resolved.
                </p>
              )}
            </div>
          </div>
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
