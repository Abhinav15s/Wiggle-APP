import EditorialDialog from "../EditorialDialog";
import { Button } from "@/components/ui/button";
import React, { useState, useEffect } from "react";
import { proposeAttentionTopic, proposeSourcedClaim } from "../../utils/signals/signalsService";
import { formatTemplatedClaim } from "../../utils/signals/signalFormatters";
import { supabase } from "../../supabaseClient";
import { triggerHaptic } from "../../utils/haptics";
import {
  X,
  Flame,
  Sparkle,
  CheckCircle,
  Clock,
  Warning,
  ArrowSquareOut,
  Stack,
  MagnifyingGlass,
  ArrowRight,
  Target,
  Globe,
  ArrowCounterClockwise,
} from "@phosphor-icons/react";
const EXAMPLE_TOPICS = [
  "Quantum Computing",
  "Nuclear Fusion",
  "SpaceX Starship",
  "Anthropic",
  "Novo Nordisk",
];
const EXAMPLE_CLAIMS = [
  {
    entity: "Anthropic",
    speaker: "Dario Amodei, CEO",
    quote: "Claude models will automate substantial software engineering tasks within two years.",
    url: "https://anthropic.com",
    milestone: "Verified top tier rank on SWE-bench Verified leaderboard before Dec 2026",
    authority: "SWE-bench Official Leaderboard",
  },
  {
    entity: "Figure AI",
    speaker: "Brett Adcock, Founder",
    quote: "Figure 02 will achieve commercial deployment in industrial manufacturing by Q4 2025.",
    url: "https://figure.ai",
    milestone: "Verified delivery of 50+ humanoid units in commercial industrial operation",
    authority: "Automotive Regulatory & Production Audit",
  },
];
const PROGRESS_STEPS = [
  "Resolving canonical Wikipedia article & redirects...",
  "Checking for duplicate active markets...",
  "Querying 90-day Wikimedia daily telemetry...",
  "Computing 0–100 Hive Index & durability threshold...",
  "Checking Wikidata entity classifications & subject safety...",
];
export const ProposeTopicModal = ({
  isOpen,
  onClose,
  user,
  onOpenAuth,
  onTopicCreated,
  onSelectSignal,
  initialData,
}) => {
  const [activeTab, setActiveTab] = useState("claim");
  // Claim Mode Form State
  const [entityName, setEntityName] = useState("");
  const [speaker, setSpeaker] = useState("");
  const [quote, setQuote] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [claimedAt, setClaimedAt] = useState(new Date().toISOString().slice(0, 10));
  const [checkableMilestone, setCheckableMilestone] = useState("");
  const [resolutionDate, setResolutionDate] = useState("2026-12-31");
  const [resolutionAuthorityName, setResolutionAuthorityName] = useState("");
  const [resolutionAuthorityUrl, setResolutionAuthorityUrl] = useState("");
  const [category, setCategory] = useState("ai_tech");
  // Hive Mode Form State
  const [query, setQuery] = useState("");
  // Status & Results
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState(null);
  const [createdClaimSignal, setCreatedClaimSignal] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [stepIndex, setStepIndex] = useState(0);
  // Pre-fill initialData when supplied (e.g. from entity profile or thesis action)
  useEffect(() => {
    if (initialData && isOpen) {
      if (initialData.entityName) setEntityName(initialData.entityName);
      if (initialData.speaker) setSpeaker(initialData.speaker);
      if (initialData.quote) setQuote(initialData.quote);
      if (initialData.checkableMilestone) setCheckableMilestone(initialData.checkableMilestone);
      if (initialData.category) setCategory(initialData.category);
      setActiveTab("claim");
    }
  }, [initialData, isOpen]);
  // Cycling step messages during submission
  useEffect(() => {
    let interval;
    if (status === "submitting") {
      setStepIndex(0);
      interval = setInterval(() => {
        setStepIndex((prev) => (prev < PROGRESS_STEPS.length - 1 ? prev + 1 : prev));
      }, 1100);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [status]);
  // Reset state when modal opens or closes
  useEffect(() => {
    if (isOpen) {
      setStatus("idle");
      setResult(null);
      setCreatedClaimSignal(null);
      setErrorMsg(null);
    }
  }, [isOpen]);
  // Handle Sourced Claim Submission
  const handleProposeClaim = async (e) => {
    e.preventDefault();
    if (!entityName.trim()) {
      setErrorMsg("Entity / Company name is required.");
      triggerHaptic("error");
      return;
    }
    if (!speaker.trim()) {
      setErrorMsg("Speaker attribution is required.");
      triggerHaptic("error");
      return;
    }
    if (!quote.trim() || quote.trim().length < 10) {
      setErrorMsg("Verbatim public quote must be at least 10 characters.");
      triggerHaptic("error");
      return;
    }
    if (!sourceUrl.trim() || !sourceUrl.includes("http")) {
      setErrorMsg("A valid public source URL (http:// or https://) is strictly required.");
      triggerHaptic("error");
      return;
    }
    if (!checkableMilestone.trim() || checkableMilestone.trim().length < 15) {
      setErrorMsg("Checkable milestone must be specific and checkable (at least 15 characters).");
      triggerHaptic("error");
      return;
    }
    if (!resolutionAuthorityName.trim()) {
      setErrorMsg("Resolution authority name is required.");
      triggerHaptic("error");
      return;
    }
    triggerHaptic("medium");
    setStatus("submitting");
    setErrorMsg(null);
    let token;
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      token = session?.access_token;
    } catch {}
    const payload = {
      entityName: entityName.trim(),
      speaker: speaker.trim(),
      quote: quote.trim(),
      claimedAt: claimedAt || new Date().toISOString(),
      sourceUrl: sourceUrl.trim(),
      checkableMilestone: checkableMilestone.trim(),
      resolutionDate: new Date(resolutionDate).toISOString(),
      resolutionAuthorityName: resolutionAuthorityName.trim(),
      resolutionAuthorityUrl: resolutionAuthorityUrl.trim() || undefined,
      resolutionCriteria: `Verified publication or leaderboard submission by ${resolutionAuthorityName.trim()} before deadline.`,
      category,
    };
    const res = await proposeSourcedClaim(payload, token, user?.id);
    if (res.status === "error") {
      setStatus("error");
      setErrorMsg(res.error || "Failed to submit claim proposal.");
      triggerHaptic("error");
      return;
    }
    if (res.status === "listed" && res.signal) {
      setCreatedClaimSignal(res.signal);
      setStatus("listed");
      triggerHaptic("success");
      if (onTopicCreated) {
        onTopicCreated(null, [res.signal]);
      }
    } else if (res.status === "review") {
      setStatus("review");
      setErrorMsg(res.reason || "This claim requires editorial verification.");
      triggerHaptic("warning");
    } else {
      setStatus("rejected");
      setErrorMsg(res.reason || "Claim validation criteria not met.");
      triggerHaptic("warning");
    }
  };
  // Handle Hive Attention Proposal
  const handleProposeHive = async (topicToSubmit) => {
    const target = (topicToSubmit || query).trim();
    if (!target) return;
    triggerHaptic("medium");
    setStatus("submitting");
    setErrorMsg(null);
    setResult(null);
    let token;
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      token = session?.access_token;
    } catch {}
    const res = await proposeAttentionTopic(target, token, user?.id);
    if (res.status === "error") {
      setStatus("error");
      setErrorMsg(res.error || "Failed to propose topic. Please try again.");
      triggerHaptic("error");
      return;
    }
    setResult(res);
    setStatus(res.status);
    if (res.status === "listed") {
      triggerHaptic("success");
      if (onTopicCreated && res.topic && res.signals) {
        onTopicCreated(res.topic, res.signals);
      }
    } else if (res.status === "review" || res.status === "duplicate") {
      triggerHaptic("selection");
      if (res.topic && onTopicCreated) {
        onTopicCreated(res.topic, res.signals || []);
      }
    } else {
      triggerHaptic("warning");
    }
  };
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
  const handleReset = () => {
    triggerHaptic("selection");
    setStatus("idle");
    setResult(null);
    setCreatedClaimSignal(null);
    setErrorMsg(null);
    setQuery("");
  };
  // Keep every hook mounted when the modal is closed.
  if (!isOpen) return null;
  return (
    <EditorialDialog
      title={activeTab === "claim" ? "Track a Public Claim" : "Track Hive Attention"}
      eyebrow="PROPOSE A SIGNAL"
      description={
        activeTab === "claim"
          ? "A public statement, a measurable milestone, an accountable source."
          : "Follow public attention with verified Wikipedia readership."
      }
      onClose={onClose}
      className="editorial-form-dialog"
    >
      {/* Dual Mode Subtabs */}
      {status === "idle" && (
        <div className="editorial-tabs px-6">
          <Button
            variant="outline"
            type="button"
            onClick={() => {
              triggerHaptic("selection");
              setActiveTab("claim");
              setErrorMsg(null);
            }}
            className={`py-2 px-3 rounded-md transition-all cursor-pointer font-bold flex items-center justify-center gap-2 ${
              activeTab === "claim"
                ? "is-active"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/5"
            }`}
          >
            <Target weight="bold" className="w-3.5 h-3.5" />
            <span>Sourced Claim</span>
          </Button>
          <Button
            variant="outline"
            type="button"
            onClick={() => {
              triggerHaptic("selection");
              setActiveTab("hive");
              setErrorMsg(null);
            }}
            className={`py-2 px-3 rounded-md transition-all cursor-pointer font-bold flex items-center justify-center gap-2 ${
              activeTab === "hive"
                ? "is-active"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/5"
            }`}
          >
            <Globe weight="bold" className="w-3.5 h-3.5" />
            <span>Hive Attention</span>
          </Button>
        </div>
      )}

      {/* Modal Scrollable Body */}
      <div className="editorial-dialog-body space-y-6">
        {/* 1. SUBMITTING STATE */}
        {status === "submitting" && (
          <div className="py-12 px-4 text-center space-y-5">
            <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-2 border-primary/20 animate-ping" />
              <div className="w-12 h-12 rounded-full border-2 border-primary border-t-transparent animate-spin flex items-center justify-center" />
              <Sparkle weight="bold" className="w-5 h-5 text-primary absolute" />
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-bold text-foreground font-sans">
                {activeTab === "claim"
                  ? `Registering Claim for ${entityName}`
                  : `Verifying "${query}"`}
              </h3>
              <p className="text-xs text-primary font-sans animate-pulse min-h-[20px]">
                {activeTab === "claim"
                  ? "Validating source link & milestone verifiability..."
                  : PROGRESS_STEPS[stepIndex]}
              </p>
              <p className="text-[11px] text-muted-foreground max-w-sm mx-auto font-sans pt-1">
                Ensuring zero subjective character judgments and anchoring against external
                resolution benchmarks.
              </p>
            </div>
          </div>
        )}

        {/* 2. SUCCESS: SOURCED CLAIM LISTED */}
        {status === "listed" && createdClaimSignal && (
          <div className="space-y-5 animate-in fade-in">
            <div className="p-4 rounded-md bg-signal-positive/10 border border-signal-positive/30 space-y-2">
              <div className="flex items-center gap-2 text-signal-positive font-sans font-bold text-xs  ">
                <CheckCircle weight="bold" className="w-4 h-4" />
                <span>Public Claim Registered & Listed</span>
              </div>
              <h3 className="text-lg font-semibold text-foreground">{createdClaimSignal.title}</h3>
              <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                The claim has been formatted into a neutral checkable market. Forecasters can now
                anchor evidence and submit probability distributions.
              </p>
            </div>

            {/* Templated Provenance Card */}
            <div className="bg-card border border-border rounded-md p-4 space-y-2.5 font-sans text-xs">
              <span className="text-[10px] text-muted-foreground  font-bold block">
                Neutral Platform Record (Zero Editorial Judgments):
              </span>
              <p className="text-xs text-muted-foreground font-sans leading-relaxed bg-background/40 p-3 rounded-md border border-border">
                {formatTemplatedClaim(createdClaimSignal).fullTemplatedStatement}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <div className="bg-background/40 border border-border rounded-md p-2.5 space-y-0.5">
                  <span className="text-[9px] text-muted-foreground  block">Speaker</span>
                  <span className="text-xs font-bold text-foreground truncate block">
                    {createdClaimSignal.sourceClaim?.speaker}
                  </span>
                </div>
                <div className="bg-background/40 border border-border rounded-md p-2.5 space-y-0.5">
                  <span className="text-[9px] text-muted-foreground  block">
                    Resolution Authority
                  </span>
                  <span className="text-xs font-bold text-signal-attention truncate block">
                    {createdClaimSignal.resolutionAuthority?.name}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  triggerHaptic("selection");
                  if (onSelectSignal && createdClaimSignal.id) {
                    onSelectSignal(createdClaimSignal.id);
                  }
                  onClose();
                }}
                className="flex-1 py-3 px-4 rounded-md bg-primary hover:bg-primary text-primary-foreground font-semibold text-xs   transition-all cursor-pointer  flex items-center justify-center gap-2"
              >
                <span>Explore Claim Market</span>
                <ArrowRight weight="bold" className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                type="button"
                onClick={handleReset}
                className="py-3 px-4 rounded-md bg-muted/5 hover:bg-muted/10 text-foreground font-sans text-xs transition-colors cursor-pointer border border-border"
              >
                Track Another
              </Button>
            </div>
          </div>
        )}

        {/* 3. SUCCESS: HIVE TOPIC LISTED */}
        {status === "listed" && result && (
          <div className="space-y-5 animate-in fade-in">
            <div className="p-4 rounded-md bg-signal-positive/10 border border-signal-positive/30 space-y-2">
              <div className="flex items-center gap-2 text-signal-positive font-sans font-bold text-xs  ">
                <CheckCircle weight="bold" className="w-4 h-4" />
                <span>Topic Verified & Auto-Listed</span>
              </div>
              <h3 className="text-lg font-semibold text-foreground">
                {result.topic?.displayName || query}
              </h3>
              <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                Canonical Wikipedia article confirmed. Historical 90-day daily readership backfilled
                into the verifiable ledger. Continuous 7-day and 14-day forecasting markets are now
                open.
              </p>
              {result.topic?.wikiArticle && (
                <a
                  href={`https://en.wikipedia.org/wiki/${encodeURIComponent(result.topic.wikiArticle)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] text-signal-positive hover:text-signal-positive font-sans pt-1"
                >
                  <span>View Wikipedia Article</span>
                  <ArrowSquareOut weight="bold" className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Hive Index & Telemetry Card */}
            <div className="bg-card border border-border rounded-md p-4 space-y-3 font-sans">
              <div className="flex items-center justify-between text-xs pb-2 border-b border-border">
                <span className="text-muted-foreground font-bold   text-[10px]">
                  Current Telemetry
                </span>
                <span className="text-primary font-bold text-[10px] flex items-center gap-1">
                  <Sparkle weight="bold" className="w-3 h-3" />
                  Verified Hive Index
                </span>
              </div>

              <div className="flex items-baseline justify-between pt-1">
                <div>
                  <span className="text-3xl font-semibold text-foreground">
                    {result.mindshareIndex != null ? result.mindshareIndex.toFixed(1) : "—"}
                  </span>
                  <span className="text-xs text-muted-foreground ml-1">/ 100</span>
                </div>
                <span className="text-[11px] text-muted-foreground font-sans">
                  7d mean vs 90d peak
                </span>
              </div>

              {/* Progress Meter */}
              <div className="w-full bg-muted/5 h-2 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, result.mindshareIndex || 0))}%` }}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  triggerHaptic("selection");
                  const targetSignal = result.signals?.[0]?.id || `sig-${result.topic?.slug}-7d`;
                  if (onSelectSignal) onSelectSignal(targetSignal);
                  onClose();
                }}
                className="flex-1 py-3 px-4 rounded-md bg-primary hover:bg-primary text-primary-foreground font-semibold text-xs   transition-all cursor-pointer  flex items-center justify-center gap-2"
              >
                <span>Explore Market</span>
                <ArrowRight weight="bold" className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                type="button"
                onClick={handleReset}
                className="py-3 px-4 rounded-md bg-muted/5 hover:bg-muted/10 text-foreground font-sans text-xs transition-colors cursor-pointer border border-border"
              >
                Propose Another
              </Button>
            </div>
          </div>
        )}

        {/* 4. REVIEW / DUPLICATE / REJECTED STATES */}
        {status === "review" && (
          <div className="space-y-4 animate-in fade-in">
            <div className="p-4 rounded-md bg-signal-attention/10 border border-signal-attention/30 space-y-2">
              <div className="flex items-center gap-2 text-signal-attention font-sans font-bold text-xs  ">
                <Clock weight="bold" className="w-4 h-4" />
                <span>Queued for Editorial Review</span>
              </div>
              <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                {errorMsg ||
                  result?.reason ||
                  "This submission contains terms requiring standard editorial confirmation."}
              </p>
            </div>
            <Button
              variant="outline"
              type="button"
              onClick={handleReset}
              className="w-full py-3 px-4 rounded-md bg-muted/10 hover:bg-muted/15 text-foreground font-sans text-xs transition-colors cursor-pointer border border-border"
            >
              Try Another Submission
            </Button>
          </div>
        )}

        {status === "duplicate" && result && (
          <div className="space-y-4 animate-in fade-in">
            <div className="p-4 rounded-md bg-signal-market/10 border border-signal-market/30 space-y-2">
              <div className="flex items-center gap-2 text-signal-market font-sans font-bold text-xs  ">
                <Stack weight="bold" className="w-4 h-4" />
                <span>Topic Already Listed</span>
              </div>
              <h3 className="text-base font-bold text-foreground">{result.displayName || query}</h3>
              <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                {result.message || "An active Hive forecast market already exists for this topic."}
              </p>
            </div>
            <Button
              variant="outline"
              type="button"
              onClick={handleReset}
              className="w-full py-3 px-4 rounded-md bg-primary hover:bg-primary text-primary-foreground font-semibold text-xs   cursor-pointer "
            >
              Try Another Subject
            </Button>
          </div>
        )}

        {status === "rejected" && (
          <div className="space-y-4 animate-in fade-in">
            <div className="p-4 rounded-md bg-signal-negative/10 border border-signal-negative/30 space-y-2">
              <div className="flex items-center gap-2 text-signal-negative font-sans font-bold text-xs  ">
                <Warning weight="bold" className="w-4 h-4" />
                <span>Criteria Not Met</span>
              </div>
              <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                {errorMsg || result?.reason || "The proposal failed verification standards."}
              </p>
            </div>
            <Button
              variant="outline"
              type="button"
              onClick={handleReset}
              className="w-full py-3 px-4 rounded-md bg-primary hover:bg-primary text-primary-foreground font-semibold text-xs   cursor-pointer  flex items-center justify-center gap-2"
            >
              <ArrowCounterClockwise weight="bold" className="w-4 h-4" />
              <span>Try Again</span>
            </Button>
          </div>
        )}

        {/* 5. IDLE STATE: SOURCED CLAIM FORM */}
        {status === "idle" && activeTab === "claim" && (
          <form onSubmit={handleProposeClaim} className="space-y-4">
            {/* Not Logged In Notice */}
            {!user && (
              <div className="p-3 rounded-md bg-muted/5 border border-border flex items-center justify-between text-xs font-sans">
                <span className="text-muted-foreground font-sans">
                  You can propose claims as a guest, or sign in to build your forecaster reputation.
                </span>
                {onOpenAuth && (
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => onOpenAuth("login")}
                    className="text-primary hover:underline font-bold whitespace-nowrap ml-3 cursor-pointer"
                  >
                    Sign In
                  </Button>
                )}
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-md bg-signal-negative/10 border border-signal-negative/30 text-signal-negative text-xs font-sans flex items-center gap-2">
                <Warning weight="bold" className="w-4 h-4 text-signal-negative flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Entity & Speaker */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-sans text-muted-foreground font-bold ">
                  Company / Entity *
                </label>
                <input
                  type="text"
                  required
                  value={entityName}
                  onChange={(e) => setEntityName(e.target.value)}
                  placeholder="e.g. Cognition AI, Anthropic"
                  className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none font-sans"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-sans text-muted-foreground font-bold ">
                  Speaker Attribution *
                </label>
                <input
                  type="text"
                  required
                  value={speaker}
                  onChange={(e) => setSpeaker(e.target.value)}
                  placeholder="e.g. Scott Wu (CEO), Official Blog"
                  className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none font-sans"
                />
              </div>
            </div>

            {/* Verbatim Quote */}
            <div className="space-y-1">
              <label className="text-[11px] font-sans text-muted-foreground font-bold  flex items-center justify-between">
                <span>Verbatim Public Quote *</span>
                <span className="text-[10px] text-muted-foreground font-normal">Exact words</span>
              </label>
              <textarea
                rows={2}
                required
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder="e.g. 'Devin performs autonomously like an entry-level software engineer...'"
                className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none font-sans resize-none"
              />
            </div>

            {/* Source Link & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-[11px] font-sans text-muted-foreground font-bold  flex items-center justify-between">
                  <span>Public Source Link (URL) *</span>
                  <span className="text-[10px] text-primary/80">Public only</span>
                </label>
                <input
                  type="url"
                  required
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://twitter.com/... or https://company.com/blog"
                  className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none font-sans"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-sans text-muted-foreground font-bold ">
                  Claim Date
                </label>
                <input
                  type="date"
                  value={claimedAt}
                  onChange={(e) => setClaimedAt(e.target.value)}
                  className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground focus:outline-none font-sans"
                />
              </div>
            </div>

            {/* Checkable Milestone */}
            <div className="space-y-1">
              <label className="text-[11px] font-sans text-muted-foreground font-bold  flex items-center justify-between">
                <span>Checkable Milestone (Empirical Falsifiable Test) *</span>
                <span className="text-[10px] text-muted-foreground font-normal">Objective</span>
              </label>
              <textarea
                rows={2}
                required
                value={checkableMilestone}
                onChange={(e) => setCheckableMilestone(e.target.value)}
                placeholder="e.g. SWE-bench Verified score exceeds 50% published on official leaderboard"
                className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none font-sans resize-none"
              />
            </div>

            {/* Resolution Authority & Deadline */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-sans text-muted-foreground font-bold ">
                  Named Resolution Authority *
                </label>
                <input
                  type="text"
                  required
                  value={resolutionAuthorityName}
                  onChange={(e) => setResolutionAuthorityName(e.target.value)}
                  placeholder="e.g. SWE-bench Leaderboard, SEC"
                  className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none font-sans"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-sans text-muted-foreground font-bold ">
                  Resolution Deadline
                </label>
                <input
                  type="date"
                  value={resolutionDate}
                  onChange={(e) => setResolutionDate(e.target.value)}
                  className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground focus:outline-none font-sans"
                />
              </div>
            </div>

            {/* Example Suggestions */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-sans text-muted-foreground   block">
                Quick fill examples:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {EXAMPLE_CLAIMS.map((c) => (
                  <Button
                    variant="outline"
                    key={c.entity}
                    type="button"
                    onClick={() => {
                      setEntityName(c.entity);
                      setSpeaker(c.speaker);
                      setQuote(c.quote);
                      setSourceUrl(c.url);
                      setCheckableMilestone(c.milestone);
                      setResolutionAuthorityName(c.authority);
                    }}
                    className="px-2.5 py-1 rounded-md text-xs font-sans bg-muted/5 hover:bg-muted/10 text-muted-foreground border border-border transition-colors cursor-pointer"
                  >
                    {c.entity} ({c.speaker.split(",")[0]})
                  </Button>
                ))}
              </div>
            </div>

            {/* Submit Button */}
            <Button type="submit" className="w-full h-11">
              <Target weight="bold" className="w-4 h-4" />
              <span>Track & List Public Claim</span>
            </Button>
          </form>
        )}

        {/* 6. IDLE STATE: HIVE ATTENTION SEARCH */}
        {status === "idle" && activeTab === "hive" && (
          <div className="space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-sans font-bold text-muted-foreground   flex items-center justify-between">
                <span>Topic Name or Wikipedia Article</span>
                <span className="text-[10px] text-muted-foreground font-normal">
                  English Wikipedia
                </span>
              </label>
              <div className="relative">
                <MagnifyingGlass
                  weight="bold"
                  className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3.5 pointer-events-none"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && query.trim().length >= 2) {
                      e.preventDefault();
                      handleProposeHive();
                    }
                  }}
                  placeholder="e.g. Nuclear Fusion, Quantum Computing, OpenAI..."
                  className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md pl-10 pr-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none font-sans"
                  autoFocus
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-sans text-muted-foreground   block">
                Suggested verifiable subjects:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {EXAMPLE_TOPICS.map((topic) => (
                  <Button
                    variant="outline"
                    key={topic}
                    type="button"
                    onClick={() => {
                      setQuery(topic);
                      handleProposeHive(topic);
                    }}
                    className="px-2.5 py-1 rounded-md text-xs font-sans bg-muted/5 hover:bg-muted/10 text-muted-foreground border border-border transition-colors cursor-pointer"
                  >
                    {topic}
                  </Button>
                ))}
              </div>
            </div>

            <Button
              type="button"
              disabled={query.trim().length < 2}
              onClick={() => handleProposeHive()}
              className="w-full h-11"
            >
              <Sparkle weight="bold" className="w-4 h-4" />
              <span>Verify & List Hive Topic</span>
            </Button>
          </div>
        )}
      </div>
    </EditorialDialog>
  );
};
