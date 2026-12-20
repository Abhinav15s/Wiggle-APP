import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ArenaTag,
  EntityBadge,
  HiveDeltaBadge,
  HiveSparkline,
  SaveSignal,
  categoryNames,
  hiveScoreValue,
  pluralize,
  signalCategory,
} from "./SignalVisuals";

const LAST_VISIT_STORAGE_KEY = "wr_watchlist_last_visit_v1";

function formatSinceAge(iso) {
  if (!iso) return "last visit";
  const ms = Date.now() - Date.parse(iso);
  if (!Number.isFinite(ms) || ms < 0) return "last visit";
  const mins = Math.floor(ms / 60000);
  if (mins < 2) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function SignalExplore({
  signals,
  filtered,
  watchlist,
  query,
  setQuery,
  category,
  setCategory,
  onChoose,
  onSave,
  onView,
}) {
  const savedSignals = signals.filter((s) => watchlist.includes(s.id));
  const isEmptyWatchlist = savedSignals.length === 0;
  const hasActiveFilter = Boolean(query.trim()) || category !== "all";
  const totalRegistryCount =
    signals.find((s) => typeof s.hiveTotalCount === "number")?.hiveTotalCount || signals.length;

  const [previousVisit] = useState(() => {
    if (typeof window === "undefined") return { visitedAt: null, scores: {} };
    try {
      const raw = JSON.parse(localStorage.getItem(LAST_VISIT_STORAGE_KEY) || "null");
      return raw && typeof raw === "object"
        ? { visitedAt: raw.visitedAt || null, scores: raw.scores || {} }
        : { visitedAt: null, scores: {} };
    } catch {
      return { visitedAt: null, scores: {} };
    }
  });

  useEffect(() => {
    if (typeof window === "undefined" || savedSignals.length === 0) return;
    const hasHydrated = savedSignals.some((s) => typeof s.hiveScore === "number");
    if (!hasHydrated) return;
    const scores = {};
    for (const s of savedSignals) {
      scores[s.id] = hiveScoreValue(s);
    }
    try {
      localStorage.setItem(
        LAST_VISIT_STORAGE_KEY,
        JSON.stringify({ visitedAt: new Date().toISOString(), scores }),
      );
    } catch {}
  }, [savedSignals]);

  const suggestions = useMemo(
    () =>
      [...signals]
        .sort((a, b) => (b.hiveDelta7d ?? 0) - (a.hiveDelta7d ?? 0))
        .slice(0, 4),
    [signals],
  );

  function clearFilters() {
    setCategory("all");
    setQuery("");
  }

  return (
    <>
      <div className="border-b bg-background">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <p className="eyebrow text-signal">Your research</p>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
            <h1 className="font-display text-5xl leading-none sm:text-6xl text-foreground">
              Watchlist
            </h1>
            {!isEmptyWatchlist && (
              <span className="num text-xs text-muted-foreground">
                {pluralize(filtered.length, "entity", "entities")} followed
              </span>
            )}
          </div>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Star any entity on the leaderboard to track its attention % and Hive changes since your
            last visit.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        {isEmptyWatchlist ? (
          <div className="rounded-md border border-dashed bg-card/50 p-8">
            <h2 className="font-display text-3xl text-foreground">
              You’re not following any entities yet
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Star an entity to track its attention share and score changes since your last visit,
              or{" "}
              <button
                type="button"
                onClick={() => onView("attention")}
                className="text-foreground underline underline-offset-4 cursor-pointer"
              >
                open the leaderboard
              </button>
              .
            </p>
            {suggestions.length > 0 && (
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {suggestions.map((s) => {
                  const name = s.name || s.entityName || s.observableTicker || s.title;
                  return (
                    <li
                      key={s.id}
                      className="flex items-center justify-between gap-3 rounded-md border bg-card p-4"
                    >
                      <button
                        type="button"
                        onClick={() => onChoose(s)}
                        className="flex min-w-0 items-center gap-3 text-left cursor-pointer group"
                      >
                        <EntityBadge signal={s} className="size-9 text-sm shrink-0" />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-foreground group-hover:underline group-hover:underline-offset-4">
                            {name}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {categoryNames[signalCategory(s)]} · Hive {hiveScoreValue(s)}/100
                          </span>
                        </span>
                      </button>
                      <SaveSignal signal={s} saved={false} onSave={onSave} showLabel />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-md border bg-card p-8 text-center space-y-3" role="status">
            <Star aria-hidden="true" className="size-6 text-signal mx-auto" />
            <h2 className="font-display text-2xl text-foreground">No matching saved entities</h2>
            <p className="text-sm text-muted-foreground">
              {query.trim()
                ? `Nothing matched “${query.trim()}”${category !== "all" ? ` in ${categoryNames[category]}` : ""}.`
                : `No saved entities in ${categoryNames[category]}.`}
            </p>
            {hasActiveFilter && (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear search &amp; filters
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-md border bg-card">
            <table className="wr-table w-full min-w-[680px] text-sm">
              <caption className="sr-only">
                Your watched entities with attention percentage, 7-day Hive change, and change since
                your last visit
              </caption>
              <thead>
                <tr className="eyebrow border-b text-left text-muted-foreground">
                  <th className="w-14 px-4 py-3 font-normal">#</th>
                  <th className="px-4 py-3 font-normal">Entity</th>
                  <th className="px-4 py-3 text-right font-normal">Attention Share</th>
                  <th className="px-4 py-3 text-right font-normal">Since last visit</th>
                  <th className="px-4 py-3 text-right font-normal">7d change</th>
                  <th className="px-4 py-3 text-right font-normal">Hive score</th>
                  <th className="w-12 px-4 py-3">
                    <span className="sr-only">Watchlist</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((s, idx) => {
                  const hive = hiveScoreValue(s);
                  const name = s.name || s.entityName || s.observableTicker || s.title;
                  const cat = signalCategory(s);
                  const shareVal =
                    category !== "all" && typeof s.hiveArenaSharePct === "number"
                      ? `${s.hiveArenaSharePct.toFixed(2)}%`
                      : typeof s.hiveSharePct === "number"
                        ? `${s.hiveSharePct.toFixed(2)}%`
                        : "—";
                  const shareDenom =
                    category !== "all"
                      ? `of ${categoryNames[cat]}`
                      : `of all (${totalRegistryCount})`;
                  const prevScore = previousVisit.scores?.[s.id];
                  const sinceDelta =
                    typeof prevScore === "number" ? Math.round(hive - prevScore) : null;

                  return (
                    <tr key={s.id} className="group hover:bg-accent/50">
                      <td className="num px-4 py-3 text-muted-foreground">
                        {s.hiveRank ?? idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => onChoose(s)}
                          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2.5 min-w-0">
                            <EntityBadge signal={s} className="size-7 text-xs shrink-0" />
                            <span className="font-medium text-foreground group-hover:underline group-hover:underline-offset-4 truncate max-w-[160px] sm:max-w-[240px]">
                              {name}
                            </span>
                            <ArenaTag arena={cat} className="shrink-0" />
                          </span>
                          <HiveSparkline signal={s} className="w-16 h-5 shrink-0" />
                        </button>
                      </td>
                      <td className="num px-4 py-3 text-right">
                        <strong className="font-medium text-foreground">{shareVal}</strong>
                        <span className="text-xs text-muted-foreground ml-1">{shareDenom}</span>
                      </td>
                      <td className="num px-4 py-3 text-right">
                        {sinceDelta === null ? (
                          <span className="text-xs text-muted-foreground">New</span>
                        ) : (
                          <HiveDeltaBadge
                            delta={sinceDelta}
                            suffix={` pts · ${formatSinceAge(previousVisit.visitedAt)}`}
                          />
                        )}
                      </td>
                      <td className="num px-4 py-3 text-right">
                        <HiveDeltaBadge delta={s.hiveDelta7d} suffix=" Hive pts · 7d" />
                      </td>
                      <td className="num px-4 py-3 text-right">
                        <span className="text-signal font-medium">{hive}</span>
                        <span className="text-muted-foreground text-xs">/100</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <SaveSignal signal={s} saved={watchlist.includes(s.id)} onSave={onSave} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-6">
          <button
            type="button"
            onClick={() => onView("attention")}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground underline underline-offset-4 cursor-pointer"
          >
            <span>Back to Leaderboard</span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
    </>
  );
}
