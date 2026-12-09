import React from "react";
import { ArrowRight, ArrowUpRight, Search, Bookmark, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  SignalPicture,
  SaveSignal,
  EntityBadge,
  EvidenceMeter,
  categoryNames,
  signalCategory,
  evidencePercent,
  closingDate,
  pluralize,
  hiveScoreValue,
  hiveTierLabel,
  HiveDeltaBadge,
  HiveSparkline,
} from "./SignalVisuals";
import QuickCall from "./QuickCall";

export default function SignalExplore({
  signals,
  filtered,
  watchlist,
  query,
  setQuery,
  category,
  setCategory,
  view,
  onChoose,
  onSave,
  user,
  onView,
  preview,
  quick,
}) {
  const featured = filtered.slice(0, 3);
  const savedSignals = signals.filter((s) => watchlist.includes(s.id));
  const isWatchlist = view === "watchlist";
  const isEmptyWatchlist = isWatchlist && savedSignals.length === 0;
  const hasActiveFilter = Boolean(query.trim()) || category !== "all";
  const featuredRef = React.useRef(null);
  const activeCalls = React.useMemo(
    () => quick.calls.filter((c) => signals.some((s) => s.id === c.signalId)),
    [quick.calls, signals],
  );
  const callCounts = React.useMemo(() => {
    let overhyped = 0;
    let underestimated = 0;
    for (const c of activeCalls) {
      if (c.direction === "overhyped") overhyped += 1;
      else if (c.direction === "underestimated") underestimated += 1;
    }
    return { overhyped, underestimated };
  }, [activeCalls]);
  const topHiveMovers = React.useMemo(() => {
    return [...signals]
      .sort((a, b) => {
        const scoreDiff = hiveScoreValue(b) - hiveScoreValue(a);
        if (scoreDiff !== 0) return scoreDiff;
        return (b.hiveDelta7d ?? 0) - (a.hiveDelta7d ?? 0);
      })
      .slice(0, 4);
  }, [signals]);
  const leadGapSignal = React.useMemo(() => {
    if (!signals.length) return null;
    return signals.reduce((best, item) => {
      const itemGap = Math.abs(hiveScoreValue(item) - evidencePercent(item));
      const bestGap = Math.abs(hiveScoreValue(best) - evidencePercent(best));
      return itemGap > bestGap ? item : best;
    }, signals[0]);
  }, [signals]);
  const leadGapDiff = leadGapSignal
    ? hiveScoreValue(leadGapSignal) - evidencePercent(leadGapSignal)
    : 0;

  function firstCall() {
    featuredRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    featuredRef.current
      ?.querySelector(".quick-call-actions button")
      ?.focus({ preventScroll: true });
  }

  function clearFilters() {
    setCategory("all");
    setQuery("");
  }

  return (
    <>
      <div className="forecast-discovery-layout pt-5">
        <section className="min-w-0">
          {(featured.length > 0 || isEmptyWatchlist) && (
            <>
              <div className="flex items-center justify-between gap-4 mb-4">
                <h2 className="font-display text-lg font-semibold">
                  {isWatchlist
                    ? "Saved predictions"
                    : hasActiveFilter
                      ? "Matching predictions"
                      : "On the radar"}
                </h2>
                <span className="text-[11px] text-muted-foreground">
                  {hasActiveFilter || isWatchlist
                    ? pluralize(filtered.length, "signal")
                    : `${featured.length} featured`}
                </span>
              </div>
              {featured.length ? (
                <div ref={featuredRef} className="forecast-feature-grid">
                  {featured.map((s) => {
                    const hive = hiveScoreValue(s);
                    const tier = s.hiveTier || hiveTierLabel(hive);
                    return (
                      <article key={s.id} className="forecast-feature group">
                        <div className="forecast-feature-image">
                          <SignalPicture
                            signal={s}
                            className="w-full h-full transition-transform duration-500 group-hover:scale-105"
                          />
                          <span className="forecast-image-label">
                            {categoryNames[signalCategory(s)]}
                          </span>
                        </div>
                        <div className="p-3.5 sm:p-4 flex flex-col flex-1">
                          <div className="flex justify-between items-center gap-2 mb-1.5">
                            <span className="inline-flex items-center gap-2 text-xs text-muted-foreground min-w-0">
                              <EntityBadge signal={s} />
                              <span className="truncate">{s.entityName || s.observableTicker}</span>
                            </span>
                            <SaveSignal
                              signal={s}
                              saved={watchlist.includes(s.id)}
                              onSave={onSave}
                            />
                          </div>
                          <Button
                            variant="ghost"
                            className="forecast-question-button"
                            onClick={() => onChoose(s)}
                            aria-label={`Open signal: ${s.title}`}
                          >
                            <h3 className="line-clamp-3">{s.title}</h3>
                          </Button>
                          <div className="mt-auto pt-3.5">
                            <EvidenceMeter signal={s} />
                            <div className="flex items-center justify-between gap-2 mt-3 text-[10px] text-muted-foreground">
                              <span>
                                {pluralize((s.topEvidence || []).length, "evidence source")}
                              </span>
                              <span>{closingDate(s)}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-border/60 text-xs">
                              <span className="text-muted-foreground whitespace-nowrap shrink-0">
                                Hive index
                              </span>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <HiveSparkline signal={s} className="w-9 h-3.5 hidden xl:block" />
                                <span className="font-mono text-[11px] text-signal-attention whitespace-nowrap">
                                  {hive}/100 · {tier}
                                </span>
                                <HiveDeltaBadge delta={s.hiveDelta7d} />
                              </div>
                            </div>
                          </div>
                          <QuickCall
                            signal={s}
                            call={quick.calls.find((c) => c.signalId === s.id)}
                            totals={quick.totals?.[s.id]}
                            onPick={quick.pick}
                            busy={quick.busyId !== null}
                            ready={quick.ready}
                            preview={preview}
                          />
                        </div>
                        <Button
                          variant="ghost"
                          className="forecast-feature-footer"
                          onClick={() => onChoose(s)}
                        >
                          Inspect prediction
                          <ArrowUpRight className="size-4" />
                        </Button>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="forecast-empty">
                  <Bookmark className="size-7 text-primary mb-4" />
                  <h2 className="font-display text-xl">Nothing saved. Yet.</h2>
                  <p className="text-xs text-muted-foreground mt-2">
                    Bookmark any prediction to track its evidence and attention here.
                  </p>
                  <Button
                    variant="link"
                    className="mt-2"
                    onClick={() => {
                      clearFilters();
                      onView("discover");
                    }}
                  >
                    Explore predictions
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              )}
            </>
          )}

          {!isEmptyWatchlist && (
            <>
              <div className={`forecast-browse-heading ${featured.length === 0 ? "mt-0" : ""}`}>
                <div className="flex items-baseline gap-3">
                  <h2 className="font-display text-lg font-semibold">
                    {isWatchlist ? "All saved signals" : "Explore the questions"}
                  </h2>
                  <span className="text-[11px] text-muted-foreground">
                    {pluralize(filtered.length, "signal")}
                  </span>
                </div>
              </div>
              {filtered.length > 0 ? (
                <>
                  <div className="forecast-list-head text-[10px] text-muted-foreground">
                    <span>Prediction</span>
                    <span>Evidence</span>
                    <span className="hidden sm:block">Hive</span>
                    <span />
                  </div>
                  {filtered.map((s) => {
                    const hive = hiveScoreValue(s);
                    return (
                      <article className="forecast-list-row" key={s.id}>
                        <Button
                          variant="ghost"
                          className="h-auto p-0 justify-start gap-3 whitespace-normal text-left hover:bg-transparent min-w-0"
                          onClick={() => onChoose(s)}
                        >
                          <SignalPicture signal={s} className="size-11 rounded shrink-0" />
                          <span className="min-w-0">
                            <span className="block text-sm font-medium leading-relaxed">
                              {s.title}
                            </span>
                            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground mt-1">
                              <span className="inline-flex items-center gap-1.5">
                                <EntityBadge signal={s} className="size-4 text-[9px]" />
                                <span>{s.entityName || categoryNames[signalCategory(s)]}</span>
                              </span>
                              <span>· {closingDate(s)}</span>
                              <span className="sm:hidden inline-flex items-center gap-1 font-mono text-signal-attention">
                                · Hive {hive}/100
                                <HiveDeltaBadge delta={s.hiveDelta7d} />
                              </span>
                            </span>
                          </span>
                        </Button>
                        <strong className="text-signal-positive text-lg font-display">
                          {evidencePercent(s)}%
                        </strong>
                        <span className="hidden sm:flex items-center gap-2 text-sm text-signal-attention">
                          <span className="whitespace-nowrap">
                            {hive}
                            <span className="text-muted-foreground text-[10px]">/100</span>
                          </span>
                          <HiveDeltaBadge delta={s.hiveDelta7d} />
                          <HiveSparkline signal={s} className="w-10 h-3.5" />
                        </span>
                        <SaveSignal signal={s} saved={watchlist.includes(s.id)} onSave={onSave} />
                      </article>
                    );
                  })}
                </>
              ) : (
                <div className="forecast-empty border-t-0" role="status">
                  <Search className="size-6 text-primary mb-3" />
                  <h3 className="font-display text-lg">No matching signals</h3>
                  <p className="text-xs text-muted-foreground mt-2 text-center max-w-sm px-4">
                    {query.trim()
                      ? `Nothing matched “${query.trim()}”${category !== "all" ? ` in ${categoryNames[category]}` : ""}.`
                      : `No signals found in ${categoryNames[category]}.`}
                  </p>
                  {hasActiveFilter && (
                    <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
                      Clear search & filters
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </section>
        <aside className="forecast-personal space-y-5">
          {/* 1. Personal Perspective Card */}
          <div className="rounded-lg border border-border bg-card/70 p-4">
            <div className="flex justify-between items-center mb-3.5">
              <span className="inline-grid place-items-center size-7 rounded-md bg-primary/15 text-primary">
                <Target className="size-4" />
              </span>
              <span className="forecast-eyebrow">YOUR PERSPECTIVE</span>
            </div>
            <h2 className="font-display text-xl font-semibold leading-tight">
              {user ? `Welcome, ${user.name}` : "A point of view. A track record."}
            </h2>
            {activeCalls.length > 0 ? (
              <div className="mt-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{pluralize(activeCalls.length, "call")} recorded</span>
                  <span className="font-mono text-foreground">
                    {activeCalls.length}/{signals.length || 16}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((activeCalls.length / Math.max(1, signals.length)) * 100))}%`,
                    }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-0.5 text-[11px]">
                  <span className="rounded bg-signal-positive/10 border border-signal-positive/25 px-2 py-1 text-signal-positive font-mono text-center">
                    {callCounts.underestimated} Likely
                  </span>
                  <span className="rounded bg-signal-attention/10 border border-signal-attention/25 px-2 py-1 text-signal-attention font-mono text-center">
                    {callCounts.overhyped} Unlikely
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground leading-relaxed mt-2.5">
                Weigh internet momentum against verified evidence. Make a call to start building
                your record.
              </p>
            )}
            <Button
              size="sm"
              className="w-full mt-4 h-9 text-xs"
              onClick={() => (activeCalls.length ? onView("record") : firstCall())}
            >
              {activeCalls.length ? "View track record" : "Make your first call"}
              <ArrowRight className="size-3.5" />
            </Button>
          </div>

          {/* 2. Live Hive Leaders */}
          {topHiveMovers.length > 0 && (
            <div className="rounded-lg border border-border bg-card/50 p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="forecast-eyebrow">HIVE LEADERS</p>
                <span className="text-[10px] font-mono text-muted-foreground">Live index</span>
              </div>
              <div className="space-y-1">
                {topHiveMovers.map((s, idx) => {
                  const hive = hiveScoreValue(s);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onChoose(s)}
                      className="w-full flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left hover:bg-muted/60 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] font-mono text-muted-foreground w-3 shrink-0">
                          {idx + 1}
                        </span>
                        <EntityBadge signal={s} className="size-4 text-[9px]" />
                        <span className="text-xs font-medium text-foreground truncate">
                          {s.entityName || s.observableTicker}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0 font-mono text-xs">
                        <HiveDeltaBadge delta={s.hiveDelta7d} />
                        <span className="text-signal-attention font-semibold">{hive}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Visual Hive Gap Spotlight */}
          <div className="rounded-lg border border-border bg-card/50 p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="forecast-eyebrow">THE HIVE GAP</p>
              {leadGapSignal && (
                <span
                  className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                    leadGapDiff >= 0
                      ? "bg-signal-attention/15 text-signal-attention"
                      : "bg-signal-positive/15 text-signal-positive"
                  }`}
                >
                  {leadGapDiff >= 0 ? `+${leadGapDiff} Attention-led` : `${leadGapDiff} Evidence-led`}
                </span>
              )}
            </div>
            {leadGapSignal ? (
              <>
                <button
                  type="button"
                  onClick={() => onChoose(leadGapSignal)}
                  className="flex items-center gap-2 text-left group cursor-pointer w-full"
                >
                  <EntityBadge signal={leadGapSignal} />
                  <span className="text-xs font-semibold text-foreground group-hover:text-primary truncate transition-colors">
                    {leadGapSignal.entityName || leadGapSignal.observableTicker}
                  </span>
                </button>
                <div className="mt-3 space-y-2 text-[11px]">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-muted-foreground">Hive relevance</span>
                      <span className="font-mono text-signal-attention font-medium">
                        {hiveScoreValue(leadGapSignal)}/100
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-signal-attention rounded-full"
                        style={{ width: `${hiveScoreValue(leadGapSignal)}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-muted-foreground">Evidence support</span>
                      <span className="font-mono text-signal-positive font-medium">
                        {evidencePercent(leadGapSignal)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-signal-positive rounded-full"
                        style={{ width: `${evidencePercent(leadGapSignal)}%` }}
                      />
                    </div>
                  </div>
                </div>
                <Button
                  variant="link"
                  className="p-0 text-xs h-auto mt-3.5"
                  onClick={() => onChoose(leadGapSignal)}
                >
                  Examine the gap
                  <ArrowUpRight className="size-3" />
                </Button>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">No published comparisons yet.</p>
            )}
          </div>

          {/* 4. Compact Watchlist Drawer */}
          {!isWatchlist && (
            <div className="rounded-lg border border-border bg-card/50 p-4">
              <div className="flex items-center justify-between gap-3 mb-3">
                <p className="forecast-eyebrow">YOUR WATCHLIST</p>
                <span className="text-[11px] font-mono text-primary">{savedSignals.length}</span>
              </div>
              {savedSignals.length ? (
                <div className="space-y-1">
                  {savedSignals.slice(0, 3).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onChoose(s)}
                      className="w-full flex items-center justify-between gap-2 rounded-md px-1.5 py-1.5 text-left hover:bg-muted/60 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <EntityBadge signal={s} className="size-4 text-[9px]" />
                        <span className="text-xs text-foreground truncate">{s.title}</span>
                      </span>
                      <ArrowUpRight className="size-3 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Bookmark any signal to track its Hive shift here.
                </p>
              )}
              <Button
                variant="link"
                className="p-0 h-auto text-xs mt-3"
                onClick={() => onView("watchlist")}
              >
                View watchlist
                <ArrowRight className="size-3" />
              </Button>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
