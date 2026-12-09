import React, { useState, useEffect } from "react";
import { ShieldCheck, X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

const CookieBanner = ({ onOpenLegal }) => {
  const [isVisible, setIsVisible] = useState(false);
  useEffect(() => {
    const consent = localStorage.getItem("wiggle_cookie_consent");
    if (!consent) {
      setIsVisible(true);
    }
  }, []);
  const handleAccept = () => {
    localStorage.setItem("wiggle_cookie_consent", "accepted");
    setIsVisible(false);
  };
  if (!isVisible) return null;
  return (
    <aside aria-label="Privacy and Local Storage Notice" className="editorial-storage-notice">
      <div className="editorial-storage-notice-inner">
        <div className="flex items-center gap-2.5 min-w-0">
          <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Essential storage remembers your preferences. No advertising trackers.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Button
            variant="link"
            className="p-0 h-auto text-xs text-muted-foreground"
            onClick={() => onOpenLegal?.("privacy")}
          >
            Privacy policy
          </Button>
          <Button variant="outline" size="sm" className="h-7 text-xs px-3" onClick={handleAccept}>
            Got it
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground"
            onClick={handleAccept}
            aria-label="Dismiss notice"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      </div>
    </aside>
  );
};
export default CookieBanner;
