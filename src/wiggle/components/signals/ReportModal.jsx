import EditorialDialog from "../EditorialDialog";
import { Button } from "@/components/ui/button";
import React, { useState, useEffect } from "react";
import { submitSection5Complaint } from "../../utils/signals/signalsService";
import { calculateSection5Deadline } from "../../utils/signals/signalFormatters";
import { triggerHaptic } from "../../utils/haptics";
import {
  X,
  ShieldWarning,
  Clock,
  CheckCircle,
  Warning,
  FileText,
  Copy,
  Check,
  Scales,
} from "@phosphor-icons/react";
export const ReportModal = ({ isOpen, onClose, signal, user }) => {
  const [complainantName, setComplainantName] = useState(user?.name || "");
  const [complainantEmail, setComplainantEmail] = useState(user?.email || "");
  const [jurisdiction, setJurisdiction] = useState("England & Wales");
  const [complaintType, setComplaintType] = useState("defamatory");
  const [defamatoryWords, setDefamatoryWords] = useState("");
  const [whyDefamatory, setWhyDefamatory] = useState("");
  const [requestedAction, setRequestedAction] = useState("takedown");
  const [truthDeclaration, setTruthDeclaration] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [copiedRef, setCopiedRef] = useState(false);
  // Auto-populate words complained of if quoting a claim
  useEffect(() => {
    if (signal?.sourceClaim?.quote && !defamatoryWords) {
      setDefamatoryWords(`"${signal.sourceClaim.quote}"`);
    }
  }, [signal]);
  // Reset when opened
  useEffect(() => {
    if (isOpen) {
      setReceipt(null);
      setErrorMsg(null);
      setTruthDeclaration(false);
      setCopiedRef(false);
      if (user?.name && !complainantName) setComplainantName(user.name);
      if (user?.email && !complainantEmail) setComplainantEmail(user.email);
    }
  }, [isOpen]);
  const deadlinePreview = calculateSection5Deadline(new Date());
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!complainantName.trim()) {
      setErrorMsg("Please enter your full legal name or entity name.");
      triggerHaptic("error");
      return;
    }
    if (!complainantEmail.trim() || !complainantEmail.includes("@")) {
      setErrorMsg("Please enter a valid contact email address.");
      triggerHaptic("error");
      return;
    }
    if (!defamatoryWords.trim() || defamatoryWords.trim().length < 5) {
      setErrorMsg("Please specify the exact words or claim statement complained of.");
      triggerHaptic("error");
      return;
    }
    if (!whyDefamatory.trim() || whyDefamatory.trim().length < 10) {
      setErrorMsg("Please explain why the statement is inaccurate, misleading, or defamatory.");
      triggerHaptic("error");
      return;
    }
    if (!truthDeclaration) {
      setErrorMsg(
        "You must sign the Declaration of Truth to proceed under Section 5 notice regulations.",
      );
      triggerHaptic("error");
      return;
    }
    triggerHaptic("medium");
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const payload = {
        signalId: signal.id,
        complainantName: complainantName.trim(),
        complainantEmail: complainantEmail.trim(),
        complainantJurisdiction: jurisdiction,
        complaintType,
        defamatoryWords: defamatoryWords.trim(),
        whyDefamatory: whyDefamatory.trim(),
        requestedAction,
        truthDeclaration,
      };
      const res = await submitSection5Complaint(payload);
      if (!res.success) {
        setErrorMsg(res.message || "Failed to submit notice.");
        triggerHaptic("error");
        setIsSubmitting(false);
        return;
      }
      setReceipt(res);
      triggerHaptic("success");
    } catch (err) {
      setErrorMsg(err.message || "An unexpected error occurred.");
      triggerHaptic("error");
    } finally {
      setIsSubmitting(false);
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
  const handleCopyRef = () => {
    if (!receipt?.complaintId) return;
    navigator.clipboard.writeText(receipt.complaintId);
    setCopiedRef(true);
    triggerHaptic("light");
    setTimeout(() => setCopiedRef(false), 2000);
  };
  if (!isOpen || !signal) return null;
  return (
    <EditorialDialog
      title="Statutory Notice of Complaint"
      eyebrow="REPORT A SIGNAL"
      description="UK Defamation Regulations 2013 · Section 5 procedure"
      onClose={onClose}
      className="editorial-form-dialog"
    >
      {/* Body */}
      <div className="editorial-dialog-body space-y-6">
        {/* 1. SUCCESS RECEIPT STATE */}
        {receipt ? (
          <div className="space-y-5 animate-in fade-in">
            <div className="p-4 rounded-md bg-signal-positive/10 border border-signal-positive/30 space-y-2">
              <div className="flex items-center gap-2 text-signal-positive font-sans font-bold text-xs  ">
                <CheckCircle weight="bold" className="w-4 h-4" />
                <span>Statutory Notice Recorded</span>
              </div>
              <h3 className="text-lg font-semibold text-foreground">
                Notice Reference: {receipt.complaintId}
              </h3>
              <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                Your formal notice regarding "{signal.title}" has been registered in the compliance
                ledger. Under the UK <em>Defamation (Operators of Websites) Regulations 2013</em>,
                Wiggle Room maintains a strict 48-hour working timetable.
              </p>
            </div>

            {/* SLA Timetable Card */}
            <div className="bg-card border border-border rounded-md p-4 space-y-3 font-sans">
              <div className="flex items-center justify-between text-xs pb-2 border-b border-border">
                <span className="text-muted-foreground font-bold   text-[10px]">
                  Statutory Timetable
                </span>
                <span className="text-primary font-bold text-[10px] flex items-center gap-1">
                  <Clock weight="bold" className="w-3 h-3" />
                  48 Working-Hours SLA
                </span>
              </div>

              <div className="space-y-1 pt-1">
                <span className="text-[10px] text-muted-foreground  block">
                  Response Deadline (Excl. Weekends/Holidays)
                </span>
                <span className="text-base font-semibold text-foreground">
                  {receipt.deadlineFormatted}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <div className="bg-background/40 border border-border rounded-md p-2.5 space-y-0.5">
                  <span className="text-[9px] text-muted-foreground  block">Time Remaining</span>
                  <span className="text-sm font-bold text-signal-attention">
                    ~{receipt.hoursRemaining} Hours
                  </span>
                </div>
                <div className="bg-background/40 border border-border rounded-md p-2.5 space-y-0.5">
                  <span className="text-[9px] text-muted-foreground  block">Complaint Status</span>
                  <span className="text-sm font-bold text-signal-positive ">Queued</span>
                </div>
              </div>

              <div className="pt-2 border-t border-border text-[11px] text-muted-foreground font-sans leading-relaxed">
                Next procedural step: Within 48 working hours, Wiggle Room will either notify the
                submitter with a 5-day response window or remove the disputed claim.
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <Button
                variant="outline"
                type="button"
                onClick={handleCopyRef}
                className="flex-1 py-3 px-4 rounded-md bg-muted/10 hover:bg-muted/15 text-foreground font-sans font-bold text-xs   transition-colors cursor-pointer border border-border flex items-center justify-center gap-2"
              >
                {copiedRef ? (
                  <Check weight="bold" className="w-4 h-4 text-signal-positive" />
                ) : (
                  <Copy weight="bold" className="w-4 h-4" />
                )}
                <span>{copiedRef ? "Reference Copied" : "Copy Reference ID"}</span>
              </Button>
              <Button
                variant="outline"
                type="button"
                onClick={onClose}
                className="py-3 px-5 rounded-md bg-primary hover:bg-primary text-primary-foreground font-semibold text-xs   transition-all cursor-pointer "
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          /* 2. NOTICE INPUT FORM */
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Target Claim Summary */}
            <div className="p-3.5 rounded-md bg-muted/5 border border-border space-y-1.5">
              <span className="text-[10px] font-sans  text-muted-foreground font-bold block">
                Subject of Notice:
              </span>
              <h4 className="text-sm font-bold text-foreground leading-snug">{signal.title}</h4>
              {signal.sourceClaim && (
                <p className="text-xs font-serif italic text-muted-foreground border-l-2 border-primary/60 pl-2 py-0.5">
                  "{signal.sourceClaim.quote}" — {signal.sourceClaim.speaker}
                </p>
              )}
            </div>

            {/* Statutory Notice Explainer */}
            <div className="p-3 rounded-md bg-signal-attention/5 border border-signal-attention/20 text-xs font-sans text-muted-foreground flex items-start gap-2.5">
              <ShieldWarning
                weight="bold"
                className="w-4 h-4 text-signal-attention flex-shrink-0 mt-0.5"
              />
              <div className="space-y-1 text-[11px] leading-relaxed">
                <strong className="text-signal-attention font-sans block">
                  UK Defamation Act 2013 Section 5 Notice
                </strong>
                <span>
                  To claim protection or request procedural takedown, complainants must provide
                  their legal name, valid email, and specify the exact factual inaccuracies causing
                  serious commercial or personal harm.
                </span>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-md bg-signal-negative/10 border border-signal-negative/30 text-signal-negative text-xs font-sans flex items-center gap-2">
                <Warning weight="bold" className="w-4 h-4 text-signal-negative flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Name & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-sans text-muted-foreground font-bold ">
                  Complainant Legal Name *
                </label>
                <input
                  type="text"
                  required
                  value={complainantName}
                  onChange={(e) => setComplainantName(e.target.value)}
                  placeholder="e.g. Cognition AI Legal Counsel"
                  className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none font-sans"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-sans text-muted-foreground font-bold ">
                  Official Contact Email *
                </label>
                <input
                  type="email"
                  required
                  value={complainantEmail}
                  onChange={(e) => setComplainantEmail(e.target.value)}
                  placeholder="legal@company.com"
                  className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none font-sans"
                />
              </div>
            </div>

            {/* Jurisdiction & Complaint Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-sans text-muted-foreground font-bold ">
                  Jurisdiction
                </label>
                <select
                  value={jurisdiction}
                  onChange={(e) => setJurisdiction(e.target.value)}
                  className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground focus:outline-none font-sans cursor-pointer"
                >
                  <option value="England & Wales">England & Wales (Defamation Act 2013)</option>
                  <option value="Scotland">Scotland</option>
                  <option value="European Union">European Union</option>
                  <option value="United States">United States</option>
                  <option value="Other">Other Global Jurisdiction</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-sans text-muted-foreground font-bold ">
                  Grounds for Notice *
                </label>
                <select
                  value={complaintType}
                  onChange={(e) => setComplaintType(e.target.value)}
                  className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground focus:outline-none font-sans cursor-pointer"
                >
                  <option value="defamatory">Defamatory Meaning / Unfounded Allegation</option>
                  <option value="misquotation">
                    Inaccurate Quote Attribution / Out of Context
                  </option>
                  <option value="private_individual">Private Individual (Non-Public Figure)</option>
                  <option value="ip_nda">Confidential / Proprietary Information</option>
                  <option value="other">Other Statutory Breach</option>
                </select>
              </div>
            </div>

            {/* Exact Words Complained of */}
            <div className="space-y-1">
              <label className="text-[11px] font-sans text-muted-foreground font-bold  flex items-center justify-between">
                <span>Exact Words Complained Of (Section 5(6)(c)) *</span>
                <span className="text-[10px] text-muted-foreground font-normal">Verbatim text</span>
              </label>
              <textarea
                rows={2}
                required
                value={defamatoryWords}
                onChange={(e) => setDefamatoryWords(e.target.value)}
                placeholder="Paste or cite the exact phrase or claim being challenged..."
                className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none font-sans resize-none"
              />
            </div>

            {/* Why Defamatory / Inaccurate */}
            <div className="space-y-1">
              <label className="text-[11px] font-sans text-muted-foreground font-bold  flex items-center justify-between">
                <span>Statement of Inaccuracy or Serious Harm (Section 5(6)(d)) *</span>
                <span className="text-[10px] text-muted-foreground font-normal">Factual basis</span>
              </label>
              <textarea
                rows={3}
                required
                value={whyDefamatory}
                onChange={(e) => setWhyDefamatory(e.target.value)}
                placeholder="Explain why the claim is false, unverified, or causing serious harm to commercial reputation..."
                className="w-full bg-background/60 border border-border focus:border-primary/50 rounded-md px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none font-sans resize-none"
              />
            </div>

            {/* Requested Action */}
            <div className="space-y-1">
              <label className="text-[11px] font-sans text-muted-foreground font-bold ">
                Requested Action
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: "takedown", label: "Complete Removal" },
                  { id: "correction", label: "Quote Correction" },
                  { id: "clarification", label: "Add Source Note" },
                ].map((act) => (
                  <Button
                    variant={requestedAction === act.id ? "default" : "outline"}
                    aria-pressed={requestedAction === act.id}
                    key={act.id}
                    type="button"
                    onClick={() => setRequestedAction(act.id)}
                    className="p-2 text-xs text-center"
                  >
                    {act.label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Declaration of Truth Checkbox */}
            <div className="p-3 rounded-md bg-muted/5 border border-border space-y-1">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={truthDeclaration}
                  onChange={(e) => setTruthDeclaration(e.target.checked)}
                  className="mt-0.5 rounded border-border text-primary focus:ring-primary cursor-pointer"
                />
                <span className="text-[11px] text-muted-foreground font-sans leading-relaxed">
                  <strong>Declaration of Truth:</strong> I confirm that the information provided in
                  this notice is true and accurate to the best of my knowledge, and that I am the
                  complainant or authorized to act on behalf of the complainant.
                </span>
              </label>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isSubmitting || !truthDeclaration}
              className="w-full h-11"
            >
              <FileText weight="bold" className="w-4 h-4" />
              <span>
                {isSubmitting ? "Recording Notice..." : "Submit Statutory Notice (48h SLA)"}
              </span>
            </Button>
          </form>
        )}
      </div>
    </EditorialDialog>
  );
};
