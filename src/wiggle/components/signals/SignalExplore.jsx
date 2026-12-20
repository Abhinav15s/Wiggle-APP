import React from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Search, Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  SignalPicture,
  SaveSignal,
  EntityBadge,
  categoryNames,
  signalCategory,
  pluralize,
  hiveScoreValue,
  hiveTierLabel,
  HiveDeltaBadge,
  HiveSparkline,
} from "./SignalVisuals";

export default function SignalExplore({
  signals,
  filtered,
  watchlist,
  query,
  setQuery,
  category,
  setCategory,
  sort = "featured",
  setSort,
  view,
  onChoose,
  onSave,
  onView,
}) {
  const featured = filtered.slice(0, 3);
  const savedSignals = signals.filter((s) => watchlist.includes(s.id));
  const isWatchlist = view === "watchlist";
  const isEmptyWatchlist = isWatchlist && savedSignals.length === 0;
  const hasActiveFilter = Boolean(query.trim()) || category !== "all";
  const featuredRef = React.useRef(null);

  const topHiveLeaders = React.useMemo(() => {
    return [...signals]
      .sort((a, b) => {
        const scoreDiff = hiveScoreValue(b) - hiveScoreValue(a);
        if (scoreDiff !== 0) return scoreDiff;
        return (b.hiveDelta7d ?? 0) - (a.hiveDelta7d ?? 0);
      })
      .slice(0, 5);
  }, [signals]);

  const topMovers7d = React.useMemo(() => {
    return [...signals]
      .sort((a, b) => (b.hiveDelta7d ?? 0) - (a.hiveDelta7d ?? 0) || hiveScoreValue(b) - hiveScoreValue(a))
      .slice(0, 4);
  }, [signals]);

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
              <div className="flex items-center justify-between gap-4 mb-1.5">
                <div className="flex items-baseline gap-3 min-w-0">
                  <h2 className="font-display text-lg font-semibold tracking-tight">
                    {isWatchlist
                      ? "Saved topics"
                      : hasActiveFilter
                        ? "Matching topics"
                        : "On the radar"}
                  </h2>
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="text-xs text-muted-foreground hover:text-primary underline underline-offset-4 transition-colors cursor-pointer"
                    >
                      Reset filter
                    </button>
                  )}
                </div>
                <span className="text-[11px] font-mono text-muted-foreground tabular-nums shrink-0">
                  {hasActiveFilter || isWatchlist
                    ? pluralize(filtered.length, "topic")
                    : `${featured.length} featured`}
                </span>
              </div>

              <div
                aria-label="How to read Hive scores"
                className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-0.5 pb-3.5"
              >
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-signal-attention shrink-0"
                  />
                  <span className="text-xs font-semibold text-signal-attention">
                    Hive attention
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Live internet traction across social chatter, search, and news (0–100)
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className="hidden sm:block h-3.5 w-px bg-border shrink-0"
                />
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-primary shrink-0"
                  />
                  <span className="text-xs font-semibold text-primary">Mindshare %</span>
                  <span className="text-xs text-muted-foreground">
                    Share of total tracked attention
                  </span>
                </div>
              </div>

              {featured.length ? (
                <div ref={featuredRef} className="forecast-feature-grid">
                  {featured.map((s) => {
                    const hive = hiveScoreValue(s);
                    const tier = s.hiveTier || hiveTierLabel(hive);
                    const name = s.entityName || s.observableTicker || s.title;
                    const catLabel = categoryNames[signalCategory(s)];
                    const totalCount = s.hiveTotalCount || signals.length;
                    const sharePct =
                      category !== "all" && typeof s.hiveArenaSharePct === "number"
                        ? `${s.hiveArenaSharePct.toFixed(1)}% of ${catLabel}`
                        : typeof s.hiveSharePct === "number"
                          ? `${s.hiveSharePct.toFixed(1)}% of all (${totalCount} entities)`
                          : "—";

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
                              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                                {typeof s.hiveRank === "number" ? `Rank #${s.hiveRank}` : "Tracked"}
                              </span>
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
                            aria-label={`Open topic: ${name}`}
                          >
                            <h3 className="text-[18px] font-semibold leading-snug mb-1.5">
                              {name}
                            </h3>
                            <p className="text-xs text-muted-foreground font-normal leading-relaxed line-clamp-2">
                              {s.description || s.title}
                            </p>
                          </Button>

                          <div className="mt-auto pt-4">
                            <div className="flex items-end justify-between gap-3">
                              <div>
                                <span className="text-[11px] text-muted-foreground block">
                                  Hive attention
                                </span>
                                <div className="flex items-baseline gap-1.5 mt-0.5 tabular-nums">
                                  <strong className="font-display text-[28px] leading-none tracking-tight text-signal-attention">
                                    {hive}
                                  </strong>
                                  <span className="text-xs font-mono text-muted-foreground">
                                    /100 · {tier}
                                  </span>
                                </div>
                              </div>
                              <HiveSparkline signal={s} className="w-16 h-6 opacity-90" />
                            </div>

                            <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-border/60 text-xs tabular-nums">
                              <span className="text-muted-foreground">Mindshare share</span>
                              <span className="inline-flex items-center gap-2 font-mono text-[11.5px]">
                                <span className="font-semibold text-foreground">{sharePct}</span>
                                <HiveDeltaBadge delta={s.hiveDelta7d} showZero />
                              </span>
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          className="forecast-feature-footer"
                          onClick={() => onChoose(s)}
                        >
                          <span>View attention curve</span>
                          <ArrowUpRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </Button>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="forecast-empty">
                  <Bookmark className="size-7 text-primary mb-4" />
                  <h2 className="font-display text-xl">Nothing saved yet</h2>
                  <p className="text-xs text-muted-foreground mt-2">
                    Bookmark any topic to track its Hive attention and 7D momentum here.
                  </p>
                  <Button
                    variant="link"
                    className="mt-2"
                    onClick={() => {
                      clearFilters();
                      onView("attention");
                    }}
                  >
                    Open Mindshare map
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
                  <h2 className="font-display text-lg font-semibold tracking-tight">
                    {isWatchlist ? "All saved topics" : "All tracked topics"}
                  </h2>
                  <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
                    {pluralize(filtered.length, "topic")}
                  </span>
                </div>
              </div>
              {filtered.length > 0 ? (
                <>
                  <div className="forecast-list-head text-[11px] font-medium text-muted-foreground">
                    <span>Topic</span>
                    <button
                      type="button"
                      onClick={() => setSort?.(sort === "share" ? "featured" : "share")}
                      className={`inline-flex items-center justify-end gap-1 text-right whitespace-nowrap transition-colors cursor-pointer ${
                        sort === "share"
                          ? "text-primary font-semibold"
                          : "hover:text-foreground"
                      }`}
                      title="Sort by Mindshare %"
                    >
                      <span>Mindshare</span>
                      {sort === "share" && <ArrowDown className="size-3 shrink-0" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSort?.(sort === "hive" ? "featured" : "hive")}
                      className={`hidden sm:inline-flex items-center justify-end gap-1 text-right whitespace-nowrap transition-colors cursor-pointer ${
                        sort === "hive"
                          ? "text-signal-attention font-semibold"
                          : "hover:text-foreground"
                      }`}
                      title="Sort by Hive attention"
                    >
                      <span>Hive attention</span>
                      {sort === "hive" && <ArrowDown className="size-3 shrink-0" />}
                    </button>
                    <span />
                  </div>
                  {filtered.map((s) => {
                    const hive = hiveScoreValue(s);
                    const name = s.entityName || s.observableTicker || s.title;
                    const catLabel = categoryNames[signalCategory(s)];
                    const totalCount = s.hiveTotalCount || signals.length;
                    const shareVal =
                      category !== "all" && typeof s.hiveArenaSharePct === "number"
                        ? `${s.hiveArenaSharePct.toFixed(1)}%`
                        : typeof s.hiveSharePct === "number"
                          ? `${s.hiveSharePct.toFixed(1)}%`
                          : "—";
                    const shareDenom =
                      category !== "all" ? `of ${catLabel}` : `of all (${totalCount})`;
                    return (
                      <article className="forecast-list-row group" key={s.id}>
                        <Button
                          variant="ghost"
                          className="h-auto p-0 justify-start gap-3.5 whitespace-normal text-left hover:bg-transparent min-w-0"
                          onClick={() => onChoose(s)}
                        >
                          <SignalPicture
                            signal={s}
                            className="size-11 rounded-md shrink-0 border border-border/50"
                          />
                          <span className="min-w-0">
                            <span className="flex items-center gap-2">
                              <EntityBadge signal={s} className="size-4 text-[9px] shrink-0" />
                              <span className="text-[14.5px] font-semibold leading-snug text-foreground group-hover:text-primary transition-colors truncate">
                                {name}
                              </span>
                              <span className="text-[11px] text-muted-foreground shrink-0">
                                · {categoryNames[signalCategory(s)]}
                              </span>
                            </span>
                            <span className="block text-xs text-muted-foreground mt-1 line-clamp-1">
                              {s.description || s.title}
                            </span>
                          </span>
                        </Button>

                        <div className="flex flex-col items-end justify-center tabular-nums">
                          <strong className="font-mono text-sm font-semibold text-foreground leading-none">
                            {shareVal}
                          </strong>
                          <span className="text-[10px] font-mono text-muted-foreground mt-1 whitespace-nowrap">
                            {shareDenom}
                          </span>
                        </div>

                        <div className="hidden sm:flex items-center justify-end gap-2.5 tabular-nums">
                          <HiveSparkline signal={s} className="w-11 h-3.5 opacity-85" />
                          <div className="flex flex-col items-end leading-tight min-w-[54px]">
                            <span className="font-mono text-sm font-semibold text-signal-attention whitespace-nowrap">
                              {hive}
                              <span className="text-muted-foreground font-normal text-[10px]">
                                /100
                              </span>
                            </span>
                            <span className="text-[10px] mt-0.5">
                              <HiveDeltaBadge delta={s.hiveDelta7d} showZero />
                            </span>
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <SaveSignal
                            signal={s}
                            saved={watchlist.includes(s.id)}
                            onSave={onSave}
                          />
                        </div>
                      </article>
                    );
                  })}
                </>
              ) : (
                <div className="forecast-empty border-t-0" role="status">
                  <Search className="size-6 text-primary mb-3" />
                  <h3 className="font-display text-lg">No matching topics</h3>
                  <p className="text-xs text-muted-foreground mt-2 text-center max-w-sm px-4">
                    {query.trim()
                      ? `Nothing matched “${query.trim()}”${category !== "all" ? ` in ${categoryNames[category]}` : ""}.`
                      : `No topics found in ${categoryNames[category]}.`}
                  </p>
                  {hasActiveFilter && (
                    <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
                      Clear search &amp; filters
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </section>

        <aside className="forecast-personal space-y-3">
          {/* 1. Live Hive Leaders */}
          {topHiveLeaders.length > 0 && (
            <div className="rounded-[10px] border border-[var(--signal-border-highlight)] bg-[var(--signal-surface-highlight)] p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="text-[13px] font-semibold text-foreground">Hive leaders</p>
                <span className="text-[10px] font-mono text-muted-foreground">Live index</span>
              </div>
              <div className="space-y-1">
                {topHiveLeaders.map((s, idx) => {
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
                      <span className="inline-flex items-center gap-2 shrink-0 font-mono text-xs tabular-nums">
                        <HiveDeltaBadge delta={s.hiveDelta7d} />
                        <span className="text-signal-attention font-semibold w-5 text-right">
                          {hive}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <Button
                variant="link"
                className="p-0 h-auto text-xs mt-3"
                onClick={() => onView("attention")}
              >
                Open Mindshare map
                <ArrowRight className="size-3" />
              </Button>
            </div>
          )}

          {/* 2. Biggest 7D Movers */}
          {topMovers7d.length > 0 && (
            <div className="rounded-[10px] border border-border/75 bg-card/45 p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="text-[13px] font-semibold text-foreground">7D risers</p>
                <span className="text-[10px] font-mono text-muted-foreground">Momentum</span>
              </div>
              <div className="space-y-1">
                {topMovers7d.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onChoose(s)}
                    className="w-full flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left hover:bg-muted/60 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <EntityBadge signal={s} className="size-4 text-[9px]" />
                      <span className="text-xs font-medium text-foreground truncate">
                        {s.entityName || s.observableTicker}
                      </span>
                    </span>
                    <span className="font-mono text-xs tabular-nums shrink-0">
                      <HiveDeltaBadge delta={s.hiveDelta7d} showZero />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3. Compact Watchlist Drawer */}
          {!isWatchlist && (
            <div className="rounded-[10px] border border-border/75 bg-card/45 p-4">
              <div className="flex items-center justify-between gap-3 mb-3">
                <p className="text-[13px] font-semibold text-foreground">Your watchlist</p>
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
                        <span className="text-xs text-foreground truncate">
                          {s.entityName || s.observableTicker}
                        </span>
                      </span>
                      <ArrowUpRight className="size-3 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Bookmark any topic to track its Hive attention here.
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
