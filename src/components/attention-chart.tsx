import { useEffect, useMemo, useRef, useState } from "react";
import {
  AreaSeries,
  ColorType,
  CrosshairMode,
  LineStyle,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type Time,
} from "lightweight-charts";
import { cn } from "@/lib/utils";

type RangeKey = "7D" | "30D" | "ALL";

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
  const slice = range === "7D" ? data.slice(-7) : range === "30D" ? data.slice(-30) : data;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  return slice.map((value, idx) => {
    const daysAgo = slice.length - 1 - idx;
    const d = new Date(today.getTime() - daysAgo * 86_400_000);
    const iso = d.toISOString().slice(0, 10);
    return { time: iso as Time, value };
  });
}

export function AttentionChart({
  data,
  metricLabel = "Hive Score",
  unitSuffix = "/ 100",
}: {
  data: number[];
  metricLabel?: string;
  unitSuffix?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Area"> | null>(null);
  const [range, setRange] = useState<RangeKey>("30D");

  const points = useMemo(() => buildDailySeries(data, range), [data, range]);
  const latestPoint = points[points.length - 1] ?? null;
  const [hovered, setHovered] = useState<{ time: string; value: number } | null>(null);

  useEffect(() => {
    setHovered(null);
  }, [data, range, metricLabel]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || points.length === 0) return;

    const chart = createChart(container, {
      width: container.clientWidth || 600,
      height: 240,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#6e6b65",
        fontFamily: '"Geist Mono", ui-monospace, monospace',
        fontSize: 11,
        attributionLogo: false,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: "rgba(20, 20, 19, 0.08)", style: LineStyle.Dashed },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: "rgba(230, 74, 25, 0.35)",
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: "#141413",
        },
        horzLine: {
          color: "rgba(230, 74, 25, 0.35)",
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: "#141413",
        },
      },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.14, bottom: 0.14 },
      },
      timeScale: {
        borderColor: "rgba(20, 20, 19, 0.1)",
        timeVisible: false,
        fixLeftEdge: true,
        fixRightEdge: true,
      },
      handleScroll: false,
      handleScale: false,
    });

    const series = chart.addSeries(AreaSeries, {
      lineColor: "#e64a19",
      topColor: "rgba(230, 74, 25, 0.22)",
      bottomColor: "rgba(230, 74, 25, 0.01)",
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: true,
      crosshairMarkerVisible: true,
      crosshairMarkerRadius: 4,
      crosshairMarkerBorderColor: "#ffffff",
      crosshairMarkerBackgroundColor: "#e64a19",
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

    chartRef.current = chart;
    seriesRef.current = series;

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
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [points]);

  const activeValue = hovered?.value ?? latestPoint?.value ?? 0;
  const activeDate = hovered ? formatShortDate(hovered.time) : "Current";

  return (
    <figure>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="eyebrow text-muted-foreground">{metricLabel}</span>
          <span className="num font-medium text-foreground">
            {unitSuffix === "%"
              ? `${activeValue.toFixed(1)}%`
              : `${Math.round(activeValue)} ${unitSuffix}`}
          </span>
          <span className="num text-xs text-muted-foreground">· {activeDate}</span>
        </div>
        <div className="inline-flex rounded-sm border bg-background p-0.5 text-xs">
          {(["7D", "30D", "ALL"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={cn(
                "rounded-xs px-2 py-0.5 transition-colors",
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
      <div
        ref={containerRef}
        className="h-60 w-full"
        role="img"
        aria-label={`${metricLabel} history chart`}
      />
    </figure>
  );
}
