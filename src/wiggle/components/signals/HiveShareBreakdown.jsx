import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import HivePeerGraph from "./HivePeerGraph";
import {
  EntityBadge,
  HiveDeltaBadge,
  HiveSparkline,
  categoryNames,
  evidencePercent,
  hiveScoreValue,
  signalCategory,
} from "./SignalVisuals";

const CATEGORY_ORDER = ["politics", "culture", "macro", "tech", "crypto"];

const CATEGORY_META = {
  politics: {
    color: "#3b82f6",
    highlight: true,
  },
  culture: {
    color: "#f59e0b",
    highlight: true,
  },
  macro: {
    color: "#22c58b",
    highlight: false,
  },
  tech: {
    color: "#a855f7",
    highlight: false,
  },
  crypto: {
    color: "#fb923c",
    highlight: false,
  },
};

/**
 * Recursive balanced binary treemap partition: splits items into ~50/50 weight halves
 * along the longer container axis so tile areas stay proportional to Hive share.
 */
function buildTreemapRects(items, x = 0, y = 0, w = 100, h = 100, out = []) {
  if (!items.length) return out;
  if (items.length === 1) {
    out.push({ ...items[0], x, y, w, h });
    return out;
  }

  const total = items.reduce((sum, item) => sum + Math.max(0.01, item.weight), 0);
  let running = 0;
  let splitIdx = 1;
  let bestDiff = Infinity;
  for (let i = 0; i < items.length - 1; i++) {
    running += Math.max(0.01, items[i].weight);
    const diff = Math.abs(total / 2 - running);
    if (diff < bestDiff) {
      bestDiff = diff;
      splitIdx = i + 1;
    }
  }

  const leftItems = items.slice(0, splitIdx);
  const rightItems = items.slice(splitIdx);
  const leftWeight = leftItems.reduce((sum, item) => sum + Math.max(0.01, item.weight), 0);
  const ratio = total > 0 ? leftWeight / total : 0.5;

  // Bias split horizontally when container is wider than tall (matching ~16:9 desktop aspect)
  if (w * 1.4 >= h) {
    const leftW = w * ratio;
    buildTreemapRects(leftItems, x, y, leftW, h, out);
    buildTreemapRects(rightItems, x + leftW, y, w - leftW, h, out);
  } else {
    const topH = h * ratio;
    buildTreemapRects(leftItems, x, y, w, topH, out);
    buildTreemapRects(rightItems, x, y + topH, w, h - topH, out);
  }
  return out;
}

export default function HiveShareBreakdown({ signals, onSelectCategory, onSelectSignal }) {
  const [selectedCat, setSelectedCat] = useState("all");
  const [moverMode, setMoverMode] = useState("gainers");
  const [activeEntityId, setActiveEntityId] = useState(null);

  const { categories, treemapRects, mobileTiles, movers } = useMemo(() => {
    if (!Array.isArray(signals) || signals.length === 0) {
      return { categories: [], treemapRects: [], mobileTiles: [], movers: [] };
    }

    const weighted = signals.map((s) => {
      const hive = hiveScoreValue(s);
      const weight =
        typeof s.hiveSharePct === "number" && s.hiveSharePct > 0
          ? s.hiveSharePct
          : Math.pow(Math.max(1, hive) / 10, 2.4);
      return { signal: s, hive, weight, cat: signalCategory(s) };
    });

    const totalWeight = weighted.reduce((acc, item) => acc + item.weight, 0) || 1;

    const byCat = new Map();
    for (const cat of CATEGORY_ORDER) {
      byCat.set(cat, {
        id: cat,
        label: categoryNames[cat] || cat,
        weight: 0,
        hiveSum: 0,
        deltaSum: 0,
        deltaCount: 0,
        items: [],
      });
    }

    for (const item of weighted) {
      const bucket = byCat.get(item.cat) || byCat.get("tech");
      bucket.weight += item.weight;
      bucket.hiveSum += item.hive;
      if (typeof item.signal.hiveDelta7d === "number") {
        bucket.deltaSum += item.signal.hiveDelta7d;
        bucket.deltaCount += 1;
      }
      bucket.items.push(item);
    }

    const categoryRows = CATEGORY_ORDER.map((cat) => {
      const b = byCat.get(cat);
      const sharePct = Math.round((b.weight / totalWeight) * 1000) / 10;
      const avgHive = b.items.length ? Math.round(b.hiveSum / b.items.length) : 0;
      const avgDelta = b.deltaCount ? Math.round(b.deltaSum / b.deltaCount) : 0;
      const leader = [...b.items].sort((a, z) => z.hive - a.hive)[0]?.signal || null;
      return {
        id: cat,
        label: b.label,
        sharePct,
        avgHive,
        avgDelta,
        count: b.items.length,
        leader,
        meta: CATEGORY_META[cat],
      };
    }).filter((c) => c.count > 0);

    const scoped =
      selectedCat === "all" ? weighted : weighted.filter((item) => item.cat === selectedCat);

    const topicRows = [...scoped]
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 12)
      .map((item, idx) => ({
        rank: item.signal.hiveRank ?? idx + 1,
        signal: item.signal,
        hive: item.hive,
        weight: item.weight,
        cat: item.cat,
        sharePct:
          typeof item.signal.hiveSharePct === "number"
            ? item.signal.hiveSharePct
            : Math.round((item.weight / totalWeight) * 1000) / 10,
        delta: item.signal.hiveDelta7d ?? 0,
      }));

    const rects = buildTreemapRects(topicRows);

    const moverRows = [...scoped]
      .map((item) => ({
        signal: item.signal,
        hive: item.hive,
        cat: item.cat,
        sharePct:
          typeof item.signal.hiveSharePct === "number"
            ? item.signal.hiveSharePct
            : Math.round((item.weight / totalWeight) * 1000) / 10,
        delta: item.signal.hiveDelta7d ?? 0,
      }))
      .sort((a, b) =>
        moverMode === "gainers" ? b.delta - a.delta || b.hive - a.hive : a.delta - b.delta || a.hive - b.hive,
      )
      .slice(0, 8);

    return {
      categories: categoryRows,
      treemapRects: rects,
      mobileTiles: topicRows,
      movers: moverRows,
    };
  }, [signals, selectedCat, moverMode]);

  if (categories.length === 0) return null;

  const toggleCategory = (catId) =>
    setSelectedCat((prev) => (prev === catId ? "all" : catId));

  const activeSignal = activeEntityId
    ? signals.find((s) => s.id === activeEntityId) || null
    : null;

  if (activeSignal) {
    const activeName = activeSignal.entityName || activeSignal.observableTicker || activeSignal.title;
    const activeCat = signalCategory(activeSignal);
    const catSignals = signals
      .filter((s) => signalCategory(s) === activeCat)
      .map((s) => {
        const hive = hiveScoreValue(s);
        const weight =
          typeof s.hiveSharePct === "number" && s.hiveSharePct > 0
            ? s.hiveSharePct
            : Math.pow(Math.max(1, hive) / 10, 2.4);
        return { signal: s, hive, weight };
      })
      .sort((a, b) => b.weight - a.weight);

    const catTotalWeight = catSignals.reduce((sum, x) => sum + x.weight, 0) || 1;
    const activeIdx = Math.max(
      0,
      catSignals.findIndex((x) => x.signal.id === activeSignal.id),
    );
    const activeEntry = catSignals[activeIdx];
    const catRank = activeIdx + 1;
    const catSharePct = activeEntry
      ? Math.round((activeEntry.weight / catTotalWeight) * 1000) / 10
      : 100;
    const topPeers = catSignals
      .filter((x) => x.signal.id !== activeSignal.id)
      .slice(0, 3)
      .map((x) => x.signal);

    const relatedSignals = signals.filter(
      (s) =>
        (s.entityName || s.observableTicker || "").toLowerCase() === activeName.toLowerCase() ||
        s.id === activeSignal.id,
    );

    return (
      <section
        aria-label={`${activeName} Hive peer comparison`}
        className="py-5 sm:py-7 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="ghost"
            className="px-2.5 -ml-2.5 h-8 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => setActiveEntityId(null)}
          >
            <ArrowLeft className="size-3.5" />
            Back to Attention map
          </Button>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-muted-foreground tabular-nums">
              #{catRank} in {categoryNames[activeCat]} · {catSharePct.toFixed(1)}% of category
              {typeof activeSignal.hiveSharePct === "number"
                ? ` (${activeSignal.hiveSharePct.toFixed(1)}% overall)`
                : ""}
            </span>
            {onSelectSignal && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => onSelectSignal(activeSignal)}
              >
                Open prediction
                <ArrowUpRight className="size-3.5" />
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <EntityBadge signal={activeSignal} variant="hero" />
          <div className="min-w-0">
            <p className="forecast-eyebrow mb-1">
              {categoryNames[activeCat]} / PEER COMPARISON
            </p>
            <h1 className="forecast-detail-heading">{activeName} vs. {categoryNames[activeCat]} peers</h1>
          </div>
        </div>

        <HivePeerGraph
          primarySignal={activeSignal}
          peerSignals={topPeers}
          categoryLabel={categoryNames[activeCat]}
          catRank={catRank}
          catSharePct={catSharePct}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-border/70">
          <div>
            <p className="forecast-eyebrow mb-3">{categoryNames[activeCat]} PEERS</p>
            <div className="divide-y divide-border/50 rounded-lg border border-border bg-card/45 px-3">
              {catSignals.map(({ signal: peer, hive, weight }, idx) => {
                const peerShare = Math.round((weight / catTotalWeight) * 1000) / 10;
                const isSelected = peer.id === activeSignal.id;
                return (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => setActiveEntityId(peer.id)}
                    className={`w-full flex items-center justify-between gap-3 py-2.5 px-1.5 text-left transition-colors cursor-pointer ${
                      isSelected ? "text-primary" : "hover:bg-muted/35"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[11px] font-mono text-muted-foreground w-4 shrink-0">
                        {idx + 1}
                      </span>
                      <EntityBadge signal={peer} className="size-4 text-[9px] shrink-0" />
                      <span className="text-xs font-medium truncate">
                        {peer.entityName || peer.observableTicker}
                      </span>
                    </span>
                    <span className="flex items-center gap-3 text-xs font-mono shrink-0 tabular-nums">
                      <span className="text-muted-foreground text-[11px]">
                        {peerShare.toFixed(1)}%
                      </span>
                      <span className="text-signal-attention font-semibold w-6 text-right">
                        {hive}
                      </span>
                      <span className="w-8 text-right">
                        <HiveDeltaBadge delta={peer.hiveDelta7d} showZero />
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {relatedSignals.length > 0 && onSelectSignal && (
            <div>
              <p className="forecast-eyebrow mb-3">RELATED PREDICTIONS</p>
              <div className="space-y-2">
                {relatedSignals.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectSignal(rel)}
                    className="w-full flex items-center justify-between gap-4 rounded-lg border border-border bg-card/55 px-4 py-3 text-left hover:border-primary/50 transition-colors cursor-pointer"
                  >
                    <span className="text-sm font-medium text-foreground">{rel.title}</span>
                    <span className="inline-flex items-center gap-2 shrink-0 text-xs font-mono">
                      <span className="text-signal-positive">{evidencePercent(rel)}% evidence</span>
                      <ArrowUpRight className="size-3.5 text-muted-foreground" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Category and narrative Hive share breakdown"
      className="py-5 sm:py-7 space-y-7"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="forecast-eyebrow mb-1.5">ATTENTION MAP</p>
          <h1 className="forecast-page-title">Narrative &amp; category share</h1>
          <p className="text-xs sm:text-[13px] text-muted-foreground mt-2 max-w-2xl leading-relaxed">
            Relative Hive attention share across Politics, Culture, Economics, Tech &amp; AI, and
            macro Crypto. Select a category to slice the treemap and movers below, or click any
            entity to compare it against category peers.
          </p>
        </div>
      </div>

      {/* 1. Category Share Overview */}
      <div className="rounded-[10px] border border-border/80 bg-card/50 p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold">Category share</h2>
          <span className="text-[11px] font-mono text-muted-foreground">
            {signals.length} tracked topics
          </span>
        </div>

        <div
          className="flex h-3 w-full rounded-full overflow-hidden bg-muted gap-0.5"
          role="img"
          aria-label={categories.map((c) => `${c.label} ${c.sharePct}%`).join(", ")}
        >
          {categories.map((cat) => {
            const isDimmed = selectedCat !== "all" && selectedCat !== cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleCategory(cat.id)}
                title={`${cat.label}: ${cat.sharePct}% Hive share`}
                aria-label={`Slice treemap by ${cat.label} (${cat.sharePct}% Hive share)`}
                aria-pressed={selectedCat === cat.id}
                className={`h-full transition-opacity hover:opacity-90 cursor-pointer ${
                  isDimmed ? "opacity-35" : "opacity-100"
                }`}
                style={{
                  width: `${Math.max(4, cat.sharePct)}%`,
                  backgroundColor: cat.meta.color,
                }}
              />
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {categories.map((cat) => {
            const isActive = selectedCat === cat.id;
            const isDimmed = selectedCat !== "all" && !isActive;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleCategory(cat.id)}
                aria-pressed={isActive}
                className={`group rounded-md border p-3.5 text-left transition-all cursor-pointer ${
                  isActive
                    ? "border-primary bg-card ring-1 ring-primary/35"
                    : cat.meta.highlight
                      ? "border-border bg-card/90 hover:border-primary/50"
                      : "border-border/70 bg-background/40 hover:border-border"
                } ${isDimmed ? "opacity-60 hover:opacity-100" : ""}`}
              >
                <div className="flex items-center justify-between gap-1.5 mb-2">
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <span
                      className="size-2 rounded-full shrink-0"
                      style={{ backgroundColor: cat.meta.color }}
                    />
                    <span className="text-xs font-medium text-foreground truncate">
                      {cat.label}
                    </span>
                  </span>
                  {cat.meta.highlight && (
                    <span className="text-[9px] font-mono uppercase tracking-wider text-primary/90 shrink-0">
                      Focus
                    </span>
                  )}
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <strong className="font-mono text-xl font-semibold text-foreground tabular-nums">
                    {cat.sharePct.toFixed(1)}%
                  </strong>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground">
                    <span>{cat.avgHive}</span>
                    <HiveDeltaBadge delta={cat.avgDelta} />
                  </span>
                </div>

                {cat.leader && (
                  <p className="text-[11px] text-muted-foreground truncate mt-2 group-hover:text-foreground/85 transition-colors">
                    Top: {cat.leader.entityName || cat.leader.observableTicker}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Proportional Narrative Treemap + Top Movers Sidebar */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-base font-semibold">
              {selectedCat === "all"
                ? "Narrative treemap"
                : `${categoryNames[selectedCat]} narratives`}
            </h2>
            {selectedCat !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedCat("all")}
                className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 cursor-pointer"
              >
                Show all
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
            <span className="font-mono hidden sm:inline">Area = Hive share</span>
            <span className="hidden sm:inline text-border" aria-hidden="true">
              |
            </span>
            <span className="inline-flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-xs bg-signal-positive/75" aria-hidden="true" />
                <span>Rising</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-xs bg-muted-foreground/45" aria-hidden="true" />
                <span>Steady</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-xs bg-signal-negative/75" aria-hidden="true" />
                <span>Cooling</span>
              </span>
            </span>
            {selectedCat !== "all" && onSelectCategory && (
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2.5 text-[11px]"
                onClick={() => onSelectCategory(selectedCat)}
              >
                Open in Discover
                <ArrowUpRight className="size-3" />
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-4 items-stretch">
          {/* Desktop Packed Binary Treemap */}
          <div className="hidden md:block rounded-lg border border-border bg-card/45 p-2">
            <div className="relative w-full h-[430px]">
              {treemapRects.map(({ signal, hive, cat, sharePct, delta, rank, x, y, w, h }) => {
                const name = signal.entityName || signal.observableTicker;
                const isLarge = w >= 28 && h >= 35;
                const isCompact = w < 18 || h < 26;
                const toneClass =
                  delta >= 4
                    ? "border-signal-positive/40 bg-signal-positive/12 hover:bg-signal-positive/20 hover:border-signal-positive/70"
                    : delta <= -3
                      ? "border-signal-negative/35 bg-signal-negative/12 hover:bg-signal-negative/20 hover:border-signal-negative/65"
                      : "border-border/80 bg-card/85 hover:border-primary/55";

                return (
                  <div
                    key={signal.id}
                    className="absolute p-1"
                    style={{
                      left: `${x}%`,
                      top: `${y}%`,
                      width: `${w}%`,
                      height: `${h}%`,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveEntityId(signal.id)}
                      aria-label={`${name}: ${sharePct.toFixed(1)}% Hive share, ${hive}/100`}
                      className={`group relative w-full h-full rounded-md border p-2.5 text-left transition-colors cursor-pointer overflow-hidden flex flex-col justify-between ${toneClass}`}
                    >
                      <div className="flex items-start justify-between gap-1.5 min-w-0 z-10">
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <EntityBadge signal={signal} className="size-4 text-[9px] shrink-0" />
                          <span
                            className={`font-semibold text-foreground truncate ${
                              isLarge ? "text-sm" : "text-xs"
                            }`}
                          >
                            {name}
                          </span>
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                          #{rank}
                        </span>
                      </div>

                      {!isCompact && (
                        <div className="my-auto pt-1 opacity-55 group-hover:opacity-90 transition-opacity pointer-events-none">
                          <HiveSparkline
                            signal={signal}
                            className={isLarge ? "w-full h-11" : "w-full h-7"}
                          />
                        </div>
                      )}

                      <div className="flex items-baseline justify-between gap-1.5 min-w-0 z-10">
                        <span
                          className={`font-mono font-semibold text-foreground tabular-nums ${
                            isLarge ? "text-xl" : "text-sm"
                          }`}
                        >
                          {sharePct.toFixed(1)}%
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono shrink-0">
                          {!isCompact && (
                            <span className="text-muted-foreground hidden xl:inline">
                              {categoryNames[cat]}
                            </span>
                          )}
                          <span className="text-signal-attention">{hive}</span>
                          <HiveDeltaBadge delta={delta} />
                        </span>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mobile Responsive Tile Grid */}
          <div className="grid grid-cols-2 gap-2.5 md:hidden">
            {mobileTiles.map(({ signal, hive, cat, sharePct, delta, rank }) => {
              const toneClass =
                delta >= 4
                  ? "border-signal-positive/35 bg-signal-positive/10"
                  : delta <= -3
                    ? "border-signal-negative/30 bg-signal-negative/10"
                    : "border-border bg-card/85";
              return (
                <button
                  key={signal.id}
                  type="button"
                  onClick={() => setActiveEntityId(signal.id)}
                  className={`rounded-md border p-3 text-left flex flex-col justify-between gap-2.5 ${toneClass}`}
                >
                  <div className="flex items-center justify-between gap-1.5 min-w-0">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <EntityBadge signal={signal} className="size-4 text-[9px]" />
                      <span className="text-xs font-semibold text-foreground truncate">
                        {signal.entityName || signal.observableTicker}
                      </span>
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground">#{rank}</span>
                  </div>
                  <HiveSparkline signal={signal} className="w-full h-5 opacity-70" />
                  <div className="flex items-baseline justify-between gap-1 text-xs font-mono">
                    <strong className="text-sm text-foreground">{sharePct.toFixed(1)}%</strong>
                    <span className="inline-flex items-center gap-1 text-[10px]">
                      <span className="text-muted-foreground">{categoryNames[cat]}</span>
                      <span className="text-signal-attention">{hive}</span>
                      <HiveDeltaBadge delta={delta} />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Top Movers Leaderboard */}
          <aside className="rounded-lg border border-border bg-card/55 p-4 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-display text-sm font-semibold">Top movers (7D)</h3>
              <div
                role="group"
                aria-label="Mover direction"
                className="inline-flex items-center rounded border border-border bg-background/60 p-0.5 text-[10px]"
              >
                {[
                  ["gainers", "Risers"],
                  ["coolers", "Cooling"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMoverMode(id)}
                    aria-pressed={moverMode === id}
                    className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
                      moverMode === id
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] text-muted-foreground pb-2 border-b border-border/60">
              <span>Topic</span>
              <span className="flex items-center gap-3">
                <span>Share</span>
                <span className="w-8 text-right">Hive</span>
                <span className="w-8 text-right">7D Δ</span>
              </span>
            </div>

            <div className="divide-y divide-border/50 flex-1">
              {movers.map(({ signal, hive, cat, sharePct, delta }) => (
                <button
                  key={signal.id}
                  type="button"
                  onClick={() => setActiveEntityId(signal.id)}
                  className="w-full flex items-center justify-between gap-2 py-2.5 text-left hover:bg-muted/40 rounded px-1 -mx-1 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <EntityBadge signal={signal} className="size-4 text-[9px] shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-xs font-medium text-foreground truncate">
                        {signal.entityName || signal.observableTicker}
                      </span>
                      <span className="block text-[10px] text-muted-foreground truncate">
                        {categoryNames[cat]}
                      </span>
                    </span>
                  </span>

                  <span className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                    <span className="text-muted-foreground text-[11px]">
                      {sharePct.toFixed(1)}%
                    </span>
                    <span className="w-8 text-right text-signal-attention font-semibold">
                      {hive}
                    </span>
                    <span className="w-8 text-right">
                      <HiveDeltaBadge delta={delta} showZero />
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
