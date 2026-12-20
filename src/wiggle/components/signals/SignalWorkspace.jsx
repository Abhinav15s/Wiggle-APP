import React, { useMemo } from "react";
import { ArrowUpRight, Share2, Download, ShieldCheck, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import HiveGraph from "./HiveGraph";
import HivePeerGraph from "./HivePeerGraph";
import {
  SaveSignal,
  EntityBadge,
  categoryNames,
  signalCategory,
  pluralize,
  hiveScoreValue,
  hiveTierLabel,
  HiveDeltaBadge,
  formatSpotPrice,
} from "./SignalVisuals";

const DRIVER_PILLAR_LABELS = {
  news: "News",
  youtube: "YouTube",
  discussion: "Discussion",
};

const HIVE_PILLAR_META = [
  { key: "news", label: "News coverage" },
  { key: "youtube", label: "YouTube" },
  { key: "wikipedia", label: "Wikipedia" },
  { key: "search", label: "Search interest" },
  { key: "discussion", label: "Discussion" },
];

function formatDriverAge(publishedAt) {
  const ts = Date.parse(publishedAt || "");
  if (Number.isNaN(ts)) return "";
  const diffHours = Math.max(0, Math.round((Date.now() - ts) / 3600000));
  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.min(7, Math.round(diffHours / 24));
  return `${diffDays}d ago`;
}

export default function SignalWorkspace({
  signal,
  signals = [],
  onSelectSignal,
  saved,
  onSave,
  onMethodology,
  onReport,
  onShare,
  onDownload,
  preview,
}) {
  const sources = signal.topEvidence || [];
  const drivers = useMemo(() => {
    const raw =
      Array.isArray(signal.hiveDrivers) && signal.hiveDrivers.length > 0
        ? signal.hiveDrivers
        : Array.isArray(signal.hiveData?.drivers)
          ? signal.hiveData.drivers
          : [];
    const nowMs = Date.now();
    const sevenDaysMs = 7 * 24 * 3600 * 1000;
    return raw.filter((d) => {
      if (!d?.title || !d?.url || !d?.publishedAt) return false;
      const ts = Date.parse(d.publishedAt);
      return !Number.isNaN(ts) && nowMs - ts <= sevenDaysMs && ts <= nowMs + 3600 * 1000;
    });
  }, [signal.hiveDrivers, signal.hiveData?.drivers]);
  const pillars = signal.hivePillars || signal.hiveData?.pillars || null;
  const hive = hiveScoreValue(signal);
  const hiveTier = signal.hiveTier || hiveTierLabel(hive);
  const isHiveLive = Boolean(signal.hiveData);
  const hiveDelta7d = signal.hiveDelta7d;
  const hasLiveSpot = Boolean(signal.liveQuoteSource) && typeof signal.currentValue === "number";
  const entityName = signal.name || signal.entityName || signal.observableTicker || signal.title;
  const cat = signalCategory(signal);
  const sharePct =
    typeof signal.hiveSharePct === "number" ? `${signal.hiveSharePct.toFixed(1)}%` : "—";
  const arenaSharePct =
    typeof signal.hiveArenaSharePct === "number"
      ? `${signal.hiveArenaSharePct.toFixed(1)}%`
      : null;
  const totalCount = signal.hiveTotalCount || signals.length || 1;
  const quality = signal.hiveData?.quality;

  const { catPeers, catRank, catSharePct, topPeers } = useMemo(() => {
    const list = (signals.length ? signals : [signal])
      .filter((s) => signalCategory(s) === cat)
      .map((s) => {
        const h = hiveScoreValue(s);
        const weight =
          typeof s.hiveSharePct === "number" && s.hiveSharePct > 0
            ? s.hiveSharePct
            : Math.pow(Math.max(1, h) / 10, 2.4);
        return { signal: s, hive: h, weight };
      })
      .sort((a, b) => b.weight - a.weight);

    const totalWeight = list.reduce((sum, x) => sum + x.weight, 0) || 1;
    const idx = Math.max(
      0,
      list.findIndex((x) => x.signal.id === signal.id),
    );
    const entry = list[idx];
    return {
      catPeers: list.map((x) => ({
        ...x,
        catShare:
          typeof x.signal.hiveArenaSharePct === "number"
            ? x.signal.hiveArenaSharePct
            : Math.round((x.weight / totalWeight) * 1000) / 10,
      })),
      catRank: idx + 1,
      catSharePct:
        typeof entry?.signal?.hiveArenaSharePct === "number"
          ? entry.signal.hiveArenaSharePct
          : entry
            ? Math.round((entry.weight / totalWeight) * 1000) / 10
            : 100,
      topPeers: list
        .filter((x) => x.signal.id !== signal.id)
        .slice(0, 3)
        .map((x) => x.signal),
    };
  }, [signals, signal, cat]);

  return (
    <div className="py-4 sm:py-6 space-y-8">
      {/* 1. Entity Header */}
      <header className="space-y-4">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 sm:gap-x-4">
          <EntityBadge signal={signal} variant="hero" className="row-start-1 row-span-2 self-center" />

          <p className="forecast-eyebrow col-start-2 row-start-1 self-end mb-1 min-w-0 truncate">
            {categoryNames[cat]} · {signal.type || "Entity"}
          </p>

          <h1 className="forecast-detail-heading col-start-2 row-start-2 sm:col-span-2 self-start min-w-0">
            {entityName}
          </h1>

          <div className="col-span-2 row-start-3 mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between gap-2 sm:col-span-1 sm:col-start-3 sm:row-start-1 sm:mt-0 sm:pt-0 sm:border-0 sm:self-end sm:mb-1 shrink-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-muted-foreground sm:hidden">
              {typeof signal.hiveRank === "number"
                ? `Rank #${signal.hiveRank}`
                : `#${catRank} in ${categoryNames[cat]}`}
              {" · "}
              {arenaSharePct || sharePct}
            </span>
            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              <SaveSignal signal={signal} saved={saved} onSave={onSave} />
              <Button
                variant="ghost"
                size="icon"
                className="size-9 sm:size-8 text-muted-foreground hover:text-foreground"
                title="Share entity"
                aria-label="Share entity"
                onClick={onShare}
              >
                <Share2 className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-9 sm:size-8 text-muted-foreground hover:text-foreground"
                title="Download Hive data"
                aria-label="Download Hive data"
                onClick={onDownload}
              >
                <Download className="size-4" />
              </Button>
              <span className="inline-flex items-center gap-1.5 ml-1 px-2.5 py-1 rounded-full border border-border bg-card/80 text-[11px] font-medium text-foreground/90 select-none">
                <span
                  className={`size-1.5 rounded-full ${
                    isHiveLive ? "bg-signal-positive" : "bg-signal-attention"
                  }`}
                />
                {isHiveLive ? "Hive live" : preview ? "Index preview" : "Tracked"}
              </span>
            </div>
          </div>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
          {signal.description}
        </p>

        {/* Share / Hive / Delta Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-[10px] border border-border/75 bg-card/55 px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-signal-attention" />
              <span>Hive attention</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2 tabular-nums">
              <strong className="font-display text-2xl font-semibold text-signal-attention leading-none">
                {hive}
                <span className="text-xs font-mono font-normal text-muted-foreground">/100</span>
              </strong>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span>{hiveTier}</span>
                <HiveDeltaBadge delta={hiveDelta7d} suffix=" (7d)" showZero />
              </span>
            </div>
          </div>

          <div className="rounded-[10px] border border-border/75 bg-card/55 px-3.5 py-3">
            <div className="flex items-center justify-between gap-1.5 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
                <span>Mindshare share</span>
              </span>
              {onMethodology && (
                <button
                  type="button"
                  onClick={onMethodology}
                  className="text-[10.5px] font-medium text-primary hover:underline cursor-pointer"
                >
                  Methodology
                </button>
              )}
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2 tabular-nums">
              <strong className="font-display text-2xl font-semibold text-foreground leading-none">
                {arenaSharePct || sharePct}
              </strong>
              <span className="text-[11px] font-mono text-muted-foreground truncate">
                {arenaSharePct
                  ? `of ${categoryNames[cat]} (${sharePct} of all ${totalCount})`
                  : `of all tracked (${totalCount} entities)`}
              </span>
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-[10px] border border-border/75 bg-card/55 px-3.5 py-3 flex sm:block items-center justify-between gap-3">
            <div className="text-[11px] text-muted-foreground">
              {hasLiveSpot ? "Live market reference" : "Arena standing"}
            </div>
            <div className="sm:mt-1 flex sm:flex-col items-baseline sm:items-start gap-2 sm:gap-0.5 tabular-nums min-w-0">
              {hasLiveSpot ? (
                <>
                  <strong className="text-base font-mono font-semibold text-foreground leading-snug">
                    {formatSpotPrice(signal)}
                  </strong>
                  {typeof signal.change24hPct === "number" && (
                    <span
                      className={`text-[11px] font-mono ${
                        signal.change24hPct >= 0 ? "text-signal-positive" : "text-signal-negative"
                      }`}
                    >
                      {signal.change24hPct >= 0 ? "+" : ""}
                      {signal.change24hPct.toFixed(2)}% (24h)
                    </span>
                  )}
                </>
              ) : (
                <>
                  <strong className="text-base font-mono font-semibold text-foreground leading-snug">
                    #{catRank} in {categoryNames[cat]}
                  </strong>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {catSharePct.toFixed(1)}% of {categoryNames[cat]}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* 2. Why It's Moving (Epic E Drivers Slot) */}
      <section aria-label="Why it's moving" className="rounded-[10px] border border-border/80 bg-card/45 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-display text-base font-semibold">Why it’s moving</h2>
          <span className="text-[11px] font-mono text-muted-foreground">
            7-day attention drivers
          </span>
        </div>

        {drivers.length > 0 ? (
          <div className="divide-y divide-border/50">
            {drivers.slice(0, 5).map((driver, i) => (
              <div key={`${driver.url}-${i}`} className="py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-mono text-muted-foreground">
                    <span className="rounded bg-muted/70 px-1.5 py-0.5 text-[10px] font-medium text-foreground/85">
                      {DRIVER_PILLAR_LABELS[driver.pillar] || driver.pillar}
                    </span>
                    <span>{driver.source}</span>
                    {driver.publishedAt && (
                      <>
                        <span>·</span>
                        <time dateTime={driver.publishedAt}>{formatDriverAge(driver.publishedAt)}</time>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-medium text-foreground mt-1 leading-snug">
                    {driver.title}
                  </p>
                </div>
                <a
                  href={driver.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline shrink-0 mt-1"
                >
                  Read
                  <ArrowUpRight className="size-3.5" />
                </a>
              </div>
            ))}
          </div>
        ) : sources.length > 0 ? (
          <div className="divide-y divide-border/50">
            {sources.slice(0, 4).map((source, i) => (
              <div key={source.id || i} className="py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <span className="text-[10.5px] font-mono text-muted-foreground">
                    {source.category || "Tracked coverage"}
                  </span>
                  <p className="text-sm font-medium text-foreground mt-0.5">
                    {source.claim || source.title}
                  </p>
                  {source.excerpt && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {source.excerpt}
                    </p>
                  )}
                </div>
                {source.sourceUrl && (
                  <a
                    href={source.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline shrink-0 mt-1"
                  >
                    Source
                    <ArrowUpRight className="size-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground leading-relaxed">
            Live coverage drivers and pillar attributions will populate as scheduled snapshots
            collect multi-source telemetry for {entityName}.
          </p>
        )}
      </section>

      {/* 3. Pillar Breakdown & Live Hive Curve */}
      <section aria-label="Attention breakdown" className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-4 items-start">
          <div className="rounded-[10px] border border-border/80 bg-card/45 p-4 sm:p-5">
            <HiveGraph signal={signal} />
          </div>

          <aside className="rounded-[10px] border border-border/80 bg-card/45 p-4 sm:p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold">Attention pillars</h2>
              <p className="text-xs text-muted-foreground mt-1">
                Channel breakdown behind {entityName}’s Hive score.
              </p>
            </div>

            <div className="space-y-2.5 text-xs tabular-nums">
              {HIVE_PILLAR_META.map(({ key, label }) => {
                const rawVal = pillars?.[key];
                const hasVal = typeof rawVal === "number" && Number.isFinite(rawVal);
                return (
                  <div key={key}>
                    <div className="flex justify-between mb-1">
                      <span className="text-muted-foreground">{label}</span>
                      <span className="font-mono font-medium text-foreground">
                        {hasVal ? `${Math.round(rawVal)}/100` : "—"}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-signal-attention rounded-full"
                        style={{ width: `${hasVal ? Math.max(0, Math.min(100, rawVal)) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-border/60 space-y-3 text-xs tabular-nums">
              <div className="font-display text-xs font-semibold text-foreground">
                Signal quality
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-muted-foreground">Signal-to-noise</span>
                  <span className="font-mono font-medium text-foreground">
                    {quality?.signalToNoise ?? "—"}/100
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-signal-positive rounded-full"
                    style={{ width: `${quality?.signalToNoise ?? 0}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-muted-foreground">Voice breadth</span>
                  <span className="font-mono font-medium text-foreground">
                    {quality?.voiceBreadth ?? "—"}/100
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-signal-attention rounded-full"
                    style={{ width: `${quality?.voiceBreadth ?? 0}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-border/60 flex flex-col items-start gap-2">
              <Button
                variant="ghost"
                className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground"
                onClick={onMethodology}
              >
                <ShieldCheck className="size-3.5" />
                Scoring &amp; methodology
              </Button>
              <Button
                variant="ghost"
                className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground"
                onClick={onReport}
              >
                <Info className="size-3.5" />
                Report a concern
              </Button>
            </div>
          </aside>
        </div>
      </section>

      {/* 4. Peer Chart (Below the fold on desktop) */}
      <section aria-label="Peer comparison" className="pt-6 border-t border-border space-y-5">
        <div>
          <h2 className="font-display text-lg font-semibold">
            {entityName} vs. {categoryNames[cat]} peers
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Relative Hive attention trajectory against the top entities in {categoryNames[cat]}.
          </p>
        </div>

        <HivePeerGraph
          primarySignal={signal}
          peerSignals={topPeers}
          categoryLabel={categoryNames[cat]}
          catRank={catRank}
          catSharePct={catSharePct}
        />

        {/* 5. Peer Table */}
        <div className="rounded-[10px] border border-border/80 bg-card/45 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-display text-sm font-semibold">
              {categoryNames[cat]} peer rankings
            </h3>
            <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
              {pluralize(catPeers.length, "entity")}
            </span>
          </div>

          <div className="divide-y divide-border/50">
            {catPeers.map(({ signal: peer, hive: peerHive, catShare }, idx) => {
              const isCurrent = peer.id === signal.id;
              return (
                <button
                  key={peer.id}
                  type="button"
                  onClick={() => onSelectSignal?.(peer)}
                  className={`w-full flex items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-md text-left transition-colors cursor-pointer ${
                    isCurrent ? "bg-primary/10 text-primary" : "hover:bg-muted/40"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="text-[11px] font-mono text-muted-foreground w-5 shrink-0 tabular-nums">
                      #{idx + 1}
                    </span>
                    <EntityBadge signal={peer} className="size-4 text-[9px] shrink-0" />
                    <span className="text-xs font-medium truncate">
                      {peer.name || peer.entityName || peer.observableTicker}
                    </span>
                  </span>
                  <span className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                    <span className="text-[11px] text-muted-foreground">
                      {catShare.toFixed(1)}% of {categoryNames[cat]}
                    </span>
                    <span className="text-signal-attention font-semibold w-8 text-right">
                      {peerHive}/100
                    </span>
                    <span className="w-12 text-right">
                      <HiveDeltaBadge delta={peer.hiveDelta7d} showZero />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
