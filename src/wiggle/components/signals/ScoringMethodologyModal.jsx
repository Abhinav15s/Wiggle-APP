import EditorialDialog from "../EditorialDialog";
import React, { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import MethodologyContent from "./MethodologyContent";

export const ScoringMethodologyModal = ({ isOpen, onClose }) => {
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
      title="How Hive & Attention Share Work"
      eyebrow="WIGGLE ROOM / METHODOLOGY"
      description="Pillar weights, fixed-universe share math, update cadence, and coverage limitations."
      onClose={onClose}
      className="editorial-reading-dialog"
    >
      <div className="editorial-dialog-body editorial-reading space-y-5">
        <MethodologyContent compact />
        <div className="pt-3 border-t border-border/60 flex justify-end">
          <Link
            to="/methodology"
            onClick={onClose}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <span>Open full methodology page</span>
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </EditorialDialog>
  );
};

export default ScoringMethodologyModal;
