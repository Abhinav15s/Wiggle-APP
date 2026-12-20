import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { pageHead } from "@/lib/page-head";
import MethodologyContent from "../wiggle/components/signals/MethodologyContent";

export const Route = createFileRoute("/methodology")({
  head: () =>
    pageHead(
      "Methodology — Wiggle Room",
      "How the Hive Index (0–100) and mindshare share (%) are calculated, snapshot cadence, inclusion criteria, and known limitations.",
    ),
  component: MethodologyPage,
});

function MethodologyPage() {
  return (
    <div className="py-8 sm:py-10 max-w-3xl mx-auto space-y-6">
      <div className="space-y-3 border-b border-border/70 pb-5">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Mindshare</span>
        </Link>
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
            WIGGLE ROOM / METHODOLOGY
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground mt-1">
            How Hive &amp; Mindshare Work
          </h1>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            Transparent pillar weights, fixed-universe share math, 4-hour snapshot cadence, and
            honest coverage boundaries.
          </p>
        </div>
      </div>

      <MethodologyContent />
    </div>
  );
}
