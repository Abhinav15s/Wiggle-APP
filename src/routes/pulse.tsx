import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AreaSeries,
  ColorType,
  CrosshairMode,
  LineStyle,
  createChart,
  type Time,
} from "lightweight-charts";
import { ArrowUpRight } from "lucide-react";
import { z } from "zod";
import { ARENAS, hiveLevel, type Arena, type Entity, type Pillars } from "@/data/wiggle";
import { useWiggleData } from "@/lib/wiggle-data";
import { ArenaTag, Delta, EntityAvatar, PageHeading, WatchButton } from "@/components/entity-bits";
import { LoadingBars } from "@/components/loading-bars";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pulse")({
  validateSearch: z.object({
    arena: z.string().optional(),
    focus: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Pulse — Wiggle Room" },
      {
        name: "description",
        content:
          "Live Hive attention curves, 30-day ranges, and 7-day momentum across every tracked person, company, and asset.",
      },
      { property: "og:title", content: "Pulse — Wiggle Room" },
      {
        property: "og:description",
        content:
          "Live Hive attention curves, 30-day ranges, and 7-day momentum across every tracked entity.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PulsePage,
});

type RangeKey = "7D" | "30D";

const PILLAR_NAMES: Array<{ key: keyof Pillars; label: string }> = [
  { key: "news", label: "News" },
  { key: "search", label: "Search" },
  { key: "youtube", label: "YouTube" },
  { key: "wikipedia", label: "Wikipedia" },
  { key: "discussion", label: "Discussion" },
];

function buildPulseSearch(arena?: Arena, focus?: string) {
  return {
    ...(arena ? { arena } : {}),
    ...(focus ? { focus } : {}),
  };
}

function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function buildDailySeries(data: number[], range: RangeKey) {
  const fallback = data.length >= 2 ? data : [50, 50];
  const slice = range === "7D" ? fallback.slice(-7) : fallback.slice(-30);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  return slice.map((value, idx) => {
    const daysAgo = slice.length - 1 - idx;
    const d = new Date(today.getTime() - daysAgo * 86_400_000);
    const iso = d.toISOString().slice(0, 10);
    return { time: iso as Time, value };
  });
}

function getLeadPillar(pillars: Pillars): { label: string; score: number } | null {
  let best: { label: string; score: number } | null = null;
  for (const item of PILLAR_NAMES) {
    const val = pillars[item.key];
    if (typeof val === "number" && (!best || val > best.score)) {
      best = { label: item.label, score: Math.round(val) };
    }
  }
  return best;
}

function getHistoryStats(history: number[], current: number) {
  if (history.length === 0) {
    return { min: current, max: current, avg: current };
  }
  const min = Math.min(...history);
  const max = Math.max(...history);
  const avg = Math.round(history.reduce((sum, v) => sum + v, 0) / history.length);
  return { min, max, avg };
}

function FeaturedPulseChart({
  data,
  up,
  range,
  onRangeChange,
  fullScale,
  onScaleToggle,
}: {
  data: number[];
  up: boolean;
  range: RangeKey;
  onRangeChange: (next: RangeKey) => void;
  fullScale: boolean;
  onScaleToggle: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const points = useMemo(() => buildDailySeries(data, range), [data, range]);
  const latestPoint = points[points.length - 1] ?? null;
  const [hovered, setHovered] = useState<{ time: string; value: number } | null>(null);

  useEffect(() => {
    setHovered(null);
  }, [data, range]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || points.length === 0) return;

    // Matches Wiggle Room's --up (#0f7b4d) and --signal (~#931717) tokens on light paper
    const stroke = up ? "#0f7b4d" : "#931717";
    const topFill = up ? "rgba(15, 123, 77, 0.18)" : "rgba(147, 23, 23, 0.16)";
    const bottomFill = up ? "rgba(15, 123, 77, 0.01)" : "rgba(147, 23, 23, 0.01)";
    const crosshairColor = up ? "rgba(15, 123, 77, 0.35)" : "rgba(147, 23, 23, 0.35)";

    const chart = createChart(container, {
      width: container.clientWidth || 640,
      height: 196,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#5c5a54",
        fontFamily: '"Spline Sans Mono", ui-monospace, monospace',
        fontSize: 11,
        attributionLogo: false,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: "rgba(22, 22, 20, 0.08)", style: LineStyle.Dashed },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: crosshairColor,
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: "#161614",
        },
        horzLine: {
          color: crosshairColor,
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: "#161614",
        },
      },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.14, bottom: 0.14 },
      },
      timeScale: {
        borderColor: "rgba(22, 22, 20, 0.1)",
        timeVisible: false,
        fixLeftEdge: true,
        fixRightEdge: true,
      },
      handleScroll: false,
      handleScale: false,
    });

    const series = chart.addSeries(AreaSeries, {
      lineColor: stroke,
      topColor: topFill,
      bottomColor: bottomFill,
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: true,
      crosshairMarkerVisible: true,
      crosshairMarkerRadius: 4,
      crosshairMarkerBorderColor: "#ffffff",
      crosshairMarkerBackgroundColor: stroke,
      ...(fullScale
        ? {
            autoscaleInfoProvider: () => ({
              priceRange: { minValue: 0, maxValue: 100 },
            }),
          }
        : {}),
    });

    series.setData(points);
    chart.timeScale().fitContent();

    chart.subscribeCrosshairMove((param) => {
      if (!param.time || !param.seriesData) {
        setHovered(null);
        return;
      }
      const val = param.seriesData.get(series) as { value?: number } | undefined;
      if (typeof val?.value === "number") {
        setHovered({
          time: typeof param.time === "string" ? param.time : String(param.time),
          value: val.value,
        });
      } else {
        setHovered(null);
      }
    });

    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width && width > 0) {
        chart.applyOptions({ width: Math.floor(width) });
        chart.timeScale().fitContent();
      }
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      chart.remove();
    };
  }, [points, up, fullScale]);

  const activeValue = hovered?.value ?? latestPoint?.value ?? 0;
  const activeDate = hovered ? formatShortDate(hovered.time) : "Current";

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="eyebrow text-muted-foreground">Hive history</span>
          <span className={cn("num text-sm font-semibold", up ? "text-up" : "text-signal")}>
            {Math.round(activeValue)} / 100
          </span>
          <span className="eyebrow text-muted-foreground">· {activeDate}</span>
          {!fullScale && (
            <span className="eyebrow text-[10px] text-muted-foreground/80">· axis truncated</span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onScaleToggle}
            className={cn(
              "num cursor-pointer rounded-sm border px-2 py-0.5 text-[10px] font-medium transition-colors",
              fullScale
                ? "border-foreground bg-primary text-primary-foreground"
                : "bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {fullScale ? "0–100" : "Full scale"}
          </button>
          <div
            className="inline-flex rounded-sm border bg-background p-0.5 text-xs"
            role="group"
            aria-label="Chart timeframe"
          >
            {(["7D", "30D"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => onRangeChange(key)}
                aria-pressed={range === key}
                className={cn(
                  "num cursor-pointer rounded-xs px-2 py-0.5 text-[10px] font-medium transition-colors",
                  range === key
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {key}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div ref={containerRef} className="w-full" />
    </div>
  );
}

function BleedAreaSparkline({ data, up }: { data: number[]; up: boolean }) {
  const uid = useId().replace(/:/g, "");
  const gradId = `pulse_grad_${uid}`;
  const pts = data.length >= 2 ? data.slice(-20) : [50, 50];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const width = 240;
  const height = 56;
  const topPad = 6;
  const bottomPad = 4;
  const usableH = height - topPad - bottomPad;

  const coords = pts.map((v, idx) => {
    const x = (idx / (pts.length - 1)) * width;
    const y = topPad + (1 - (v - min) / span) * usableH;
    return { x, y };
  });

  const linePath = coords
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const stroke = up ? "#0f7b4d" : "#931717";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className="block h-14 w-full"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.18" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0.01" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="1.6"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MiniPulseCard({
  entity,
  selected,
  arena,
}: {
  entity: Entity;
  selected: boolean;
  arena: Arena | undefined;
}) {
  const up = entity.delta7d >= 0;
  const stats = getHistoryStats(entity.history, entity.hive);

  return (
    <article
      className={cn(
        "relative flex flex-col justify-between overflow-hidden rounded-md border bg-card transition-colors",
        selected ? "border-foreground" : "hover:border-foreground/60",
      )}
    >
      <div className="px-3.5 pt-3 pb-1.5">
        <div className="flex items-start gap-2.5">
          <EntityAvatar entity={entity} size="sm" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-lg leading-tight font-medium">
              <Link
                to="/pulse"
                search={buildPulseSearch(arena, entity.slug)}
                resetScroll={false}
                className="after:absolute after:inset-0"
              >
                {entity.name}
              </Link>
            </h3>
            <p className="eyebrow mt-0.5 text-[10px] text-muted-foreground">
              #{entity.rank} · {entity.arena}
            </p>
          </div>
          <div className="relative z-10 flex shrink-0 items-center gap-1">
            <WatchButton slug={entity.slug} name={entity.name} compact />
            <Link
              to="/entities/$slug"
              params={{ slug: entity.slug }}
              aria-label={`Open ${entity.name} profile`}
              title="Open profile"
              className="inline-flex size-7 items-center justify-center rounded-sm border bg-background text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            >
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-2.5 flex items-baseline justify-between gap-2 border-t pt-2">
          <span className="num text-xl font-medium text-signal">
            {entity.hive}
            <span className="ml-0.5 text-xs font-normal text-muted-foreground">/100</span>
          </span>
          <div className="flex items-baseline gap-2">
            <span className="num text-[11px] text-muted-foreground">
              {stats.min}–{stats.max}
            </span>
            <Delta value={entity.delta7d} className="text-xs font-medium" />
          </div>
        </div>
      </div>

      <BleedAreaSparkline data={entity.history} up={up} />
    </article>
  );
}

function PulsePage() {
  const search = Route.useSearch();
  const { entities, loading } = useWiggleData();
  const [range, setRange] = useState<RangeKey>("30D");
  const [fullScale, setFullScale] = useState(false);

  const arenaIndices = useMemo(() => {
    return ARENAS.map((arena) => {
      const members = entities.filter((e) => e.arena === arena);
      const count = members.length;
      const avgHive = count > 0 ? members.reduce((sum, e) => sum + e.hive, 0) / count : 0;
      const avgDelta = count > 0 ? members.reduce((sum, e) => sum + e.delta7d, 0) / count : 0;
      return {
        arena,
        count,
        avgHive: Math.round(avgHive * 10) / 10,
        avgDelta: Math.round(avgDelta * 10) / 10,
      };
    });
  }, [entities]);

  const activeArena = ARENAS.find(
    (a) => a.toLowerCase() === String(search.arena || "").toLowerCase(),
  );
  const list = activeArena ? entities.filter((e) => e.arena === activeArena) : entities;

  const featured =
    list.find((e) => e.slug.toLowerCase() === String(search.focus || "").toLowerCase()) ?? list[0];

  const tabs: Array<{ label: string; value: Arena | undefined }> = [
    { label: "All arenas", value: undefined },
    ...ARENAS.map((a) => ({ label: a, value: a })),
  ];

  if (!featured) {
    return (
      <>
        <PageHeading
          eyebrow="Pulse"
          title="Attention Curves"
          intro="Compare 30-day Hive Score trajectories and 7-day momentum across the tracked universe."
        />
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          {loading && <LoadingBars className="mx-auto mb-4 size-7" />}
          <p className="text-sm text-muted-foreground">
            {loading ? "Loading live attention curves…" : "No entities tracked in this arena yet."}
          </p>
        </div>
      </>
    );
  }

  const up = featured.delta7d >= 0;
  const stats = getHistoryStats(featured.history, featured.hive);
  const leadPillar = getLeadPillar(featured.pillars);
  const cleanWhy = (featured.drivers?.[0]?.title || featured.why || featured.description).replace(
    /^[^:]{2,28}:\s+/,
    "",
  );

  const others = list.filter((e) => e.slug !== featured.slug);
  const spotlightRow = others.slice(0, 4);
  const remainingGrid = others.slice(4);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-4 pb-12 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="font-display text-3xl leading-none font-medium tracking-[-0.015em] sm:text-4xl">
            Pulse
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Select any entity below to inspect its Hive curve and 30-day range.
          </p>
        </div>
        <span className="eyebrow hidden text-muted-foreground md:inline">
          {list.length} tracked {list.length === 1 ? "entity" : "entities"}
        </span>
      </div>

      {/* Arena Index Headline Strip (real index numbers per arena) */}
      <section aria-label="Arena indices" className="mt-3">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="eyebrow text-[10px] text-muted-foreground">
            Arena indices · average Hive Score (7d change)
          </span>
          {activeArena && (
            <Link
              to="/pulse"
              search={{}}
              resetScroll={false}
              className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Show all arenas
            </Link>
          )}
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {arenaIndices.map((idx) => {
            const isSelected = activeArena === idx.arena;
            const rising = idx.avgDelta >= 0;
            return (
              <Link
                key={idx.arena}
                to="/pulse"
                search={buildPulseSearch(isSelected ? undefined : idx.arena, undefined)}
                resetScroll={false}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-md border bg-card px-3 py-2 transition-colors",
                  isSelected ? "border-signal ring-1 ring-signal/30" : "hover:border-foreground/60",
                )}
              >
                <div className="min-w-0">
                  <span className="eyebrow block truncate text-[10px] text-muted-foreground">
                    {idx.arena} Index
                  </span>
                  <span className="num mt-0.5 block text-lg leading-tight font-semibold text-foreground">
                    {idx.avgHive.toFixed(1)}
                  </span>
                </div>
                <div className="shrink-0 text-right">
                  <span
                    className={cn(
                      "num block text-xs font-semibold",
                      rising ? "text-up" : "text-down",
                    )}
                  >
                    {rising ? "▲" : "▼"}{" "}
                    {rising ? `+${idx.avgDelta.toFixed(1)}` : idx.avgDelta.toFixed(1)}
                  </span>
                  <span className="num text-[10px] text-muted-foreground">{idx.count} ent.</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Editorial underline arena tabs matching Home & Entity Profile */}
      <div
        className="mt-3 flex gap-4 overflow-x-auto overflow-y-hidden border-b [scrollbar-width:none] sm:gap-6 [&::-webkit-scrollbar]:hidden"
        role="tablist"
        aria-label="Filter Pulse by arena"
      >
        {tabs.map((t) => {
          const isSelected = activeArena === t.value;
          return (
            <Link
              key={t.label}
              to="/pulse"
              search={buildPulseSearch(t.value, undefined)}
              role="tab"
              aria-selected={isSelected}
              resetScroll={false}
              className={cn(
                "shrink-0 border-b-2 pb-2 text-sm font-medium transition-colors",
                isSelected
                  ? "border-signal text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </Link>
          );
        })}
      </div>

      {/* Featured Index Card */}
      <section
        aria-label={`Featured index: ${featured.name}`}
        className="mt-4 grid overflow-hidden rounded-md border bg-card lg:grid-cols-[19.5rem_minmax(0,1fr)]"
      >
        <div className="flex flex-col justify-between gap-3 border-b p-4 lg:border-r lg:border-b-0">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="eyebrow text-[10px] text-signal">
                Featured · {hiveLevel(featured.hive)}
              </span>
              <ArenaTag arena={featured.arena} />
            </div>

            <div className="mt-2.5 flex items-center gap-2.5">
              <EntityAvatar entity={featured} size="sm" />
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-display text-2xl leading-none font-medium tracking-[-0.015em]">
                  {featured.name}
                </h2>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{featured.role}</p>
              </div>
              <WatchButton slug={featured.slug} name={featured.name} compact />
            </div>

            <div className="mt-3 flex items-end justify-between gap-3">
              <div>
                <span className="eyebrow block text-[10px] text-muted-foreground">Hive Score</span>
                <div className="mt-0.5 flex items-baseline gap-1">
                  <span className="num text-3xl leading-none font-medium text-signal">
                    {featured.hive}
                  </span>
                  <span className="num text-xs text-muted-foreground">/ 100</span>
                </div>
              </div>
              <div className="text-right">
                <span className="eyebrow block text-[10px] text-muted-foreground">7d change</span>
                <Delta value={featured.delta7d} className="mt-0.5 text-sm font-medium" />
              </div>
            </div>

            <dl className="mt-3 divide-y border-y text-xs">
              <div className="flex items-baseline justify-between gap-3 py-1.5">
                <dt className="eyebrow text-[10px] text-muted-foreground">30d range</dt>
                <dd className="num font-medium text-foreground">
                  {stats.min}–{stats.max}{" "}
                  <span className="font-normal text-muted-foreground">(avg {stats.avg})</span>
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-1.5">
                <dt className="eyebrow text-[10px] text-muted-foreground">Lead signal</dt>
                <dd className="num font-medium text-foreground">
                  {leadPillar ? `${leadPillar.label} · ${leadPillar.score}/100` : "Multi-source"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="border-t pt-2.5">
            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{cleanWhy}</p>
            <Link
              to="/entities/$slug"
              params={{ slug: featured.slug }}
              className="mt-1.5 inline-flex shrink-0 items-center gap-0.5 text-xs font-medium underline underline-offset-4 transition-colors hover:text-signal"
            >
              Open profile <ArrowUpRight className="size-3" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="p-4">
          <FeaturedPulseChart
            data={featured.history}
            up={up}
            range={range}
            onRangeChange={setRange}
            fullScale={fullScale}
            onScaleToggle={() => setFullScale((v) => !v)}
          />
        </div>
      </section>

      {/* 4-card spotlight row */}
      {spotlightRow.length > 0 && (
        <section aria-label="Spotlight entities" className="mt-3.5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {spotlightRow.map((e) => (
              <MiniPulseCard
                key={e.slug}
                entity={e}
                selected={e.slug === featured.slug}
                arena={activeArena}
              />
            ))}
          </div>
        </section>
      )}

      {/* Remaining tracked entities */}
      {remainingGrid.length > 0 && (
        <section aria-labelledby="more-pulse-heading" className="mt-7">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 id="more-pulse-heading" className="font-display text-2xl sm:text-3xl">
              {activeArena ? `More in ${activeArena}` : "All tracked entities"}
            </h2>
            <span className="eyebrow text-muted-foreground">{remainingGrid.length} more</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {remainingGrid.map((e) => (
              <MiniPulseCard
                key={e.slug}
                entity={e}
                selected={e.slug === featured.slug}
                arena={activeArena}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
