import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function EditorialDialog({
  title,
  eyebrow = "WIGGLE ROOM",
  description,
  onClose,
  children,
  className = "",
}) {
  const panel = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const element = panel.current;
    if (!element) return;
    element.focus();
    const keydown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
      if (event.key !== "Tab") return;
      const focusable = [
        ...element.querySelectorAll(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]',
        ),
      ].filter((node) => node.getClientRects().length);
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) {
        event.preventDefault();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === element)
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || document.activeElement === element)
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    element.addEventListener("keydown", keydown);
    return () => {
      element.removeEventListener("keydown", keydown);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [onClose]);
  return (
    <div className="editorial-overlay" onClick={onClose}>
      <section
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-lenis-prevent
        className={`editorial-dialog ${className}`}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="editorial-dialog-header">
          <div className="min-w-0">
            <p className="forecast-eyebrow mb-3">{eyebrow}</p>
            <h2>{title}</h2>
            {description && (
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{description}</p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="shrink-0 text-muted-foreground"
          >
            <X className="size-4" />
          </Button>
        </header>
        {children}
      </section>
    </div>
  );
}
