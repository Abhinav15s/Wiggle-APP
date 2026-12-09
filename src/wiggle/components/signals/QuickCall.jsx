import React from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { callLabels, crowdSplit, isCallOpen } from "../../utils/signals/quickCallRules";
import { evidencePercent } from "./SignalVisuals";

export default function QuickCall({ signal, call, totals, onPick, busy, ready, preview }) {
  const split = !preview && call ? crowdSplit(totals, call.direction) : null;
  const open = isCallOpen(signal, preview);
  return (
    <div className="quick-call" role="group" aria-label={`Your take on ${signal.title}`}>
      <p className="forecast-eyebrow mb-2">{open ? "YOUR TAKE" : "CALLS CLOSED"}</p>
      <div className="quick-call-actions">
        {Object.entries(callLabels).map(([id, label]) => {
          const Icon = id === "overhyped" ? ArrowDownRight : ArrowUpRight;
          return (
            <Button
              key={id}
              variant={call?.direction === id ? "default" : "outline"}
              aria-pressed={call?.direction === id}
              disabled={!ready || busy || !open}
              title={call?.direction === id ? "Tap again to undo" : undefined}
              onClick={() => onPick(signal, id)}
            >
              <Icon className="size-3.5 shrink-0" />
              <span>{label}</span>
            </Button>
          );
        })}
      </div>
      {call && (
        <div className="quick-call-reveal" role="status">
          <p className="text-xs text-primary font-medium">
            {busy
              ? "Saving to your profile…"
              : call.synced
                ? "Saved to your profile"
                : preview
                  ? "Practice pick · saved in this browser"
                  : "Saved in this browser"}
            {!busy && open ? " · tap your pick again to undo" : ""}
          </p>
          {split ? (
            <>
              <p className="text-xs mt-2">
                You sided with <strong>{split.agreement}%</strong> of recorded calls.
              </p>
              <div className="quick-call-split mt-3">
                <progress
                  aria-label="Likely share of recorded calls"
                  value={split.underestimated}
                  max={100}
                />
                <span className="flex justify-between gap-2 text-[10px] text-muted-foreground mt-2">
                  <span>{split.underestimated}% likely</span>
                  <span>{split.overhyped}% unlikely</span>
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground mt-2">
                {split.total} profile {split.total === 1 ? "call" : "calls"} · guest picks not
                included
              </p>
            </>
          ) : (
            <p className="text-xs text-muted-foreground mt-2">
              {preview
                ? "Practice only — no live crowd yet."
                : totals
                  ? "No recorded crowd calls yet."
                  : "Crowd comparison is unavailable."}
            </p>
          )}
          <div className="quick-call-comparison">
            <span>
              Evidence <strong className="text-signal-positive">{evidencePercent(signal)}%</strong>
            </span>
            <span>
              Hive{" "}
              <strong className="text-signal-attention">
                {Math.round(signal.hiveScore ?? signal.rawCrowdProbability ?? 0)}/100
              </strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
