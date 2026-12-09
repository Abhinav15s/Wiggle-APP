import { useEffect } from "react";
import Lenis from "lenis";
/**
 * Returns the current active Lenis instance if initialized.
 */
export const getLenis = () => {
  if (typeof window === "undefined") return undefined;
  return window.__lenis;
};
/**
 * Smoothly scrolls to a target position, selector, or element using Lenis if available,
 * falling back to native browser scrolling.
 */
export const smoothScrollTo = (target, options = {}) => {
  if (typeof window === "undefined") return;
  const duration = options.duration ?? 0.9;
  const offset = options.offset ?? 0;
  const immediate = options.immediate ?? false;
  if (window.__lenis) {
    window.__lenis.scrollTo(target, {
      offset,
      duration,
      immediate,
      lock: options.lock ?? false,
      onComplete: options.onComplete,
    });
  } else {
    if (typeof target === "number") {
      window.scrollTo({ top: target + offset, behavior: immediate ? "auto" : "smooth" });
    } else if (typeof target === "string") {
      const el = document.querySelector(target);
      if (el) el.scrollIntoView({ behavior: immediate ? "auto" : "smooth" });
    } else if (target instanceof HTMLElement) {
      target.scrollIntoView({ behavior: immediate ? "auto" : "smooth" });
    }
  }
};
/**
 * Smoothly scrolls the window to the top using Lenis physics.
 */
export const smoothScrollToTop = (duration = 0.85) => {
  smoothScrollTo(0, { duration, immediate: false });
};
/**
 * Custom React hook to subscribe to Lenis scroll events.
 * Provides live scroll position, velocity, direction, and progress without event thrashing.
 */
export function useLenis(callback, deps = []) {
  useEffect(() => {
    if (!callback || typeof window === "undefined") return;
    let cleanup;
    let cancelled = false;
    let attempts = 0;
    const maxAttempts = 30; // ~500ms max wait for Lenis initialization
    const attach = () => {
      if (cancelled) return;
      const lenis = window.__lenis;
      if (lenis) {
        const handler = () => callback(lenis);
        lenis.on("scroll", handler);
        cleanup = () => lenis.off("scroll", handler);
      } else if (attempts < maxAttempts) {
        attempts++;
        requestAnimationFrame(attach);
      } else {
        // Safe fallback for prefers-reduced-motion or disabled smooth scroll
        const fallbackHandler = () => {
          callback({
            scroll: window.scrollY,
            velocity: 0,
            direction: 1,
            progress:
              window.scrollY /
              Math.max(1, document.documentElement.scrollHeight - window.innerHeight),
          });
        };
        window.addEventListener("scroll", fallbackHandler, { passive: true });
        cleanup = () => window.removeEventListener("scroll", fallbackHandler);
      }
    };
    attach();
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, deps);
}
/**
 * Forces Lenis to recalculate document dimensions.
 * Useful after dynamic DOM updates or tab transitions.
 */
export const resizeLenis = () => {
  if (typeof window !== "undefined" && window.__lenis) {
    window.__lenis.resize();
  }
};
/**
 * Initializes and manages Darkroom Engineering Lenis smooth scrolling.
 * - Provides weighted desktop momentum gliding with exponential deceleration.
 * - Preserves native touch momentum on mobile devices.
 * - Automatically intercepts in-page hash links (#target) for smooth gliding.
 * - Respects data-lenis-prevent="true" for modal and nested scrolling.
 * - Respects prefers-reduced-motion.
 * - Coordinates with modal states.
 */
export function useLenisScroll({ enabled = true, isPaused = false } = {}) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    // Respect reduced motion accessibility preferences
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const lenis = new Lenis({
      duration: 1.15, // Responsive momentum glide duration
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // Apple-grade exponential deceleration
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true, // Smooth mouse wheel increments
      wheelMultiplier: 1.05, // Crisp, natural trackpad and wheel response
      touchMultiplier: 1.2, // Keep mobile touch natural
      syncTouch: false, // Do not hijack mobile touch
      autoRaf: false, // We run our own high-precision requestAnimationFrame loop
      prevent: (node) => {
        if (!node || typeof node.closest !== "function") return false;
        return Boolean(
          node.closest?.('[data-lenis-prevent="true"], [role="dialog"], [aria-modal="true"]'),
        );
      },
    });
    window.__lenis = lenis;
    let rafId;
    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);
    // Smooth scroll for internal hash anchor links
    const handleAnchorClick = (e) => {
      const target = e.target?.closest("a");
      if (!target) return;
      const href = target.getAttribute("href");
      if (href && href.startsWith("#") && href.length > 1) {
        const targetElement = document.querySelector(href);
        if (targetElement) {
          e.preventDefault();
          lenis.scrollTo(targetElement, { offset: -70, duration: 1.0 });
        }
      }
    };
    document.addEventListener("click", handleAnchorClick);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("click", handleAnchorClick);
      lenis.destroy();
      delete window.__lenis;
    };
  }, [enabled]);
  // Pause / resume scroll loop when full-screen modals open
  useEffect(() => {
    if (!window.__lenis) return;
    if (isPaused) {
      window.__lenis.stop();
    } else {
      window.__lenis.start();
      window.__lenis.resize();
    }
  }, [isPaused]);
}
