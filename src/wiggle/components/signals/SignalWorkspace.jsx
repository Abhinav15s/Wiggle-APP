import React, { useState } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  Share2,
  Download,
  ShieldCheck,
  Clock,
  Check,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import HiveGraph from "./HiveGraph";
import {
  SaveSignal,
  EntityBadge,
  EvidenceMeter,
  categoryNames,
  signalCategory,
  closingDate,
  pluralize,
  hiveScoreValue,
  hiveTierLabel,
  HiveDeltaBadge,
  formatSpotPrice,
  useScrollFade,
} from "./SignalVisuals";
import QuickCall from "./QuickCall";

export default function SignalWorkspace({
  signal,
  saved,
  onSave,
  direction,
  setDirection,
  busy,
  onCall,
  feedback,
  user,
  onRules,
  onMethodology,
  onReport,
  onShare,
  onDownload,
  preview,
  quick,
}) {
  const [tab, setTab] = useState("evidence");
  const tabScrollRef = useScrollFade();
  const sources = signal.topEvidence || [];
  const hive = hiveScoreValue(signal);
  const hiveTier = signal.hiveTier || hiveTierLabel(hive);
  const evidence = Math.round(signal.epistemicProbability ?? 0);
  const gapPts = hive - evidence;
  const isHiveLive = Boolean(signal.hiveData);
  const hiveDelta7d = signal.hiveDelta7d;
  const hasLiveSpot = Boolean(signal.liveQuoteSource) && typeof signal.currentValue === "number";
  return (
    <>
      <div className="forecast-detail-layout pt-4 sm:pt-5">
        <section className="min-w-0">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 sm:gap-x-4 mb-5 sm:mb-6">
            <EntityBadge signal={signal} variant="hero" className="row-start-1 row-span-2 self-center" />

            <p className="forecast-eyebrow col-start-2 row-start-1 self-end mb-1 min-w-0 truncate">
              {categoryNames[signalCategory(signal)]} /{" "}
              {signal.entityName || signal.observableTicker}
              <span className="hidden md:inline font-normal text-muted-foreground/75 tracking-normal normal-case ml-2">
                · Closes {closingDate(signal)}
              </span>
            </p>

            <h1 className="forecast-detail-heading col-start-2 row-start-2 sm:col-span-2 self-start min-w-0">
              {signal.title}
            </h1>

            <div className="col-span-2 row-start-3 mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between gap-2 sm:col-span-1 sm:col-start-3 sm:row-start-1 sm:mt-0 sm:pt-0 sm:border-0 sm:self-end sm:mb-1 shrink-0">
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground sm:hidden">
                <Clock className="size-3" />
                Closes {closingDate(signal)} · {pluralize(sources.length, "source")}
              </span>
              <div className="flex items-center gap-1 shrink-0 ml-auto">
                <SaveSignal signal={signal} saved={saved} onSave={onSave} />
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9 sm:size-8 text-muted-foreground hover:text-foreground"
                  title="Share prediction"
                  aria-label="Share prediction"
                  onClick={onShare}
                >
                  <Share2 className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9 sm:size-8 text-muted-foreground hover:text-foreground"
                  title="Download history"
                  aria-label="Download history"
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
                  {isHiveLive ? "Hive live" : preview ? "Source preview" : "Published"}
                </span>
              </div>
            </div>
          </div>

          <div className="mb-7">
            <HiveGraph signal={signal} />
            {hasLiveSpot && (
              <div className="flex items-center justify-between gap-3 mt-2.5 pt-2.5 border-t border-border/60 text-xs">
                <span className="text-muted-foreground">Live market quote</span>
                <span className="font-mono">
                  {formatSpotPrice(signal)}
                  {typeof signal.change24hPct === "number" && (
                    <span
                      className={`ml-2 ${
                        signal.change24hPct >= 0 ? "text-signal-positive" : "text-signal-negative"
                      }`}
                    >
                      {signal.change24hPct >= 0 ? "+" : ""}
                      {signal.change24hPct.toFixed(2)}% (24h)
                    </span>
                  )}
                </span>
              </div>
            )}
          </div>
          {signal.sourceClaim?.quote && (
            <blockquote className="forecast-quote">
              <p className="font-display text-base sm:text-lg leading-relaxed">
                “{signal.sourceClaim.quote}”
              </p>
              <div className="flex flex-wrap justify-between gap-3 mt-4 text-xs text-muted-foreground">
                <span>{signal.sourceClaim.speaker || signal.entityName}</span>
                {signal.sourceClaim.sourceUrl && (
                  <a
                    href={signal.sourceClaim.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex gap-1 items-center text-primary"
                  >
                    Original source
                    <ArrowUpRight className="size-3" />
                  </a>
                )}
              </div>
            </blockquote>
          )}
          <div
            ref={tabScrollRef}
            role="tablist"
            aria-label="Prediction details"
            className="forecast-detail-tabs scroll-fade-x flex gap-6 border-b border-border mt-6 mb-3 overflow-x-auto no-scrollbar"
          >
            {[
              ["evidence", "The evidence"],
              ["resolution", "Resolution"],
            ].map(([id, label]) => (
              <Button
                id={`signal-tab-${id}`}
                role="tab"
                aria-selected={tab === id}
                key={id}
                variant="ghost"
                className={`forecast-detail-tab ${tab === id ? "is-active" : ""}`}
                onClick={(e) => {
                  setTab(id);
                  e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
                }}
              >
                {label}
              </Button>
            ))}
          </div>
          <div role="tabpanel" aria-labelledby={`signal-tab-${tab}`}>
            {tab === "resolution" ? (
              <section className="py-5">
                <p className="text-sm leading-relaxed">
                  {signal.resolutionAuthority?.criteria ||
                    signal.checkableMilestone ||
                    signal.resolutionCriteriaSummary ||
                    signal.description}
                </p>
                <dl className="mt-6 space-y-3 text-xs">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Authority</dt>
                    <dd>{signal.resolutionAuthority?.name || signal.observableSource}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Closing date</dt>
                    <dd>{closingDate(signal)}</dd>
                  </div>
                </dl>
                <Button variant="outline" className="mt-6" onClick={onRules}>
                  Full resolution criteria
                  <ArrowUpRight className="size-4" />
                </Button>
              </section>
            ) : (
              <div>
                {sources.length ? (
                  sources.map((source, i) => (
                    <article key={source.id || i} className="forecast-evidence-item">
                      <div className="flex justify-between gap-3">
                        <span
                          className={`text-[10px] font-semibold ${source.stance === "no" ? "text-signal-negative" : "text-signal-positive"}`}
                        >
                          {source.stance === "no"
                            ? "CHALLENGES"
                            : source.stance === "yes"
                              ? "SUPPORTS"
                              : "CONTEXT"}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {source.category || "Primary source"}
                        </span>
                      </div>
                      <h2 className="text-sm leading-relaxed font-medium mt-3">
                        {source.claim || source.title}
                      </h2>
                      {source.excerpt && (
                        <p className="text-xs leading-relaxed text-muted-foreground mt-2">
                          {source.excerpt}
                        </p>
                      )}
                      {source.sourceUrl && (
                        <a
                          href={source.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-primary inline-flex gap-1 items-center mt-3"
                        >
                          Read the source
                          <ArrowUpRight className="size-3" />
                        </a>
                      )}
                    </article>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground py-8">No evidence attached yet.</p>
                )}
              </div>
            )}
          </div>
        </section>
        <div className="forecast-detail-rail space-y-4">
          <aside className="forecast-call-panel">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-lg font-semibold">Make your call</h2>
              <span className="forecast-eyebrow">NO MONEY AT STAKE</span>
            </div>
            <EvidenceMeter signal={signal} />
            <div className="flex justify-between items-center text-xs mt-4 text-muted-foreground">
              <span>Hive index</span>
              <span className="flex items-center gap-2 text-signal-attention">
                <span>
                  {hive}/100 · {hiveTier}
                </span>
                <HiveDeltaBadge delta={hiveDelta7d} />
              </span>
            </div>
            <QuickCall
              signal={signal}
              call={quick.calls.find((c) => c.signalId === signal.id)}
              totals={quick.totals?.[signal.id]}
              onPick={quick.pick}
              busy={quick.busyId !== null}
              ready={quick.ready}
              preview={preview}
            />
            <details className="group border-t border-border mt-5 pt-4">
              <summary className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer list-none [&::-webkit-details-marker]:hidden select-none hover:text-foreground">
                <ChevronRight className="size-3.5 transition-transform group-open:rotate-90 shrink-0" />
                <span>Scored forecast</span>
              </summary>
              <div className="pt-4">
                <p className="text-sm font-medium mb-3">Does the evidence support this?</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ["YES", "Supports"],
                    ["NO", "Challenges"],
                  ].map(([id, label]) => (
                    <Button
                      key={id}
                      variant={direction === id ? "default" : "outline"}
                      aria-pressed={direction === id}
                      onClick={() => setDirection(id)}
                      className={
                        direction === id && id === "NO"
                          ? "bg-signal-negative text-foreground hover:bg-signal-negative/90"
                          : ""
                      }
                    >
                      {direction === id && <Check className="size-3.5" />}
                      {label}
                    </Button>
                  ))}
                </div>
                <Button className="w-full mt-4 h-11" disabled={busy || preview} onClick={onCall}>
                  {preview
                    ? "Scoring unavailable in preview"
                    : busy
                      ? "Recording…"
                      : !user
                        ? "Sign in to record your forecast"
                        : signal.userForecast
                          ? "Update your forecast"
                          : "Record your forecast"}
                  {!preview && <ArrowUpRight className="size-4" />}
                </Button>
                {signal.userForecast && (
                  <p className="text-xs text-primary mt-3 flex gap-2 items-center">
                    <Check className="size-3.5" />
                    Your forecast is recorded
                  </p>
                )}
                {feedback && (
                  <p role="status" className="text-xs text-primary mt-3">
                    {feedback}
                  </p>
                )}
              </div>
            </details>
            <div className="border-t border-border mt-5 pt-4 flex flex-col items-start gap-2.5">
              <Button
                variant="ghost"
                className="h-auto p-0 text-xs text-muted-foreground"
                onClick={onMethodology}
              >
                <ShieldCheck className="size-3.5" />
                Scoring & methodology
              </Button>
              <Button
                variant="ghost"
                className="h-auto p-0 text-xs text-muted-foreground"
                onClick={onReport}
              >
                <Info className="size-3.5" />
                Report a concern
              </Button>
            </div>
          </aside>

          {/* Compact Hive vs Evidence Gap summary card balancing the sticky rail */}
          <div className="rounded-lg border border-border bg-card/50 p-4 text-xs space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="forecast-eyebrow">GAP READOUT</span>
              <span
                className={`font-mono font-semibold text-[11px] px-1.5 py-0.5 rounded ${
                  Math.abs(gapPts) <= 5
                    ? "bg-signal-positive/15 text-signal-positive"
                    : gapPts > 5
                      ? "bg-signal-attention/15 text-signal-attention"
                      : "bg-signal-market/15 text-signal-market"
                }`}
              >
                {Math.abs(gapPts) <= 5
                  ? "Calibrated"
                  : gapPts > 5
                    ? `+${gapPts} Attention-led`
                    : `${gapPts} Evidence-led`}
              </span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              {Math.abs(gapPts) <= 5
                ? `Internet attention (${hive}/100) and verified evidence (${evidence}%) are closely aligned.`
                : gapPts > 5
                  ? `Internet attention (${hive}/100) runs ${gapPts} pts ahead of documented evidence (${evidence}%).`
                  : `Verified evidence (${evidence}%) outweighs current internet attention (${hive}/100).`}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
