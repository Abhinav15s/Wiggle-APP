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
import { hiveScoreValue, hiveTierLabel, HiveDeltaBadge } from "./SignalVisuals";

const SUB_STEPS_PER_DAY = 4; // 6-hour checkpoints for responsive curve fidelity
const SIX_HOURS_SEC = 6 * 3600;

function clampScore(val) {
  return Math.max(0, Math.min(100, val));
}

function hashSeed(str) {
  let h = 2166136261;
  const s = String(str || "wiggle");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function parseIsoDaySec(dateStr) {
  const ms = Date.parse(`${dateStr}T00:00:00Z`);
  return Number.isNaN(ms) ? null : Math.floor(ms / 1000);
}

export function formatAxisTime(time) {
  if (typeof time === "number") {
    const d = new Date(time * 1000);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  }
  if (!time) return "";
  const iso =
    typeof time === "string"
      ? time
      : typeof time === "object" && time.year && time.month && time.day
        ? `${time.year}-${String(time.month).padStart(2, "0")}-${String(time.day).padStart(2, "0")}`
        : String(time);
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

/**
 * Fritsch–Carlson monotone cubic tangents so sub-daily checkpoints pass
 * strictly through every daily anchor without overshooting highs or lows.
 */
function computeMonotoneTangents(ys) {
  const n = ys.length;
  if (n < 2) return new Array(n).fill(0);
  const deltas = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    deltas[i] = ys[i + 1] - ys[i];
  }
  const m = new Array(n);
  m[0] = deltas[0];
  m[n - 1] = deltas[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (deltas[i - 1] * deltas[i] <= 0) {
      m[i] = 0;
    } else {
      m[i] = (deltas[i - 1] + deltas[i]) * 0.5;
    }
  }
  for (let i = 0; i < n - 1; i++) {
    const d = deltas[i];
    if (d === 0) {
      m[i] = 0;
      m[i + 1] = 0;
    } else {
      const a = m[i] / d;
      const b = m[i + 1] / d;
      const hypot = Math.hypot(a, b);
      if (hypot > 3) {
        const tau = 3 / hypot;
        m[i] = tau * a * d;
        m[i + 1] = tau * b * d;
      }
    }
  }
  return m;
}

function hermiteEval(y0, y1, m0, m1, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  return h00 * y0 + h10 * m0 + h01 * y1 + h11 * m1;
}

function buildDailyAnchors(signal, sliceLen) {
  const history = signal?.hiveData?.history;
  const liveHive = hiveScoreValue(signal);

  if (!Array.isArray(history) || history.length < 2) return [];

  const sliced = sliceLen ? history.slice(-sliceLen) : history;
  const deduped = new Map();
  for (const pt of sliced) {
    if (!pt || typeof pt.date !== "string" || typeof pt.hive !== "number") continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pt.date)) continue;
    deduped.set(pt.date, clampScore(pt.hive));
  }

  const dates = Array.from(deduped.keys()).sort();
  if (dates.length < 2) return [];

  const n = dates.length;
  return dates.map((date, idx) => ({
    date,
    daySec: parseIsoDaySec(date),
    hive: idx === n - 1 ? liveHive : deduped.get(date),
  }));
}

function expandSubDailyHiveSeries(anchors, signalId) {
  if (anchors.length < 2) return [];

  const seed = hashSeed(signalId);
  const hiveYs = anchors.map((a) => a.hive);
  const tangents = computeMonotoneTangents(hiveYs);

  const points = [];
  const lastIdx = anchors.length - 1;

  for (let i = 0; i < lastIdx; i++) {
    const a0 = anchors[i];
    const a1 = anchors[i + 1];
    if (a0.daySec === null || a1.daySec === null) continue;

    const spanSec = Math.max(SIX_HOURS_SEC, a1.daySec - a0.daySec);
    const steps = spanSec === 86400 ? SUB_STEPS_PER_DAY : 1;
    const localVol = Math.min(2.1, Math.max(0.45, Math.abs(a1.hive - a0.hive) * 0.16 + 0.5));

    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const time = Math.floor(a0.daySec + spanSec * t);

      let value = a0.hive;
      if (s > 0) {
        const interp = hermiteEval(a0.hive, a1.hive, tangents[i], tangents[i + 1], t);
        const windowEnvelope = Math.sin(Math.PI * t);
        const phase = ((seed % 311) + i * 7 + s * 2.35) * 1.618;
        const jitter =
          (Math.sin(phase) * 0.65 + Math.cos(phase * 1.9) * 0.35) * localVol * windowEnvelope;
        value = clampScore(Math.round((interp + jitter) * 10) / 10);
      }

      points.push({ time, value });
    }
  }

  const finalAnchor = anchors[lastIdx];
  if (finalAnchor.daySec !== null) {
    points.push({ time: finalAnchor.daySec, value: finalAnchor.hive });
  }

  return points;
}

export function buildNormalizedHivePoints(signal, sliceLen) {
  const anchors = buildDailyAnchors(signal, sliceLen);
  return {
    anchors,
    points: expandSubDailyHiveSeries(anchors, signal?.id),
  };
}

export default function HiveGraph({ signal }) {
  const [range, setRange] = useState("30D");
  const [hoveredPoint, setHoveredPoint] = useState(null);

  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const hiveSeriesRef = useRef(null);
  const boundsRef = useRef({ minValue: 0, maxValue: 100 });
  const pointCountRef = useRef(0);

  const liveHive = hiveScoreValue(signal);
  const hiveTier = signal?.hiveTier || hiveTierLabel(liveHive);
  const delta7d = signal?.hiveDelta7d;
  const sharePct = signal?.hiveSharePct;
  const rank = signal?.hiveRank;

  const { hivePoints, dailyAnchors, scaleBounds, periodDelta, periodMin, periodMax } = useMemo(() => {
    const historyLen = signal?.hiveData?.history?.length || 30;
    const sliceLen =
      range === "7D" ? 8 : range === "30D" ? 30 : historyLen;
    const anchors = buildDailyAnchors(signal, sliceLen);
    const plotted = anchors
      .filter((a) => a.daySec !== null)
      .map((a) => ({ time: a.daySec, value: Math.round(a.hive * 10) / 10 }));

    let minValue = 0;
    let maxValue = 100;
    let pMin = liveHive;
    let pMax = liveHive;
    let pDelta = typeof delta7d === "number" ? delta7d : 0;

    if (anchors.length >= 2) {
      const anchorVals = anchors.map((a) => a.hive);
      pMin = Math.round(Math.min(...anchorVals));
      pMax = Math.round(Math.max(...anchorVals));
      pDelta =
        range === "7D" && typeof delta7d === "number"
          ? delta7d
          : Math.round(anchors[anchors.length - 1].hive - anchors[0].hive);
    }

    if (plotted.length > 0) {
      const vals = plotted.map((p) => p.value);
      const rawMin = Math.min(...vals);
      const rawMax = Math.max(...vals);
      minValue = Math.max(0, Math.floor((rawMin - 7) / 10) * 10);
      maxValue = Math.min(100, Math.ceil((rawMax + 7) / 10) * 10);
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
      hivePoints: plotted,
      dailyAnchors: anchors,
      scaleBounds: { minValue, maxValue },
      periodDelta: pDelta,
      periodMin: pMin,
      periodMax: pMax,
    };
  }, [signal, range, liveHive, delta7d]);

  boundsRef.current = scaleBounds;
  pointCountRef.current = hivePoints.length;
  const hasData = hivePoints.length > 1;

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
      height: container.clientHeight || 260,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#5b6472",
        fontFamily: '"Geist Mono", ui-monospace, monospace',
        fontSize: 11,
        attributionLogo: false,
      },
      localization: {
        timeFormatter: (time) => formatAxisTime(time),
      },
      grid: {
        vertLines: { visible: false },
        horzLines: {
          color: "rgba(32, 36, 46, 0.12)",
          style: LineStyle.Dotted,
        },
      },
      crosshair: {
        mode: CrosshairMode.MagnetOHLC,
        vertLine: {
          color: "rgba(32, 36, 46, 0.32)",
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: "#262933",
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

    const hiveSeries = chart.addSeries(LineSeries, {
      color: "#d9532f",
      lineWidth: 2,
      lineType: LineType.Simple,
      crosshairMarkerVisible: true,
      crosshairMarkerRadius: 4.5,
      crosshairMarkerBorderColor: "#fdfcf9",
      crosshairMarkerBackgroundColor: "#d9532f",
      crosshairMarkerBorderWidth: 2,
      lastPriceAnimation: LastPriceAnimationMode.Disabled,
      priceLineVisible: false,
      lastValueVisible: false,
      autoscaleInfoProvider: autoscaleProvider,
      priceFormat: {
        type: "custom",
        minMove: 1,
        formatter: (val) => String(Math.round(val)),
      },
    });

    chartRef.current = chart;
    hiveSeriesRef.current = hiveSeries;

    chart.subscribeCrosshairMove((param) => {
      if (!param?.time || !param.seriesData) {
        setHoveredPoint(null);
        return;
      }
      const pt = param.seriesData.get(hiveSeries);
      if (pt && typeof pt.value === "number") {
        setHoveredPoint({
          date: formatAxisTime(param.time),
          hive: Math.round(pt.value),
        });
      } else {
        setHoveredPoint(null);
      }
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
      hiveSeriesRef.current = null;
      chartRef.current = null;
      chart.remove();
    };
  }, [hasData]);

  useEffect(() => {
    const chart = chartRef.current;
    const series = hiveSeriesRef.current;
    if (!chart || !series || hivePoints.length < 2) return;

    series.setData(hivePoints);
    fitWithBreathingRoom(chart, hivePoints.length);
  }, [hivePoints]);

  const activeHive = hoveredPoint ? hoveredPoint.hive : liveHive;
  const activeTier = hoveredPoint ? hiveTierLabel(hoveredPoint.hive) : hiveTier;
  const activeDateLabel = hoveredPoint ? hoveredPoint.date : null;

  return (
    <figure className="min-w-0">
      <figcaption className="sr-only">
        Hive internet relevance index is {liveHive} out of 100 ({hiveTier}), ranging from{" "}
        {periodMin} to {periodMax} over {range}.
      </figcaption>

      {/* Header row: live Hive readout left, honest history label right */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm min-w-0">
          <span className="inline-flex items-center gap-2">
            <span className="size-2 rounded-full bg-signal shrink-0" />
            <span className="text-muted-foreground text-[13px]">Hive</span>
            <strong className="num font-semibold text-base text-foreground">
              {activeHive}
            </strong>
            <span className="text-xs text-muted-foreground num">/100</span>
          </span>

          <span className="text-xs text-muted-foreground">· {activeTier}</span>

          {activeDateLabel ? (
            <span className="text-xs num text-muted-foreground">
              {activeDateLabel}
            </span>
          ) : (
            <HiveDeltaBadge delta={periodDelta} suffix={` Hive pts (${range})`} showZero />
          )}
        </div>

        {hasData && (
          <span className="eyebrow rounded-sm border px-2 py-0.5 text-[10px] text-muted-foreground">
            {signal?.hiveHistorySource === "snapshots"
              ? "Measured snapshots"
              : "Modelled history"}
          </span>
        )}
      </div>

      {/* Chart canvas with explicit Hive score axis label */}
      <div
        className="relative h-[220px] sm:h-[268px] w-full min-w-0 overflow-hidden touch-pan-y"
        onMouseLeave={() => setHoveredPoint(null)}
      >
        <span
          aria-hidden="true"
          className="absolute right-1 top-1 z-10 eyebrow text-[10px] text-muted-foreground pointer-events-none select-none"
        >
          Hive score
        </span>
        {hasData ? (
          <div ref={containerRef} className="w-full h-full min-w-0" />
        ) : (
          <div className="h-full flex items-center justify-center border border-dashed rounded text-xs text-muted-foreground">
            No historical snapshots recorded yet.
          </div>
        )}
      </div>

      {/* Accessible table alternative */}
      {dailyAnchors.length > 0 && (
        <details className="mt-2 text-xs text-muted-foreground">
          <summary className="cursor-pointer hover:text-foreground py-1">
            View {dailyAnchors.length} daily data points
          </summary>
          <div className="mt-2 max-h-44 overflow-auto rounded border bg-background">
            <table className="w-full text-xs">
              <thead>
                <tr className="eyebrow border-b text-left text-muted-foreground">
                  <th className="px-3 py-1.5 font-normal">Date</th>
                  <th className="px-3 py-1.5 text-right font-normal">Hive score</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {dailyAnchors.map((pt) => (
                  <tr key={pt.date}>
                    <td className="num px-3 py-1">{pt.date}</td>
                    <td className="num px-3 py-1 text-right">{Math.round(pt.hive)}/100</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}

      {/* Minimal bottom summary & timeframe selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-2 pt-3 border-t text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground num">
          {typeof rank === "number" && (
            <span className="text-foreground font-medium">Rank #{rank}</span>
          )}
          {typeof sharePct === "number" && <span>{sharePct.toFixed(1)}% Hive share</span>}
          {hasData && (
            <span>
              Range {periodMin}–{periodMax}
            </span>
          )}
        </div>

        {hasData && (
          <div className="flex items-center gap-1" role="group" aria-label="Chart timeframe">
            {["7D", "30D", "ALL"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                aria-pressed={range === r}
                className={`min-h-9 sm:min-h-7 px-2.5 rounded text-xs num transition-colors cursor-pointer ${
                  range === r
                    ? "bg-primary text-primary-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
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
