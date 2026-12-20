import React, { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, ArrowUpDown, HelpCircle, RotateCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ARENA_ORDER,
  ArenaTag,
  EntityBadge,
  HiveDeltaBadge,
  HiveSparkline,
  SaveSignal,
  categoryNames,
  getArenaColor,
  getArenaHexColor,
  hiveScoreValue,
  pluralize,
  signalCategory,
  useScrollFade,
} from "./SignalVisuals";

const nameCollator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/**
 * Recursive balanced binary treemap partition: splits items into ~50/50 weight halves
 * along the longer container axis so tile areas stay proportional to Hive share.
 */
export function buildTreemapRects(items, x = 0, y = 0, w = 100, h = 100, out = []) {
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

function getFreshnessInfo(isoTimestamp, status, hasHydratedHive) {
  if (status === "syncing" && !hasHydratedHive) {
    return { label: "syncing live scores…", short: "Syncing", state: "syncing" };
  }
  if (!hasHydratedHive) {
    return { label: "preview baseline · awaiting live scores", short: "Preview", state: "preview" };
  }
  if (!isoTimestamp) {
    return { label: "updated just now", short: "Just now", state: "live" };
  }
  const ms = Date.now() - Date.parse(isoTimestamp);
  if (!Number.isFinite(ms) || ms < 0) {
    return { label: "updated just now", short: "Just now", state: "live" };
  }
  const mins = Math.floor(ms / 60000);
  const hours = Math.floor(mins / 60);
  const isStale = hours >= 8;
  if (mins < 1) return { label: "updated just now", short: "Just now", state: "live" };
  if (mins < 60) return { label: `updated ${mins} min ago`, short: `${mins}m ago`, state: "live" };
  if (hours < 24) {
    return { label: `updated ${hours}h ago`, short: `${hours}h ago`, state: isStale ? "stale" : "live" };
  }
  const days = Math.floor(hours / 24);
  return { label: `updated ${days}d ago`, short: `${days}d ago`, state: "stale" };
}

function resolveEntityName(signal) {
  return signal?.name || signal?.entityName || signal?.observableTicker || signal?.title || "Entity";
}

function resolveMoverDriver(signal) {
  const firstDriver = signal?.hiveDrivers?.[0] || signal?.hiveData?.drivers?.[0];
  if (firstDriver?.title) {
    return firstDriver.source
      ? `${firstDriver.source} — ${firstDriver.title}`
      : firstDriver.title;
  }
  if (signal?.description) {
    return signal.description;
  }
  return "No linked 7d coverage driver recorded yet";
}

function HomepageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading attention index" className="space-y-8">
      <div className="rounded-md border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-5 w-36 rounded bg-muted" />
          <div className="h-4 w-32 rounded bg-muted" />
        </div>
        <div className="h-2.5 w-full rounded bg-muted" />
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="rounded-md border bg-background p-3.5 space-y-2.5">
              <div className="h-3.5 w-24 rounded bg-muted" />
              <div className="h-6 w-20 rounded bg-muted" />
              <div className="h-3 w-32 rounded bg-muted" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-md border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="h-6 w-40 rounded bg-muted" />
            <div className="h-4 w-28 rounded bg-muted" />
          </div>
          <div className="grid grid-cols-12 grid-rows-6 gap-1.5 h-[360px] sm:h-[430px]">
            <div className="col-span-5 row-span-4 rounded bg-muted" />
            <div className="col-span-4 row-span-3 rounded bg-muted" />
            <div className="col-span-3 row-span-3 rounded bg-muted" />
            <div className="col-span-4 row-span-3 rounded bg-muted" />
            <div className="col-span-3 row-span-3 rounded bg-muted" />
            <div className="col-span-5 row-span-2 rounded bg-muted" />
          </div>
        </div>

        <div className="lg:col-span-4 rounded-md border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="h-6 w-32 rounded bg-muted" />
            <div className="h-7 w-28 rounded bg-muted" />
          </div>
          <div className="divide-y">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="py-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-3.5 w-28 rounded bg-muted" />
                  <div className="h-3.5 w-24 rounded bg-muted" />
                </div>
                <div className="h-3 w-48 rounded bg-muted/75" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-md border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <div className="h-6 w-44 rounded bg-muted" />
          <div className="h-4 w-24 rounded bg-muted" />
        </div>
        <div className="divide-y">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="px-4 h-12 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-3.5 w-6 rounded bg-muted" />
                <div className="size-6 rounded bg-muted" />
                <div className="h-3.5 w-32 rounded bg-muted" />
              </div>
              <div className="flex items-center gap-4">
                <div className="h-3.5 w-24 rounded bg-muted" />
                <div className="h-3.5 w-20 rounded bg-muted hidden sm:block" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HiveShareBreakdown({
  signals,
  publicArenas,
  category,
  onSelectCategory,
  query = "",
  onClearQuery,
  watchlist = [],
  onSave,
  onSelectSignal,
  isLoading = false,
  liveFeed,
  hasHydratedHive = true,
  onRetryLiveFeed,
}) {
  const [internalCat, setInternalCat] = useState("all");
  const selectedCat = category ?? internalCat;
  const setSelectedCat = (next) => {
    const val = typeof next === "function" ? next(selectedCat) : next;
    if (onSelectCategory) onSelectCategory(val);
    else setInternalCat(val);
  };
  const [moverMode, setMoverMode] = useState("gainers");
  const [sortBy, setSortBy] = useState("share");
  const [sortDir, setSortDir] = useState("desc");
  const [sortStatus, setSortStatus] = useState("");
  const tabsScrollRef = useScrollFade();

  const latestTimestamp =
    liveFeed?.snapshotAt ||
    liveFeed?.updatedAt ||
    signals.find((s) => typeof s.hiveSnapshotAt === "string" && s.hiveSnapshotAt)?.hiveSnapshotAt ||
    signals.find((s) => typeof s.hiveData?.updatedAt === "string")?.hiveData?.updatedAt ||
    null;

  const isModelledHistory = useMemo(
    () => hasHydratedHive && !signals.some((s) => s.hiveHistorySource === "snapshots"),
    [signals, hasHydratedHive],
  );

  const totalRegistryCount = useMemo(
    () =>
      signals.find((s) => typeof s.hiveTotalCount === "number")?.hiveTotalCount ||
      signals.length,
    [signals],
  );

  const {
    arenaTabs,
    categories,
    treemapDesktopRects,
    treemapMobileRects,
    treemapRows,
    movers,
    leaderboardRows,
    topEntity,
  } = useMemo(() => {
    if (!Array.isArray(signals) || signals.length === 0) {
      return {
        arenaTabs: [{ id: "all", label: "All", count: 0 }],
        categories: [],
        treemapDesktopRects: [],
        treemapMobileRects: [],
        treemapRows: [],
        movers: [],
        leaderboardRows: [],
        topEntity: null,
      };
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
    for (const cat of ARENA_ORDER) {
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

    const rawCats = ARENA_ORDER.map((cat) => {
      const b = byCat.get(cat);
      const sharePct = Math.round((b.weight / totalWeight) * 1000) / 10;
      const avgHive = b.items.length ? Math.round(b.hiveSum / b.items.length) : 0;
      const avgDelta = b.deltaCount ? Math.round(b.deltaSum / b.deltaCount) : 0;
      const leader =
        [...b.items].sort(
          (a, z) =>
            z.hive - a.hive ||
            (z.signal.hiveDelta7d ?? 0) - (a.signal.hiveDelta7d ?? 0) ||
            nameCollator.compare(resolveEntityName(a.signal), resolveEntityName(z.signal)),
        )[0]?.signal || null;
      return {
        id: cat,
        label: b.label,
        sharePct,
        avgHive,
        avgDelta,
        count: b.items.length,
        leader,
        color: getArenaColor(cat),
        hexColor: getArenaHexColor(cat),
      };
    });

    const categoryRows = rawCats.filter((c) => c.count > 0);

    const tabs = [
      { id: "all", label: "All", count: signals.length },
      ...ARENA_ORDER.map((id) => ({
        id,
        label: categoryNames[id],
        count: byCat.get(id)?.items.length ?? 0,
      })),
    ];

    const q = query.trim().toLowerCase();
    const scoped = weighted.filter((item) => {
      if (selectedCat !== "all" && item.cat !== selectedCat) return false;
      if (!q) return true;
      const s = item.signal;
      const haystack =
        `${s.name || ""} ${s.entityName || ""} ${s.observableTicker || ""} ${s.description || ""} ${categoryNames[item.cat] || ""} ${(s.aliases || []).join(" ")} ${(s.tags || []).join(" ")}`.toLowerCase();
      return haystack.includes(q);
    });

    const arenaWeight =
      selectedCat === "all"
        ? totalWeight
        : byCat.get(selectedCat)?.weight || 1;

    const preRows = scoped.map((item) => {
      const overallShare =
        typeof item.signal.hiveSharePct === "number"
          ? item.signal.hiveSharePct
          : Math.round((item.weight / totalWeight) * 10000) / 100;
      const arenaShare =
        typeof item.signal.hiveArenaSharePct === "number"
          ? item.signal.hiveArenaSharePct
          : Math.round((item.weight / arenaWeight) * 10000) / 100;
      const displayShare = selectedCat === "all" ? overallShare : arenaShare;
      const shortDenom =
        selectedCat === "all"
          ? `of all (${totalRegistryCount})`
          : `of ${categoryNames[selectedCat]}`;
      return {
        signal: item.signal,
        name: resolveEntityName(item.signal),
        hive: item.hive,
        weight: displayShare > 0 ? displayShare : item.weight,
        cat: item.cat,
        sharePct: displayShare,
        shortDenom,
        delta: typeof item.signal.hiveDelta7d === "number" ? Math.round(item.signal.hiveDelta7d) : 0,
      };
    });

    preRows.sort(
      (a, b) =>
        b.sharePct - a.sharePct ||
        b.hive - a.hive ||
        b.delta - a.delta ||
        nameCollator.compare(a.name, b.name),
    );

    const allScopedRows = preRows.map((row, idx) => {
      const prev = idx > 0 ? preRows[idx - 1] : null;
      const next = idx < preRows.length - 1 ? preRows[idx + 1] : null;
      const tiedShareAndHive =
        (prev &&
          prev.sharePct.toFixed(2) === row.sharePct.toFixed(2) &&
          prev.hive === row.hive) ||
        (next &&
          next.sharePct.toFixed(2) === row.sharePct.toFixed(2) &&
          next.hive === row.hive);
      const tieReason = tiedShareAndHive
        ? prev && prev.delta !== row.delta
          ? "7d Δ"
          : "A–Z"
        : null;
      return {
        ...row,
        rank: idx + 1,
        tieReason,
      };
    });

    const desktopTop = allScopedRows.slice(0, 12);
    const mobileTop = allScopedRows.slice(0, 6);

    const moverRows = [...allScopedRows]
      .sort((a, b) =>
        moverMode === "gainers"
          ? b.delta - a.delta || b.hive - a.hive || nameCollator.compare(a.name, b.name)
          : a.delta - b.delta || a.hive - b.hive || nameCollator.compare(a.name, b.name),
      )
      .slice(0, 7);

    const sortedLeaderboard = [...allScopedRows].sort((a, b) => {
      const mul = sortDir === "asc" ? 1 : -1;
      if (sortBy === "rank") return (a.rank - b.rank) * mul;
      if (sortBy === "name") return nameCollator.compare(a.name, b.name) * mul;
      if (sortBy === "hive") {
        return (
          (a.hive - b.hive) * mul ||
          b.sharePct - a.sharePct ||
          b.delta - a.delta ||
          nameCollator.compare(a.name, b.name)
        );
      }
      if (sortBy === "delta") {
        return (
          (a.delta - b.delta) * mul ||
          b.sharePct - a.sharePct ||
          b.hive - a.hive ||
          nameCollator.compare(a.name, b.name)
        );
      }
      return (
        (a.sharePct - b.sharePct) * mul ||
        (a.hive - b.hive) * mul ||
        (a.delta - b.delta) * mul ||
        nameCollator.compare(a.name, b.name)
      );
    });

    return {
      arenaTabs: tabs,
      categories: categoryRows,
      treemapDesktopRects: buildTreemapRects(desktopTop),
      treemapMobileRects: buildTreemapRects(mobileTop),
      treemapRows: desktopTop,
      movers: moverRows,
      leaderboardRows: sortedLeaderboard,
      topEntity: preRows[0] || null,
    };
  }, [signals, publicArenas, selectedCat, query, moverMode, sortBy, sortDir, totalRegistryCount]);

  const toggleSort = (col, colLabel) => {
    let nextDir = "desc";
    if (sortBy === col) {
      nextDir = sortDir === "desc" ? "asc" : "desc";
      setSortDir(nextDir);
    } else {
      nextDir = col === "rank" || col === "name" ? "asc" : "desc";
      setSortBy(col);
      setSortDir(nextDir);
    }
    setSortStatus(
      `Sorted by ${colLabel}, ${nextDir === "asc" ? "ascending" : "descending"}, ${leaderboardRows.length} entities`,
    );
  };

  const toggleCategory = (catId) =>
    setSelectedCat((prev) => (prev === catId ? "all" : catId));

  const freshness = getFreshnessInfo(latestTimestamp, liveFeed?.status, hasHydratedHive);
  const barTotalShare =
    categories.reduce((sum, c) => sum + Math.max(1, c.sharePct), 0) || 100;
  const hasFilter = Boolean(query.trim()) || selectedCat !== "all";

  const clearAllFilters = () => {
    setSelectedCat("all");
    onClearQuery?.();
  };

  const renderSortIcon = (col) => {
    if (sortBy !== col) {
      return <ArrowUpDown aria-hidden="true" className="size-3 opacity-45 shrink-0" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp aria-hidden="true" className="size-3 text-signal shrink-0" />
    ) : (
      <ArrowDown aria-hidden="true" className="size-3 text-signal shrink-0" />
    );
  };

  const renderTreemapTile = (
    { signal, name, hive, cat, sharePct, delta, rank, x, y, w, h },
    compactViewport = false,
  ) => {
    const area = w * h;
    const isLarge = !compactViewport && area >= 1350 && w >= 24 && h >= 28;
    const isMicro = w < 12 || h < 19;
    const isCompact = compactViewport || isMicro || w < 20 || h < 27;
    const arenaHex = getArenaHexColor(cat);
    const shareUnit = isLarge
      ? selectedCat === "all"
        ? "of all tracked"
        : `of ${categoryNames[selectedCat]}`
      : "share";

    return (
      <div
        key={signal.id}
        className="absolute p-[2px]"
        style={{
          left: `${x}%`,
          top: `${y}%`,
          width: `${w}%`,
          height: `${h}%`,
        }}
      >
        <button
          type="button"
          onClick={() => onSelectSignal?.(signal)}
          title={`${name} (${categoryNames[cat]}) · Rank #${rank} · Mindshare ${sharePct.toFixed(1)}% · Hive ${hive}/100 · ${delta >= 0 ? `+${delta}` : delta} Hive pts · 7d`}
          aria-label={`${name} (${categoryNames[cat]}): Rank #${rank}, Mindshare ${sharePct.toFixed(1)}% ${shareUnit}, Hive ${hive}/100, ${delta >= 0 ? `+${delta}` : delta} Hive pts over 7d`}
          style={{ borderLeftColor: arenaHex, borderLeftWidth: "3px" }}
          className={`group relative w-full h-full min-h-11 rounded-md border bg-card hover:border-foreground text-left transition-colors cursor-pointer overflow-hidden flex flex-col justify-between ${
            isMicro ? "p-1.5 gap-0.5" : "p-2.5 gap-1"
          }`}
        >
          <div className="flex items-center justify-between gap-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 min-w-0">
              {!isMicro && (!compactViewport || w >= 32) && (
                <EntityBadge signal={signal} className="size-4 text-[8.5px] shrink-0" />
              )}
              <span
                className={`font-semibold text-foreground truncate ${
                  isLarge ? "text-sm" : isMicro ? "text-[10.5px]" : "text-xs"
                }`}
              >
                {name}
              </span>
            </span>
            {!isMicro && (
              <span className="num text-[10px] text-muted-foreground shrink-0">
                #{rank}
              </span>
            )}
          </div>

          {!isMicro && (
            <div className="my-auto py-0.5 px-0.5 opacity-85 group-hover:opacity-100 transition-opacity pointer-events-none">
              <HiveSparkline
                signal={signal}
                stretch
                className={isLarge ? "w-full h-9" : isCompact ? "w-full h-3.5" : "w-full h-6"}
              />
            </div>
          )}

          {isMicro ? (
            <div className="num text-[10px] leading-tight min-w-0">
              <div className="text-foreground font-semibold truncate">
                {sharePct.toFixed(1)}% <span className="font-normal text-muted-foreground">share</span>
              </div>
              <div className="text-muted-foreground truncate">Hive {hive}/100</div>
            </div>
          ) : (
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-baseline justify-between gap-1 min-w-0">
                <span className="inline-flex items-baseline gap-1 min-w-0">
                  <strong
                    className={`num font-semibold text-foreground leading-none ${
                      isLarge ? "text-xl" : "text-xs"
                    }`}
                  >
                    {sharePct.toFixed(1)}%
                  </strong>
                  <span className="text-[10px] text-muted-foreground truncate">
                    {shareUnit}
                  </span>
                </span>
                {!isCompact && (
                  <span className="text-[10px] text-muted-foreground truncate hidden xl:inline">
                    {categoryNames[cat]}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5 num text-[10px] leading-tight">
                <span className="text-muted-foreground whitespace-nowrap">
                  Hive <strong className="text-signal font-semibold">{hive}</strong>/100
                </span>
                <HiveDeltaBadge
                  delta={delta}
                  suffix={isLarge ? " Hive pts · 7d" : " pts · 7d"}
                  className="text-[10px]"
                />
              </div>
            </div>
          )}
        </button>
      </div>
    );
  };

  return (
    <>
      {/* 2. Dark Ink Editorial Masthead (matching uploaded zip) */}
      <section className="bg-primary text-primary-foreground" aria-label="Attention index overview">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 sm:pb-12 sm:pt-14">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="eyebrow inline-flex items-center gap-1.5 text-signal">
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${
                  freshness.state === "live"
                    ? "bg-up"
                    : freshness.state === "stale"
                      ? "bg-down"
                      : "bg-signal"
                }`}
              />
              {freshness.state === "live"
                ? "Live mindshare"
                : freshness.state === "stale"
                  ? "Stale snapshot"
                  : freshness.state === "syncing"
                    ? "Syncing"
                    : "Preview"}
            </span>
            <span className="eyebrow text-primary-foreground/70">
              · {totalRegistryCount} tracked entities · {freshness.label}
            </span>
            {isModelledHistory && (
              <span className="eyebrow rounded-sm border border-primary-foreground/25 px-1.5 py-0.5 text-[10px] text-primary-foreground/80">
                Modelled 7d history
              </span>
            )}
          </div>

          <h1 className="mt-3 max-w-4xl font-display text-5xl leading-[0.95] sm:text-7xl">
            What the internet is <em className="text-signal">paying attention</em> to.
          </h1>
          <p className="mt-4 max-w-2xl text-base sm:text-lg text-primary-foreground/75">
            Share of tracked attention across {totalRegistryCount} entities · {freshness.label}.
            Scored from news, YouTube, Wikipedia readership, search, and open discussion.
          </p>

          <dl className="num mt-8 flex flex-wrap gap-x-10 gap-y-4 text-sm text-primary-foreground/75">
            <div>
              <dt className="eyebrow">Tracked entities</dt>
              <dd className="mt-1 text-2xl text-primary-foreground">{totalRegistryCount}</dd>
            </div>
            <div>
              <dt className="eyebrow">Active arenas</dt>
              <dd className="mt-1 text-2xl text-primary-foreground">{categories.length}</dd>
            </div>
            {topEntity && (
              <div>
                <dt className="eyebrow">Current leader</dt>
                <dd className="mt-1 text-2xl text-primary-foreground">
                  {topEntity.name}{" "}
                  <span className="text-sm text-signal">({topEntity.sharePct.toFixed(1)}%)</span>
                </dd>
              </div>
            )}
            <div>
              <dt className="eyebrow">Snapshot</dt>
              <dd className="mt-1 text-2xl text-primary-foreground">{freshness.short}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 3. Sticky Arena Tabs (All, Tech & AI, Politics, Culture, Economics, Crypto) */}
      <div className="sticky top-[53px] z-30 border-b bg-background/95 backdrop-blur-md">
        <div
          ref={tabsScrollRef}
          className="scroll-fade-x mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 sm:px-6 no-scrollbar"
          role="tablist"
          aria-label="Filter index by arena"
        >
          {arenaTabs.map((tab) => {
            const isSelected = selectedCat === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={(e) => {
                  setSelectedCat(tab.id);
                  e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
                }}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 min-h-10 sm:min-h-8 text-sm transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-primary text-primary-foreground font-medium"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                {tab.id !== "all" && (
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: getArenaColor(tab.id) }}
                  />
                )}
                <span>{tab.label}</span>
                <span
                  className={`num text-xs ${
                    isSelected ? "text-primary-foreground/75" : "text-muted-foreground"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Container */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 space-y-10">
        {!isLoading && liveFeed?.status === "error" && !hasHydratedHive && (
          <div
            role="alert"
            className="rounded-md border border-down/50 bg-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div className="space-y-0.5">
              <p className="font-semibold text-foreground">
                Live Hive scores could not be loaded right now.
              </p>
              <p className="text-muted-foreground">
                Showing unhydrated entity registry preview. Retry to fetch live multi-source scores
                and 7-day drivers.
              </p>
            </div>
            {onRetryLiveFeed && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRetryLiveFeed}
                className="min-h-10 sm:min-h-8 gap-1.5 text-xs"
              >
                <RotateCw aria-hidden="true" className="size-3.5" />
                <span>Retry live fetch</span>
              </Button>
            )}
          </div>
        )}

        {isLoading ? (
          <HomepageSkeleton />
        ) : categories.length === 0 ? (
          <div className="rounded-md border bg-card p-8 text-center space-y-2">
            <p className="font-display text-2xl text-foreground">No tracked entities available</p>
            <p className="text-sm text-muted-foreground">
              The active entity registry returned zero records. Refresh the page or retry fetching
              the index.
            </p>
            {onRetryLiveFeed && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRetryLiveFeed}
                className="mt-2 min-h-10 sm:min-h-8"
              >
                Retry
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* 4. Category Share Bar + Cards */}
            <section
              aria-label="Category share of total attention"
              className="rounded-md border bg-card p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-3">
                  <h2 className="font-display text-3xl leading-none text-foreground">
                    Category share
                  </h2>
                  <Link
                    to="/methodology"
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
                  >
                    <HelpCircle aria-hidden="true" className="size-3.5" />
                    <span>Methodology</span>
                  </Link>
                </div>
                <span className="eyebrow text-muted-foreground">
                  100% of tracked attention · {totalRegistryCount} entities
                </span>
              </div>

              <div
                className="flex h-2.5 w-full rounded-sm overflow-hidden bg-muted gap-px"
                role="group"
                aria-label="Proportional category share bar"
              >
                {categories.map((cat) => {
                  const isDimmed = selectedCat !== "all" && selectedCat !== cat.id;
                  const widthPct = (Math.max(1, cat.sharePct) / barTotalShare) * 100;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      title={`${cat.label}: ${cat.sharePct.toFixed(1)}% of total attention`}
                      aria-label={`Filter by ${cat.label} (${cat.sharePct.toFixed(1)}% of total attention)`}
                      aria-pressed={selectedCat === cat.id}
                      className={`h-full transition-opacity hover:opacity-90 cursor-pointer ${
                        isDimmed ? "opacity-25" : "opacity-100"
                      }`}
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: cat.hexColor,
                      }}
                    />
                  );
                })}
              </div>

              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {categories.map((cat) => {
                  const isActive = selectedCat === cat.id;
                  const isDimmed = selectedCat !== "all" && !isActive;
                  const leaderName = cat.leader ? resolveEntityName(cat.leader) : null;
                  const leaderHive = cat.leader ? hiveScoreValue(cat.leader) : null;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      aria-pressed={isActive}
                      className={`group rounded-md border p-3.5 text-left transition-colors cursor-pointer min-h-11 ${
                        isActive
                          ? "border-foreground bg-accent"
                          : "border-border bg-background hover:border-foreground"
                      } ${isDimmed ? "opacity-65 hover:opacity-100" : ""}`}
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-2">
                        <ArenaTag arena={cat.id} />
                        <span className="num text-[11px] text-muted-foreground shrink-0">
                          {pluralize(cat.count, "entity", "entities")}
                        </span>
                      </div>

                      <div className="flex items-baseline gap-1.5 num">
                        <strong className="text-2xl font-medium text-foreground leading-none">
                          {cat.sharePct.toFixed(1)}%
                        </strong>
                        <span className="text-xs text-muted-foreground">of total</span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 mt-2.5 pt-2 border-t num text-[11px]">
                        <span className="text-muted-foreground">
                          Avg Hive <strong className="text-signal font-medium">{cat.avgHive}</strong>/100
                        </span>
                        <HiveDeltaBadge
                          delta={cat.avgDelta}
                          suffix=" pts · 7d"
                          className="text-[11px]"
                        />
                      </div>

                      {leaderName && (
                        <p className="text-xs text-muted-foreground truncate mt-1.5 num">
                          Top: <span className="text-foreground font-medium">{leaderName}</span> · Hive{" "}
                          {leaderHive}/100
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 5. Treemap (left ~2/3) + Biggest Movers (right ~1/3) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <section
                aria-label="Proportional mindshare treemap"
                className="lg:col-span-8 rounded-md border bg-card p-4 flex flex-col"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <div className="flex items-baseline gap-3">
                    <h2 className="font-display text-3xl leading-none text-foreground">
                      {selectedCat === "all"
                        ? "Mindshare treemap"
                        : `${categoryNames[selectedCat]} treemap`}
                    </h2>
                    <Link
                      to="/methodology"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
                    >
                      <HelpCircle aria-hidden="true" className="size-3.5" />
                      <span>How share works</span>
                    </Link>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="hidden sm:inline num">
                      Tile area = share{" "}
                      {selectedCat === "all" ? "of all" : `of ${categoryNames[selectedCat]}`}
                    </span>
                    <a
                      href="#leaderboard"
                      className="underline underline-offset-4 hover:text-foreground"
                    >
                      Table view
                    </a>
                  </div>
                </div>

                {treemapRows.length > 0 ? (
                  <>
                    <ul className="sr-only" aria-label="Treemap share values">
                      {treemapRows.map((row) => (
                        <li key={row.signal.id}>
                          Rank #{row.rank} {row.name} ({categoryNames[row.cat]}): Mindshare{" "}
                          {row.sharePct.toFixed(1)}% {row.shortDenom}, Hive {row.hive}/100, 7d change{" "}
                          {row.delta >= 0 ? `+${row.delta}` : row.delta} Hive pts.
                        </li>
                      ))}
                    </ul>

                    <div className="hidden sm:block relative w-full flex-1 min-h-[432px] rounded-md bg-muted/40 p-1">
                      {treemapDesktopRects.map((rect) => renderTreemapTile(rect, false))}
                    </div>

                    <div className="sm:hidden relative w-full h-[356px] rounded-md bg-muted/40 p-1">
                      {treemapMobileRects.map((rect) => renderTreemapTile(rect, true))}
                    </div>
                  </>
                ) : (
                  <div className="flex-1 min-h-[240px] flex flex-col items-center justify-center text-center px-4">
                    <p className="text-sm font-medium text-foreground">
                      No entities match the current filter
                    </p>
                    {hasFilter && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={clearAllFilters}
                        className="mt-3 min-h-10 sm:min-h-8 text-xs"
                      >
                        Reset filter
                      </Button>
                    )}
                  </div>
                )}
              </section>

              <aside
                id="movers"
                aria-label="Biggest 7-day movers"
                className="lg:col-span-4 rounded-md border bg-card p-4 flex flex-col scroll-mt-24"
              >
                <div className="flex items-baseline justify-between gap-2 pb-3 border-b">
                  <div>
                    <h2 className="font-display text-2xl leading-none text-foreground">
                      Biggest movers
                    </h2>
                    <p className="eyebrow text-muted-foreground mt-1">7-day Hive change</p>
                  </div>
                  <div
                    role="group"
                    aria-label="Mover direction"
                    className="inline-flex items-center rounded-md border bg-background p-0.5"
                  >
                    {[
                      ["gainers", "Risers"],
                      ["coolers", "Cooling"],
                    ].map(([id, label]) => {
                      const active = moverMode === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setMoverMode(id)}
                          aria-pressed={active}
                          className={`min-h-9 sm:min-h-7 px-2.5 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {movers.length > 0 ? (
                  <div className="divide-y flex-1">
                    {movers.map(({ signal, name, hive, cat, sharePct, shortDenom, delta }) => (
                      <button
                        key={signal.id}
                        type="button"
                        onClick={() => onSelectSignal?.(signal)}
                        className="group w-full min-h-11 py-2.5 text-left hover:bg-accent/50 rounded-sm px-1.5 -mx-1.5 transition-colors cursor-pointer block"
                      >
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <EntityBadge signal={signal} className="size-6 text-[10px] shrink-0" />
                            <span className="text-sm font-medium text-foreground group-hover:underline group-hover:underline-offset-4 truncate">
                              {name}
                            </span>
                            <span
                              aria-hidden="true"
                              title={categoryNames[cat]}
                              className="size-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: getArenaColor(cat) }}
                            />
                          </span>
                          <HiveDeltaBadge delta={delta} suffix=" Hive pts · 7d" />
                        </div>

                        <div className="flex items-baseline justify-between gap-3 mt-1 pl-8 min-w-0">
                          <p className="text-xs text-muted-foreground truncate min-w-0">
                            {resolveMoverDriver(signal)}
                          </p>
                          <span className="num text-[11px] text-muted-foreground whitespace-nowrap shrink-0">
                            Hive {hive}/100 · {sharePct.toFixed(1)}% {shortDenom}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex-1 py-8 flex items-center justify-center text-sm text-muted-foreground">
                    No movers match your current filter.
                  </div>
                )}
              </aside>
            </div>

            {/* 6. Full Ranked Leaderboard Table */}
            <section id="leaderboard" aria-labelledby="leaderboard-heading" className="scroll-mt-24">
              <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
                <div>
                  <p className="eyebrow text-muted-foreground">
                    Ranked by mindshare · {totalRegistryCount} tracked entities
                  </p>
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 id="leaderboard-heading" className="font-display text-4xl text-foreground">
                      {selectedCat === "all"
                        ? "Hive leaderboard"
                        : `${categoryNames[selectedCat]} leaderboard`}
                    </h2>
                    <span className="num text-xs text-muted-foreground">
                      {pluralize(leaderboardRows.length, "entity", "entities")}
                    </span>
                    <Link
                      to="/methodology"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
                    >
                      <HelpCircle aria-hidden="true" className="size-3.5" />
                      <span>Methodology</span>
                    </Link>
                  </div>
                </div>

                {hasFilter && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="min-h-10 sm:min-h-8 px-2 text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 cursor-pointer"
                  >
                    {query.trim()
                      ? `Clear search “${query.trim()}”${selectedCat !== "all" ? " & arena" : ""}`
                      : `Show all arenas`}
                  </button>
                )}
              </div>

              <div role="status" className="sr-only">
                {sortStatus}
              </div>

              {leaderboardRows.length > 0 ? (
                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby="leaderboard-heading"
                  className="wr-table-wrapper overflow-x-auto rounded-md border bg-card"
                >
                  <table className="wr-table w-full min-w-[680px] text-sm">
                    <caption className="sr-only">
                      Ranked entity attention leaderboard showing mindshare percentage, 7-day Hive
                      change, and Hive score out of 100
                    </caption>
                    <thead>
                      <tr className="eyebrow border-b text-left text-muted-foreground">
                        <th
                          scope="col"
                          className="w-16"
                          aria-sort={
                            sortBy === "rank"
                              ? sortDir === "asc"
                                ? "ascending"
                                : "descending"
                              : undefined
                          }
                        >
                          <button
                            type="button"
                            aria-description="Sortable"
                            onClick={() => toggleSort("rank", "Rank")}
                            className="wr-sort-btn"
                          >
                            <span>#</span>
                            {renderSortIcon("rank")}
                          </button>
                        </th>
                        <th
                          scope="col"
                          aria-sort={
                            sortBy === "name"
                              ? sortDir === "asc"
                                ? "ascending"
                                : "descending"
                              : undefined
                          }
                        >
                          <button
                            type="button"
                            aria-description="Sortable"
                            onClick={() => toggleSort("name", "Entity")}
                            className="wr-sort-btn"
                          >
                            <span>Entity</span>
                            {renderSortIcon("name")}
                          </button>
                        </th>
                        <th
                          scope="col"
                          className="is-num"
                          aria-sort={
                            sortBy === "share"
                              ? sortDir === "asc"
                                ? "ascending"
                                : "descending"
                              : undefined
                          }
                        >
                          <button
                            type="button"
                            aria-description="Sortable"
                            onClick={() => toggleSort("share", "Mindshare")}
                            className="wr-sort-btn"
                          >
                            <span>Mindshare %</span>
                            {renderSortIcon("share")}
                          </button>
                        </th>
                        <th
                          scope="col"
                          className="is-num"
                          aria-sort={
                            sortBy === "delta"
                              ? sortDir === "asc"
                                ? "ascending"
                                : "descending"
                              : undefined
                          }
                        >
                          <button
                            type="button"
                            aria-description="Sortable"
                            onClick={() => toggleSort("delta", "7d change")}
                            className="wr-sort-btn"
                          >
                            <span>7d change</span>
                            {renderSortIcon("delta")}
                          </button>
                        </th>
                        <th
                          scope="col"
                          className="is-num"
                          aria-sort={
                            sortBy === "hive"
                              ? sortDir === "asc"
                                ? "ascending"
                                : "descending"
                              : undefined
                          }
                        >
                          <button
                            type="button"
                            aria-description="Sortable"
                            onClick={() => toggleSort("hive", "Hive score")}
                            className="wr-sort-btn"
                          >
                            <span>Hive attention</span>
                            {renderSortIcon("hive")}
                          </button>
                        </th>
                        <th scope="col" className="w-12 text-right">
                          <span className="sr-only">Watchlist</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {leaderboardRows.map(
                        ({
                          signal,
                          name,
                          hive,
                          cat,
                          sharePct,
                          shortDenom,
                          delta,
                          rank,
                          tieReason,
                        }) => (
                          <tr key={signal.id} className="group hover:bg-accent/50">
                            <td className="num text-muted-foreground">
                              <span>{rank}</span>
                              {tieReason && (
                                <span
                                  title={`Tied share & Hive score broken by ${tieReason}`}
                                  className="ml-1 text-[10px] text-muted-foreground"
                                >
                                  ({tieReason})
                                </span>
                              )}
                            </td>
                            <td>
                              <button
                                type="button"
                                onClick={() => onSelectSignal?.(signal)}
                                className="w-full min-h-11 sm:min-h-9 flex items-center justify-between gap-3 text-left cursor-pointer"
                              >
                                <span className="inline-flex items-center gap-2.5 min-w-0">
                                  <EntityBadge signal={signal} className="size-7 text-xs shrink-0" />
                                  <span className="font-medium text-foreground group-hover:underline group-hover:underline-offset-4 truncate max-w-[140px] sm:max-w-[220px] lg:max-w-[280px]">
                                    {name}
                                  </span>
                                  <ArenaTag arena={cat} className="shrink-0" />
                                </span>
                                <HiveSparkline signal={signal} className="w-16 h-5 shrink-0" />
                              </button>
                            </td>
                            <td className="is-num num">
                              <strong className="font-medium text-foreground">
                                {sharePct.toFixed(2)}%
                              </strong>
                              <span className="text-xs text-muted-foreground ml-1">
                                {shortDenom}
                              </span>
                            </td>
                            <td className="is-num">
                              <HiveDeltaBadge delta={delta} suffix=" Hive pts · 7d" />
                            </td>
                            <td className="is-num num">
                              <div className="inline-flex flex-col items-end">
                                <span className="text-foreground font-medium">
                                  <span className="text-signal">{hive}</span>
                                  <span className="text-muted-foreground text-xs">/100</span>
                                </span>
                                <div className="mt-1 h-1 w-20 rounded-full bg-muted overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-signal"
                                    style={{ width: `${Math.max(0, Math.min(100, hive))}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="text-right">
                              {onSave && (
                                <SaveSignal
                                  signal={signal}
                                  saved={watchlist.includes(signal.id)}
                                  onSave={onSave}
                                />
                              )}
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-md border bg-card py-12 px-4 text-center space-y-2" role="status">
                  <Search aria-hidden="true" className="size-5 text-signal mx-auto mb-1" />
                  <p className="font-display text-2xl text-foreground">No matching entities</p>
                  <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                    {query.trim()
                      ? `Nothing matched “${query.trim()}”${selectedCat !== "all" ? ` in ${categoryNames[selectedCat]}` : ""}. Try another name or clear your filter.`
                      : `No entities found in ${categoryNames[selectedCat]}.`}
                  </p>
                  {hasFilter && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={clearAllFilters}
                      className="mt-2 min-h-10 sm:min-h-8 text-xs"
                    >
                      Clear search &amp; filters
                    </Button>
                  )}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
}
