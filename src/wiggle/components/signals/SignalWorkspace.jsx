import React, { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Check, Info, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import HiveGraph from "./HiveGraph";
import HivePeerGraph from "./HivePeerGraph";
import {
  ArenaTag,
  SaveSignal,
  EntityBadge,
  categoryNames,
  signalCategory,
  pluralize,
  hiveScoreValue,
  hiveTierLabel,
  HiveDeltaBadge,
} from "./SignalVisuals";

const DRIVER_PILLAR_LABELS = {
  news: "News",
  youtube: "YouTube",
  discussion: "Discussion",
};

const HIVE_PILLAR_META = [
  { key: "news", label: "News coverage", note: "24h & 7d publisher-weighted articles" },
  { key: "youtube", label: "YouTube", note: "Weekly video views & creator breadth" },
  { key: "wikipedia", label: "Wikipedia", note: "Daily human readership vs 30d baseline" },
  { key: "search", label: "Search interest", note: "Autocomplete breadth & daily trends" },
  { key: "discussion", label: "Discussion", note: "Hacker News stories, points & comments" },
];

const nameCollator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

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
  feedback = "",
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
  const entityName = signal.name || signal.entityName || signal.observableTicker || signal.title;
  const cat = signalCategory(signal);
  const sharePct =
    typeof signal.hiveSharePct === "number" ? `${signal.hiveSharePct.toFixed(1)}%` : "—";
  const arenaSharePct =
    typeof signal.hiveArenaSharePct === "number"
      ? `${signal.hiveArenaSharePct.toFixed(1)}%`
      : null;
  const totalCount = signal.hiveTotalCount || signals.length || 1;

  const { catPeers, catRank, catSharePct, topPeers } = useMemo(() => {
    const list = (signals.length ? signals : [signal])
      .filter((s) => signalCategory(s) === cat)
      .map((s) => {
        const h = hiveScoreValue(s);
        const weight =
          typeof s.hiveSharePct === "number" && s.hiveSharePct > 0
            ? s.hiveSharePct
            : Math.pow(Math.max(1, h) / 10, 2.4);
        const delta = typeof s.hiveDelta7d === "number" ? Math.round(s.hiveDelta7d) : 0;
        const name = s.name || s.entityName || s.observableTicker || s.title || "";
        return { signal: s, hive: h, weight, delta, name };
      })
      .sort(
        (a, b) =>
          b.weight - a.weight ||
          b.hive - a.hive ||
          b.delta - a.delta ||
          nameCollator.compare(a.name, b.name),
      );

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

  const copied = feedback.toLowerCase().includes("copied");

  return (
    <article className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-10">
      {/* 1. Entity-First Header */}
      <header className="space-y-6 border-b pb-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-start">
          <EntityBadge signal={signal} variant="hero" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="eyebrow text-muted-foreground">{signal.type || "Entity"}</span>
              <ArenaTag arena={cat} />
              <span className="eyebrow inline-flex items-center gap-1.5 text-muted-foreground">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${isHiveLive ? "bg-up" : "bg-signal"}`}
                />
                {isHiveLive ? "Live" : preview ? "Preview" : "Tracked"}
              </span>
            </div>
            <h1 className="mt-2 font-display text-5xl leading-none sm:text-6xl text-foreground">
              {entityName}
            </h1>
            {signal.description && (
              <p className="mt-3 max-w-2xl text-base text-muted-foreground leading-relaxed">
                {signal.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <SaveSignal signal={signal} saved={saved} onSave={onSave} showLabel />
            <Button
              type="button"
              variant="outline"
              onClick={onShare}
              className="min-h-10 sm:min-h-9 px-3 gap-2 text-sm bg-card hover:bg-accent"
            >
              {copied ? (
                <Check aria-hidden="true" className="size-4 text-up" />
              ) : (
                <Share2 aria-hidden="true" className="size-4" />
              )}
              <span>{copied ? "Link copied" : "Share"}</span>
            </Button>
          </div>
        </div>

        {/* 4 Big Tabular Stats */}
        <div className="grid gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-card p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="eyebrow text-muted-foreground">Attention Share</p>
              <Link
                to="/methodology"
                className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
              >
                Methodology
              </Link>
            </div>
            <p className="num mt-2 text-4xl text-foreground">{arenaSharePct || sharePct}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {arenaSharePct
                ? `of ${categoryNames[cat]} (${sharePct} of all ${totalCount})`
                : `of all tracked (${totalCount} entities)`}
            </p>
          </div>

          <div className="bg-card p-5">
            <p className="eyebrow text-muted-foreground">Hive / 100</p>
            <p className="num mt-2 text-4xl text-signal">{hive}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {hiveTier} · 80+ Surging · 60+ Hot
            </p>
          </div>

          <div className="bg-card p-5">
            <p className="eyebrow text-muted-foreground">Hive pts · 7d</p>
            <div className="mt-2">
              <HiveDeltaBadge
                delta={hiveDelta7d}
                suffix=" pts"
                className="text-4xl font-normal [&_svg]:size-7"
              />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Change against 7 days ago</p>
          </div>

          <div className="bg-card p-5">
            <p className="eyebrow text-muted-foreground">Rank in {categoryNames[cat]}</p>
            <p className="num mt-2 text-4xl text-foreground">
              #{catRank}
              <span className="text-base text-muted-foreground ml-1.5">/ {catPeers.length}</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {catSharePct.toFixed(1)}% of {categoryNames[cat]} attention
            </p>
          </div>
        </div>
      </header>

      {/* 2. Why It's Moving (Top 3-5 Drivers) */}
      <section aria-label="Why it's moving" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-3xl text-foreground">Why it’s moving</h2>
          <span className="eyebrow text-muted-foreground">7-day linked drivers</span>
        </div>

        <div className="rounded-md border border-l-2 border-l-signal bg-card p-5">
          {drivers.length > 0 ? (
            <ul className="divide-y">
              {drivers.slice(0, 5).map((driver, i) => (
                <li
                  key={`${driver.url}-${i}`}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="eyebrow rounded-sm border px-1.5 py-0.5 text-foreground">
                        {DRIVER_PILLAR_LABELS[driver.pillar] || driver.pillar}
                      </span>
                      <span className="font-medium text-foreground">{driver.source}</span>
                      {driver.publishedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <time dateTime={driver.publishedAt} className="num">
                            {formatDriverAge(driver.publishedAt)}
                          </time>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-medium text-foreground mt-1.5 leading-snug">
                      {driver.title}
                    </p>
                  </div>
                  <a
                    href={driver.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 min-h-10 sm:min-h-8 text-xs font-medium text-signal hover:underline underline-offset-4 shrink-0"
                  >
                    <span>Source</span>
                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          ) : sources.length > 0 ? (
            <ul className="divide-y">
              {sources.slice(0, 4).map((source, i) => (
                <li
                  key={source.id || i}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <span className="eyebrow text-muted-foreground">
                      {source.category || "Tracked coverage"}
                    </span>
                    <p className="text-sm font-medium text-foreground mt-1">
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
                      className="inline-flex items-center gap-1 min-h-10 sm:min-h-8 text-xs font-medium text-signal hover:underline underline-offset-4 shrink-0"
                    >
                      <span>Source</span>
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground leading-relaxed">
              No linked news, video, or discussion drivers recorded for {entityName} in the past 7
              days.
            </p>
          )}
        </div>
      </section>

      {/* 3. Pillar Breakdown */}
      <section aria-label="Attention pillar breakdown" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-3xl text-foreground">What drives the score</h2>
            <p className="text-sm text-muted-foreground mt-1">
              The five attention pillars behind {entityName}’s Hive score.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            {onMethodology && (
              <button
                type="button"
                onClick={onMethodology}
                className="text-muted-foreground hover:text-foreground underline underline-offset-4 cursor-pointer"
              >
                Scoring weights
              </button>
            )}
            <button
              type="button"
              onClick={onReport}
              className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground underline underline-offset-4 cursor-pointer"
            >
              <Info aria-hidden="true" className="size-3.5" />
              <span>Report a concern</span>
            </button>
          </div>
        </div>

        <div className="grid gap-4 rounded-md border bg-card p-5 sm:grid-cols-2 lg:grid-cols-5">
          {HIVE_PILLAR_META.map(({ key, label, note }) => {
            const rawVal = pillars?.[key];
            const hasVal = typeof rawVal === "number" && Number.isFinite(rawVal);
            return (
              <div key={key} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">{label}</span>
                  <span className="num text-sm font-medium text-foreground">
                    {hasVal ? `${Math.round(rawVal)}/100` : "Unavailable"}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-signal"
                    style={{ width: `${hasVal ? Math.max(0, Math.min(100, rawVal)) : 0}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">{note}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. History Chart */}
      <section aria-label="Attention history" className="space-y-4">
        <div>
          <h2 className="font-display text-3xl text-foreground">Attention history</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Hive score (0–100) trajectory over 7D, 30D, and all available history.
          </p>
        </div>
        <div className="rounded-md border bg-card p-5">
          <HiveGraph signal={signal} />
        </div>
      </section>

      {/* 5. Peer Comparison */}
      <section aria-label="Peer comparison" className="pt-8 border-t space-y-6">
        <div>
          <h2 className="font-display text-3xl text-foreground">
            {entityName} vs. {categoryNames[cat]} peers
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Relative Hive score trajectory against the top tracked entities in {categoryNames[cat]}.
          </p>
        </div>

        <div className="rounded-md border bg-card p-5">
          <HivePeerGraph
            primarySignal={signal}
            peerSignals={topPeers}
            categoryLabel={categoryNames[cat]}
            catRank={catRank}
            catSharePct={catSharePct}
          />
        </div>

        <div className="rounded-md border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b flex items-center justify-between gap-2">
            <h3 className="font-display text-2xl text-foreground">
              {categoryNames[cat]} peer rankings
            </h3>
            <span className="num text-xs text-muted-foreground">
              {pluralize(catPeers.length, "entity", "entities")}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-sm">
              <thead>
                <tr className="eyebrow border-b text-left text-muted-foreground">
                  <th className="w-14 px-4 py-2.5 font-normal">#</th>
                  <th className="px-4 py-2.5 font-normal">Entity</th>
                  <th className="px-4 py-2.5 text-right font-normal">
                    Share of {categoryNames[cat]}
                  </th>
                  <th className="px-4 py-2.5 text-right font-normal">7d change</th>
                  <th className="px-4 py-2.5 text-right font-normal">Hive score</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {catPeers.map(({ signal: peer, hive: peerHive, catShare }, idx) => {
                  const isCurrent = peer.id === signal.id;
                  return (
                    <tr
                      key={peer.id}
                      onClick={() => onSelectSignal?.(peer)}
                      className={`cursor-pointer transition-colors ${
                        isCurrent ? "bg-accent font-medium" : "hover:bg-accent/50"
                      }`}
                    >
                      <td className="num px-4 py-3 text-muted-foreground">#{idx + 1}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-2.5 min-w-0">
                          <EntityBadge signal={peer} className="size-6 text-[10px] shrink-0" />
                          <span className="truncate text-foreground">
                            {peer.name || peer.entityName || peer.observableTicker}
                          </span>
                        </span>
                      </td>
                      <td className="num px-4 py-3 text-right text-muted-foreground">
                        <strong className="font-medium text-foreground">
                          {catShare.toFixed(1)}%
                        </strong>{" "}
                        of {categoryNames[cat]}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <HiveDeltaBadge delta={peer.hiveDelta7d} suffix=" Hive pts · 7d" />
                      </td>
                      <td className="num px-4 py-3 text-right">
                        <span className="text-signal font-medium">{peerHive}</span>
                        <span className="text-muted-foreground text-xs">/100</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </article>
  );
}
