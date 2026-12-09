import EditorialDialog from "../EditorialDialog";
import React, { useEffect } from "react";
import {
  Scales,
  ShieldCheck,
  Clock,
  ArrowSquareOut,
  X,
  Warning,
  Info,
  CalendarCheck,
} from "@phosphor-icons/react";
import { triggerHaptic } from "../../utils/haptics";
export const ResolutionCriteriaModal = ({ isOpen, onClose, signal }) => {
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
  const isNvidia =
    signal.entitySlug === "nvidia" ||
    signal.observableTicker === "NVDA" ||
    signal.title.toLowerCase().includes("nvidia");
  const isResolved = signal.status === "resolved" || Boolean(signal.resolvedAt);
  const resolvedYes =
    isResolved && (signal.resolutionValue !== undefined ? signal.resolutionValue >= 1 : true);
  // Format dates
  const formattedCutoff = new Date(signal.resolvesAt || signal.closesAt).toLocaleDateString(
    "en-US",
    {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    },
  );
  const primaryAuthorityName =
    signal.resolutionAuthority?.name ||
    (isNvidia
      ? "SEC EDGAR (CIK 0001045810) & NVIDIA Investor Relations"
      : "Primary Regulatory / Deterministic API Authority");
  const primaryAuthorityUrl =
    signal.resolutionAuthority?.url ||
    (isNvidia ? "https://www.sec.gov/edgar/browse/?CIK=0001045810" : undefined);
  return (
    <EditorialDialog
      title="Resolution criteria"
      eyebrow="THE OUTCOME STANDARD"
      description={signal.title}
      onClose={onClose}
      className="editorial-reading-dialog"
    >
      {/* Content Body */}
      <div className="editorial-dialog-body editorial-reading space-y-7">
        {/* 1. Measurable Condition & Fiscal Quarter Scope */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground   font-sans">
            <CalendarCheck className="w-4 h-4 text-signal-positive" weight="bold" />
            <span>1. Scope &amp; Target Metric</span>
          </div>

          <div className=".5     space-y-2">
            <div className="text-muted-foreground font-semibold leading-relaxed">
              {isNvidia ? (
                <>
                  Covers <strong>NVIDIA Fiscal Q3 FY2027</strong> (for the 3 months ended October
                  2026, reported during calendar Q4 2026).
                </>
              ) : (
                <>
                  Target horizon: <strong>{formattedCutoff}</strong>. {signal.description}
                </>
              )}
            </div>

            <div className="text-muted-foreground text-xs leading-relaxed space-y-1">
              <p>
                <strong>Measurable Rule:</strong>{" "}
                {isNvidia
                  ? "The event resolves strictly to YES if NVIDIA's official Form 10-Q reports Data Center segment revenue strictly greater than $42.000 Billion USD (> $42,000,000,000.00). If the reported revenue is equal to or less than $42.000B, the market resolves to NO."
                  : signal.checkableMilestone ||
                    signal.resolutionAuthority?.criteria ||
                    "Specific measurable condition strictly evaluated against audited benchmark."}
              </p>
              <p className="text-muted-foreground text-[11px]">
                Pro-forma projections, non-GAAP exclusions, or adjusted EBITDA metrics do NOT apply.
                Only reported GAAP segment revenue is eligible.
              </p>
            </div>
          </div>
        </div>

        {/* 2. Official Primary Authority */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground   font-sans">
            <ShieldCheck className="w-4 h-4 text-signal-positive" weight="bold" />
            <span>2. Authoritative Resolution Source</span>
          </div>

          <div className=".5     space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-foreground font-bold text-xs flex items-center gap-1.5">
                  <span>{primaryAuthorityName}</span>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Primary deterministic record: Form 10-Q / 8-K Consolidated Financial Statements
                </div>
              </div>

              {primaryAuthorityUrl && (
                <a
                  href={primaryAuthorityUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted/[0.06] hover:bg-muted/[0.1] text-[11px] text-signal-positive hover:text-signal-positive font-semibold transition-colors shrink-0"
                >
                  <span>View Authority Feed</span>
                  <ArrowSquareOut className="w-3 h-3" />
                </a>
              )}
            </div>

            <div className="text-[11px] text-muted-foreground /[0.02]     leading-relaxed">
              <strong>Precedence Hierarchy:</strong> SEC EDGAR filings supersede all secondary
              sources. Analyst previews, leaked supply chain surveys, executive podcast interviews,
              and wire agency articles (e.g., Bloomberg/Reuters) cannot override or precede the
              official 10-Q filing tables.
            </div>
          </div>
        </div>

        {/* 3. Restatement, Delay & Edge-Case Handling */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground   font-sans">
            <Warning className="w-4 h-4 text-signal-attention" weight="bold" />
            <span>3. Restatement &amp; Delay Handling</span>
          </div>

          <div className=".5     space-y-2 text-xs text-muted-foreground leading-relaxed">
            <ul className="space-y-1.5">
              <li className="flex items-start gap-2">
                <span className="text-signal-attention font-bold select-none">&bull;</span>
                <span>
                  <strong>Reporting Delays:</strong> If NVIDIA delays its official earnings
                  disclosure beyond {formattedCutoff}, the resolution status pauses in a pending
                  state up to 30 calendar days awaiting the Form 10-Q filing.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-signal-attention font-bold select-none">&bull;</span>
                <span>
                  <strong>Post-Filing Restatements:</strong> Outcomes resolve based on the initial
                  Form 10-Q filed with the SEC. Subsequent retrospective accounting revisions or
                  restatements filed in later fiscal years do not retroactively alter the resolved
                  calibration score or outcome.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-signal-attention font-bold select-none">&bull;</span>
                <span>
                  <strong>Segment Reclassification:</strong> If NVIDIA restructures its segment
                  reporting, adjudication relies on the closest equivalent revenue category
                  detailing enterprise GPUs and accelerated AI computing hardware.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* 4. Exact Cutoff & Adjudication Status */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground   font-sans">
            <Clock className="w-4 h-4 text-signal-market" weight="bold" />
            <span>4. Timeline &amp; Adjudication Status</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="  /[0.02]   space-y-1">
              <span className="text-[10px]  font-sans text-muted-foreground font-bold block">
                Official Cutoff Deadline
              </span>
              <span className="text-foreground font-bold font-sans">
                {formattedCutoff} &bull; 20:00 UTC
              </span>
            </div>

            <div className="  /[0.02]   space-y-1">
              <span className="text-[10px]  font-sans text-muted-foreground font-bold block">
                Brier Calibration Settlement
              </span>
              <span className="text-signal-positive font-bold">Continuous Quadratic Scoring</span>
            </div>
          </div>
        </div>

        {/* Post-Resolution History Guarantee Note */}
        <div className="  /[0.06]  -positive/20 text-xs text-signal-positive/90 leading-relaxed flex items-start gap-2.5">
          <Info className="w-4 h-4 text-signal-positive shrink-0 mt-0.5" weight="bold" />
          <div>
            <strong>Historical Accuracy Guarantee:</strong> Following resolution, the full chart
            history is permanently frozen and stamped with the verified filing citation. Participant
            predictions and model likelihoods are retrospectively audited to maintain publicly
            verifiable track records.
          </div>
        </div>
      </div>
    </EditorialDialog>
  );
};
export default ResolutionCriteriaModal;
