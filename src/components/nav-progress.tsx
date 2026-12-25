import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";

/**
 * Thin 2px top-edge navigation progress bar triggered on route transitions.
 */
export function NavProgress() {
  const isNavigating = useRouterState({
    select: (s) => s.status === "pending" || s.isLoading,
  });
  const locationKey = useRouterState({
    select: (s) => s.location.pathname + s.location.searchStr,
  });

  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const didMount = useRef(false);
  const trickleRef = useRef<number | null>(null);
  const hideRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (trickleRef.current !== null) {
      window.clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
    if (hideRef.current !== null) {
      window.clearTimeout(hideRef.current);
      hideRef.current = null;
    }
  };

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }

    clearTimers();
    setVisible(true);
    setProgress(22);

    if (isNavigating) {
      trickleRef.current = window.setInterval(() => {
        setProgress((prev) => {
          if (prev >= 88) return prev;
          return prev + Math.max(1.5, (90 - prev) * 0.14);
        });
      }, 140);
      return clearTimers;
    }

    // Complete smoothly when navigation settles (or for fast cached routes).
    const completeTimer = window.setTimeout(() => setProgress(100), 40);
    hideRef.current = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 320);

    return () => {
      window.clearTimeout(completeTimer);
      clearTimers();
    };
  }, [isNavigating, locationKey]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] overflow-hidden transition-opacity duration-200"
      style={{ opacity: visible ? 1 : 0 }}
    >
      <div
        className="h-full w-full origin-left bg-signal transition-transform duration-200 ease-out"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
}
