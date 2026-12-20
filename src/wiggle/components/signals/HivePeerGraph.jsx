import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ColorType,
  CrosshairMode,
  LastPriceAnimationMode,
  LineSeries,
  LineStyle,
  LineType,
  createChart,
} from "lightweight-charts";
import { buildNormalizedHivePoints, formatAxisTime } from "./HiveGraph";
import { hiveScoreValue, HiveDeltaBadge } from "./SignalVisuals";

const PEER_COLORS = ["#f59e0b", "#3b82f6", "#22c58b", "#a855f7"];

export default function HivePeerGraph({
  primarySignal,
  peerSignals = [],
  categoryLabel = "Category",
  catRank = 1,
  catSharePct = 100,
}) {
  const [range, setRange] = useState("30D");
  const [hiddenIds, setHiddenIds] = useState(() => new Set());
  const [hoveredMap, setHoveredMap] = useState(null);

  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesMapRef = useRef(new Map());
  const boundsRef = useRef({ minValue: 0, maxValue: 100 });
  const pointCountRef = useRef(0);

  const comparedSignals = useMemo(
    () => [primarySignal, ...peerSignals].filter(Boolean).slice(0, 4),
    [primarySignal, peerSignals],
  );

  // Reset hidden series & hover state whenever primary entity or timeframe changes
  useEffect(() => {
    setHiddenIds(new Set());
    setHoveredMap(null);
  }, [primarySignal?.id]);

  useEffect(() => {
    setHoveredMap(null);
  }, [range]);

  const { tracks, scaleBounds, maxPointCount } = useMemo(() => {
    const sliceLen =
      range === "7D"
        ? 8
        : range === "14D"
          ? 15
          : range === "30D"
            ? 30
            : primarySignal?.hiveData?.history?.length || 30;

    const built = comparedSignals.map((sig, idx) => {
      const { points } = buildNormalizedHivePoints(sig, sliceLen);
      return {
        signal: sig,
        id: sig.id,
        name: sig.entityName || sig.observableTicker || sig.title,
        color: PEER_COLORS[idx % PEER_COLORS.length],
        isPrimary: idx === 0,
        liveHive: hiveScoreValue(sig),
        delta7d: sig.hiveDelta7d,
        points,
      };
    });

    const visibleVals = [];
    let maxLen = 0;
    for (const track of built) {
      if (track.points.length > maxLen) maxLen = track.points.length;
      if (!hiddenIds.has(track.id)) {
        for (const p of track.points) visibleVals.push(p.value);
      }
    }

    let minValue = 0;
    let maxValue = 100;
    if (visibleVals.length > 0) {
      const rawMin = Math.min(...visibleVals);
      const rawMax = Math.max(...visibleVals);
      minValue = Math.max(0, Math.floor((rawMin - 8) / 10) * 10);
      maxValue = Math.min(100, Math.ceil((rawMax + 8) / 10) * 10);
      if (maxValue - minValue < 30) {
        const deficit = 30 - (maxValue - minValue);
        minValue = Math.max(0, Math.floor((minValue - deficit / 2) / 10) * 10);
        maxValue = Math.min(100, minValue + 30);
        if (maxValue - minValue < 30) {
          minValue = Math.max(0, maxValue - 30);
        }
      }
    }

    return {
      tracks: built,
      scaleBounds: { minValue, maxValue },
      maxPointCount: maxLen,
    };
  }, [comparedSignals, range, hiddenIds, primarySignal]);

  boundsRef.current = scaleBounds;
  pointCountRef.current = maxPointCount;
  const hasData = tracks.some((t) => t.points.length > 1);

  const fitWithBreathingRoom = (chart, count) => {
    if (!chart || count < 2) return;
    const rightPad = Math.max(1.8, Math.round(count * 0.038 * 10) / 10);
    chart.timeScale().setVisibleLogicalRange({
      from: 0,
      to: count - 1 + rightPad,
    });
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !hasData) return undefined;

    const autoscaleProvider = () => ({
      priceRange: {
        minValue: boundsRef.current.minValue,
        maxValue: boundsRef.current.maxValue,
      },
    });

    const chart = createChart(container, {
      width: container.clientWidth || 640,
      height: container.clientHeight || 280,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#787c85",
        fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif',
        fontSize: 11,
        attributionLogo: false,
      },
      localization: {
        timeFormatter: (time) => formatAxisTime(time),
      },
      grid: {
        vertLines: { visible: false },
        horzLines: {
          color: "rgba(255, 255, 255, 0.085)",
          style: LineStyle.Dotted,
        },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: "rgba(255, 255, 255, 0.2)",
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: "#23262d",
        },
        horzLine: {
          visible: false,
          labelVisible: false,
        },
      },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.08, bottom: 0.08 },
        entireTextOnly: true,
      },
      timeScale: {
        borderVisible: false,
        fixLeftEdge: true,
        fixRightEdge: false,
        tickMarkFormatter: (time) => formatAxisTime(time),
      },
      handleScroll: false,
      handleScale: false,
    });

    const map = new Map();
    tracks.forEach((track) => {
      const series = chart.addSeries(LineSeries, {
        color: track.color,
        lineWidth: track.isPrimary ? 2.5 : 1.75,
        lineType: LineType.Simple,
        crosshairMarkerVisible: true,
        crosshairMarkerRadius: track.isPrimary ? 4.5 : 3.5,
        crosshairMarkerBorderColor: "#14161a",
        crosshairMarkerBackgroundColor: track.color,
        crosshairMarkerBorderWidth: 2,
        lastPriceAnimation: track.isPrimary
          ? LastPriceAnimationMode.Continuous
          : LastPriceAnimationMode.Disabled,
        priceLineVisible: false,
        lastValueVisible: false,
        autoscaleInfoProvider: autoscaleProvider,
        priceFormat: {
          type: "custom",
          minMove: 1,
          formatter: (val) => String(Math.round(val)),
        },
      });
      map.set(track.id, series);
    });

    chartRef.current = chart;
    seriesMapRef.current = map;

    chart.subscribeCrosshairMove((param) => {
      if (!param?.time || !param.seriesData) {
        setHoveredMap(null);
        return;
      }
      const values = {};
      let found = false;
      for (const [id, series] of map.entries()) {
        const pt = param.seriesData.get(series);
        if (pt && typeof pt.value === "number") {
          values[id] = Math.round(pt.value);
          found = true;
        }
      }
      setHoveredMap(found ? { date: formatAxisTime(param.time), values } : null);
    });

    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (rect && rect.width > 0 && rect.height > 0) {
          chart.resize(Math.floor(rect.width), Math.floor(rect.height));
          fitWithBreathingRoom(chart, pointCountRef.current);
        }
      });
      observer.observe(container);
    }

    return () => {
      observer?.disconnect();
      map.clear();
      seriesMapRef.current = new Map();
      chartRef.current = null;
      chart.remove();
    };
  }, [hasData, comparedSignals.map((s) => s.id).join(",")]);

  useEffect(() => {
    const chart = chartRef.current;
    const map = seriesMapRef.current;
    if (!chart || map.size === 0) return;

    for (const track of tracks) {
      const series = map.get(track.id);
      if (!series) continue;
      if (track.points.length >= 2) {
        series.setData(track.points);
      }
      series.applyOptions({ visible: !hiddenIds.has(track.id) });
    }
    fitWithBreathingRoom(chart, maxPointCount);
  }, [tracks, hiddenIds, maxPointCount]);

  const toggleTrack = (id) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else if (next.size < tracks.length - 1) {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <figure className="min-w-0">
      <figcaption className="sr-only">
        Peer Hive comparison for {tracks.map((t) => `${t.name} (${t.liveHive}/100)`).join(", ")}.
      </figcaption>

      {/* Multi-entity legend row + Wiggle watermark */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 min-w-0">
          {tracks.map((track) => {
            const isHidden = hiddenIds.has(track.id);
            const displayVal =
              hoveredMap && typeof hoveredMap.values[track.id] === "number"
                ? hoveredMap.values[track.id]
                : track.liveHive;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => toggleTrack(track.id)}
                aria-pressed={!isHidden}
                className={`inline-flex items-center gap-1.5 text-xs transition-opacity cursor-pointer ${
                  isHidden ? "opacity-35 hover:opacity-70" : "opacity-100"
                }`}
              >
                <span
                  className="size-2 rounded-full shrink-0"
                  style={{ backgroundColor: track.color }}
                />
                <span className={track.isPrimary ? "text-foreground font-medium" : "text-muted-foreground"}>
                  {track.name}
                </span>
                <strong className="font-mono font-semibold text-foreground tabular-nums">
                  {displayVal}
                </strong>
                {track.isPrimary && !hoveredMap && <HiveDeltaBadge delta={track.delta7d} />}
              </button>
            );
          })}
          {hoveredMap?.date && (
            <span className="text-xs font-mono text-muted-foreground tabular-nums">
              {hoveredMap.date}
            </span>
          )}
        </div>

        <span
          aria-hidden="true"
          className="font-display font-bold text-base sm:text-xl tracking-tight text-foreground/35 select-none pointer-events-none leading-none shrink-0"
        >
          Wiggle
        </span>
      </div>

      {/* Open TradingView multi-series canvas */}
      <div
        className="relative h-[240px] sm:h-[285px] w-full min-w-0 overflow-hidden touch-pan-y"
        onMouseLeave={() => setHoveredMap(null)}
      >
        <span
          aria-hidden="true"
          className="absolute right-1 top-1 z-10 text-[10px] font-mono text-muted-foreground/80 pointer-events-none select-none"
        >
          Hive score
        </span>
        {hasData ? (
          <div ref={containerRef} className="w-full h-full min-w-0" />
        ) : (
          <div className="h-full flex items-center justify-center border border-dashed border-border/60 rounded text-xs text-muted-foreground">
            Syncing peer Hive curves…
          </div>
        )}
      </div>

      {/* Footer: category rank + timeframe selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-2 pt-3 border-t border-border text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground font-mono tabular-nums">
          <span className="text-foreground/90 font-medium">
            #{catRank} in {categoryLabel}
          </span>
          <span>{catSharePct.toFixed(1)}% of {categoryLabel} Hive</span>
        </div>

        {hasData && (
          <div className="flex items-center gap-0.5 sm:gap-1" role="group" aria-label="Chart timeframe">
            {["7D", "14D", "30D", "ALL"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                aria-pressed={range === r}
                className={`min-h-8 sm:min-h-7 px-2.5 rounded text-xs font-mono tracking-tight transition-colors cursor-pointer ${
                  range === r
                    ? "text-foreground font-semibold bg-muted/60 sm:bg-transparent"
                    : "text-muted-foreground hover:text-foreground/85"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        )}
      </div>
    </figure>
  );
}
