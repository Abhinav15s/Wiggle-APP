export function AttentionChart({ data }: { data: number[] }) {
  const W = 600;
  const H = 200;
  const pad = 10;
  const min = Math.max(0, Math.min(...data) - 8);
  const max = Math.min(100, Math.max(...data) + 8);
  const span = max - min || 1;
  const x = (i: number) => (i / Math.max(1, data.length - 1)) * W;
  const y = (v: number) => H - pad - ((v - min) / span) * (H - pad * 2);
  const line = data
    .map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
    .join(" ");
  const area = `${line} L${W},${H} L0,${H} Z`;
  const last = data[data.length - 1] ?? 0;
  const lastY = y(last);
  const weekStart = Math.max(0, data.length - 8);
  return (
    <figure>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="h-52 w-full"
          role="img"
          aria-label="Hive score over the last 30 days"
        >
          {[0.25, 0.5, 0.75].map((t) => (
            <line
              key={t}
              x1="0"
              x2={W}
              y1={H * t}
              y2={H * t}
              className="stroke-border"
              strokeDasharray="2 4"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <rect
            x={x(weekStart)}
            y="0"
            width={W - x(weekStart)}
            height={H}
            className="fill-signal/8"
          />
          <path d={area} className="fill-signal/15" />
          <path
            d={line}
            fill="none"
            strokeWidth="2"
            className="stroke-signal"
            vectorEffect="non-scaling-stroke"
          />
          <circle cx={W} cy={lastY} r="3.5" className="fill-signal" />
        </svg>
        <span className="num pointer-events-none absolute left-0 top-0 text-[10px] text-muted-foreground">
          {Math.round(max)}
        </span>
        <span className="num pointer-events-none absolute bottom-1 left-0 text-[10px] text-muted-foreground">
          {Math.round(min)}
        </span>
        <span className="num absolute right-0 top-0 rounded-sm bg-signal px-1.5 py-0.5 text-xs text-signal-foreground">
          {last}
        </span>
      </div>
      <figcaption className="num mt-2 flex justify-between text-xs text-muted-foreground">
        <span>30 days ago</span>
        <span>Shaded: last 7 days</span>
        <span>Today</span>
      </figcaption>
    </figure>
  );
}
