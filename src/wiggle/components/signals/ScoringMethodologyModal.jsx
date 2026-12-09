import EditorialDialog from "../EditorialDialog";
import React, { useEffect } from "react";
import { ShieldCheck, UsersThree, TrendUp, FileText, Lightbulb } from "@phosphor-icons/react";
export const ScoringMethodologyModal = ({ isOpen, onClose }) => {
  // Close on Escape key press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);
  if (!isOpen) return null;
  return (
    <EditorialDialog
      title="Methodology"
      eyebrow="THE FORECAST FRAMEWORK"
      description={"Evidence, internet relevance, and the distance between them."}
      onClose={onClose}
      className="editorial-reading-dialog"
    >
      {/* Content Body */}
      <div className="editorial-dialog-body editorial-reading space-y-7">
        {/* 1. Evidence Likelihood vs Hive Relevance Definition */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Metric 1: Evidence Likelihood */}
          <div className="rounded-md border border-signal-positive/25 bg-card p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-signal-positive font-bold text-xs font-sans">
                <ShieldCheck className="w-4 h-4" weight="bold" />
                <span>Evidence Support</span>
              </div>
              <span className="text-signal-positive font-bold text-xs font-sans">0 – 100%</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              The assessed strength of empirical evidence supporting the claim, derived from
              official filings, audited statements, reproducible benchmarks, and verified reporting.
            </p>
            <div className="text-[11px] text-muted-foreground pt-1">
              Contradictions and refuted sources actively penalize and pull down this likelihood.
            </div>
          </div>

          {/* Metric 2: Hive Index */}
          <div className="rounded-md border border-signal-attention/25 bg-card p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-signal-attention font-bold text-xs font-sans">
                <UsersThree className="w-4 h-4" weight="bold" />
                <span>Hive Index</span>
              </div>
              <span className="text-signal-attention font-bold text-xs font-sans">0 – 100</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              A quality-weighted index of how relevant a topic is across the internet right now,
              rewarding independent credible voices, substantive coverage, and organic demand.
            </p>
            <div className="text-[11px] text-muted-foreground pt-1">
              Filters out duplicates, spam, and single-source noise while tracking 7-day momentum and
              relative Hive share.
            </div>
          </div>
        </div>

        {/* 2. Source Provenance & Quality Tiers */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground font-sans">
            <FileText className="w-4 h-4 text-signal-positive" weight="bold" />
            <span>Source Quality &amp; Verification Hierarchy</span>
          </div>

          <div className="space-y-2 text-xs text-muted-foreground leading-relaxed">
            <div className="space-y-2">
              <div className="flex items-start gap-2.5">
                <span className="px-1.5 py-0.5 rounded bg-signal-positive/20 text-signal-positive font-sans font-bold text-[10px] shrink-0">
                  Tier 1
                </span>
                <div>
                  <strong className="text-foreground">
                    Deterministic &amp; Audited Disclosures:
                  </strong>{" "}
                  Form 10-Q / 10-K SEC filings, audited financial ledgers, government register
                  permits (DMV, FDA), and automated test suites. Weighted at maximum epistemic
                  authority.
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="px-1.5 py-0.5 rounded bg-signal-market/20 text-signal-market font-sans font-bold text-[10px] shrink-0">
                  Tier 2
                </span>
                <div>
                  <strong className="text-foreground">
                    Investigative Journalism &amp; On-the-Record Executive Statements:
                  </strong>{" "}
                  Reports from Reuters, Bloomberg, FT, and verified conference transcripts.
                  Evaluated for independent corroboration.
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-sans font-bold text-[10px] shrink-0">
                  Tier 3
                </span>
                <div>
                  <strong className="text-foreground">Social Velocity &amp; Market Rumors:</strong>{" "}
                  Social media posts, forum speculation, and unverified leaks. Strictly discounted
                  from Evidence Support until independently verified.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Divergence Index Calculation */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground font-sans">
            <TrendUp className="w-4 h-4 text-signal-attention" weight="bold" />
            <span>The Hive Gap</span>
          </div>

          <div className="space-y-2.5">
            <div className="rounded bg-muted/40 py-2 px-3 font-sans text-center text-xs text-foreground">
              <code>Gap = Hive Index (0–100) &minus; Evidence Support (%)</code>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div className="rounded border border-signal-attention/20 p-2.5 space-y-1">
                <span className="text-[10px] font-sans font-bold text-signal-attention block">
                  &gt; +5 pts &bull; Attention-led
                </span>
                <p className="text-[11px] text-muted-foreground">
                  Internet relevance is running ahead of verified primary documentation.
                </p>
              </div>

              <div className="rounded border border-signal-market/20 p-2.5 space-y-1">
                <span className="text-[10px] font-sans font-bold text-signal-market block">
                  &lt; -5 pts &bull; Evidence-led
                </span>
                <p className="text-[11px] text-muted-foreground">
                  Verified evidence is stronger than current internet attention reflects.
                </p>
              </div>

              <div className="rounded border border-signal-positive/20 p-2.5 space-y-1">
                <span className="text-[10px] font-sans font-bold text-signal-positive block">
                  &plusmn;5 pts &bull; Calibrated
                </span>
                <p className="text-[11px] text-muted-foreground">
                  Empirical evidence and internet relevance are closely aligned.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Epistemic Philosophy: Why Pre-Resolution is Never Called 'Fact' */}
        <div className="rounded-md border border-border/70 bg-muted/20 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Lightbulb className="w-4 h-4 text-signal-attention" weight="bold" />
            <span>Core Epistemic Philosophy: Pre-Resolution Calibration</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Before an event resolves, there is only an assessment of evidence or a probability
            forecast—never a final outcome "fact." We deliberately term this line{" "}
            <strong>Evidence Likelihood</strong>. Once the official resolution authority publishes
            the deterministic result (e.g., Form 10-Q), the market locks permanently to an immutable{" "}
            <strong>Resolved YES</strong> or <strong>Resolved NO</strong> outcome anchor.
          </p>
        </div>
      </div>
    </EditorialDialog>
  );
};
export default ScoringMethodologyModal;
