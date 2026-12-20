import React, { useEffect, useRef } from "react";
import { ArrowDownRight, ArrowUpRight, Minus, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSignalImageUrl, getSignalFallbackImage } from "../../utils/signals/signalFormatters";

const OFFLINE_FALLBACK_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#1f1f1c"/><circle cx="60" cy="60" r="26" fill="none" stroke="#e5c224" stroke-opacity="0.35" stroke-width="2"/><circle cx="60" cy="60" r="10" fill="#e5c224" fill-opacity="0.45"/></svg>',
  );

function resolveEntityFaviconDomain(key) {
  if (key.includes("openai") || key.includes("gpt")) return "openai.com";
  if (key.includes("nvidia") || key.includes("nvda")) return "nvidia.com";
  if (key.includes("tesla") || key.includes("tsla")) return "tesla.com";
  if (key.includes("spacex")) return "spacex.com";
  if (key.includes("stripe")) return "stripe.com";
  if (key.includes("microsoft") || key.includes("msft")) return "microsoft.com";
  if (key.includes("apple") || key.includes("aapl")) return "apple.com";
  if (key.includes("meta")) return "meta.com";
  return null;
}

export function EntityBadge({ signal, variant = "chip", className = "" }) {
  const key = `${signal?.id || ""} ${signal?.entityName || ""} ${signal?.observableTicker || ""}`.toLowerCase();
  const isHero = variant === "hero";
  const box = isHero
    ? "size-12 sm:size-14 rounded-md shrink-0 select-none"
    : "size-5 rounded-[4px] shrink-0 select-none";
  const glyph = isHero ? "w-[56%] h-[56%]" : "size-3.5";
  const monoSize = isHero ? "text-base sm:text-lg" : "text-[9px]";

  // Official-color inline vector icons for core brands, crypto & public institutions (zero 404s, zero decorative gradients)
  if (key.includes("anthropic") || key.includes("claude")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#D97757] text-[#141413] ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph} fill="currentColor">
          <path d="M13.83 4h-2.9l5.57 16h2.9L13.83 4Zm-6.33 0L2 20h2.88l1.13-3.38h5.3l1.13 3.38h2.92L9.82 4H7.5Zm-.62 10.1 1.78-5.32 1.78 5.32H6.88Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("gemini") || key.includes("google")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#182030] border border-[#60A5FA]/40 text-[#93C5FD] ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph} fill="currentColor">
          <path d="M12 2c.7 5.2 4.8 9.3 10 10-5.2.7-9.3 4.8-10 10-.7-5.2-4.8-9.3-10-10C7.2 11.3 11.3 7.2 12 2Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("amazon") || key.includes("aws")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#232F3E] border border-[#FF9900]/45 ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph}>
          <path
            fill="#FFFFFF"
            d="M12.6 13.7c-.2.1-.4.2-.6.2-.5 0-.8-.3-.8-.8V9.9c0-.9-.6-1.5-1.7-1.5-1 0-1.9.5-2.1 1.3h1.2c.1-.3.4-.5.8-.5.5 0 .7.2.7.7v.3c-1.5.1-2.7.7-2.7 1.8 0 .9.7 1.5 1.7 1.5.7 0 1.3-.3 1.7-.8l.2.6h1.3l.3-1.6Z"
          />
          <path
            fill="#FF9900"
            d="M4.2 16.5c2.2 1.8 5.2 2.7 8.4 2.7 2.8 0 5.4-.8 7.5-2.3.3-.2.1-.6-.3-.4-2.3 1-4.8 1.5-7.4 1.5-2.7 0-5.4-.7-7.8-2-.3-.2-.7.2-.4.5Zm16.5-1.1c-.3-.4-1.8-.2-2.5-.1-.2 0-.3.2-.1.3 1.2.9 2.2.8 2.4 1.1.2.3-.3 1.4-.6 1.8-.1.2.1.3.3.2.8-.6 1.2-2 .9-2.8-.1-.2-.2-.4-.4-.5Z"
          />
        </svg>
      </span>
    );
  }

  if (key.includes("pqc") || key.includes("post-quantum")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#0D222B] border border-[#22D3EE]/40 text-[#22D3EE] ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3 5 6v6c0 4.6 3 8.4 7 9.6 4-1.2 7-5 7-9.6V6l-7-3Z" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        </svg>
      </span>
    );
  }

  if (key.includes("btc") || key.includes("bitcoin")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#F7931A] text-white ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph} fill="currentColor">
          <path d="M15.4 11.4c.9-.5 1.4-1.3 1.2-2.4-.2-1.4-1.4-2-3.2-2.2V4.5h-1.4v2.2h-1.1V4.5H9.5v2.2H6.7v1.5h1.1c.6 0 .8.2.8.7v6.2c0 .4-.2.6-.7.6H6.7v1.6h2.8v2.2h1.4v-2.2H12v2.2h1.4v-2.2c2.3-.2 3.8-1.1 4-2.9.2-1.4-.5-2.4-2-3Zm-4.5-3.3h1.7c.9 0 1.6.4 1.6 1.2 0 .8-.7 1.3-1.6 1.3h-1.7V8.1Zm1.9 7.3h-1.9v-2.8h1.9c1.1 0 1.9.5 1.9 1.4 0 .9-.8 1.4-1.9 1.4Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("eth") || key.includes("ethereum")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#627EEA] text-white ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph} fill="currentColor">
          <path d="M12 2.5 6.2 12.2 12 15.6l5.8-3.4L12 2.5Zm0 14.5-5.8-3.4L12 21.5l5.8-7.9L12 17Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("sol") || key.includes("solana")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#181B24] border border-[#5EEAD4]/40 text-[#5EEAD4] ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph} fill="currentColor">
          <path d="M6.2 7.5h12.2l-1.8 2H4.4l1.8-2Zm12.2 3.5H6.2l-1.8 2h12.2l1.8-2Zm-12.2 3.5h12.2l-1.8 2H4.4l1.8-2Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("us-funding-cr") || key.includes("us congress")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#1E3A5F] border border-[#60A5FA]/45 text-[#E2E8F0] ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph} fill="currentColor">
          <path d="M12 2.5a1 1 0 0 1 1 1v1.2a4.5 4.5 0 0 1 3.5 4.3V11h1.5v2H6v-2h1.5V9A4.5 4.5 0 0 1 11 4.7V3.5a1 1 0 0 1 1-1Zm-7 12h14v2H5v-2Zm-2 3.5h18v2H3v-2Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("120th") || key.includes("congress-oversight")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#2B2D42] border border-[#94A3B8]/40 text-[#F8FAFC] font-mono font-bold ${monoSize} ${box} ${className}`}
      >
        120
      </span>
    );
  }

  if (key.includes("ukraine")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-block overflow-hidden border border-white/20 ${box} ${className}`}
      >
        <svg viewBox="0 0 20 20" className="w-full h-full">
          <rect width="20" height="10" fill="#0057B7" />
          <rect y="10" width="20" height="10" fill="#FFD700" />
        </svg>
      </span>
    );
  }

  if (key.includes("sec") || key.includes("fed") || key.includes("federal reserve")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#1D2D44] border border-[#60A5FA]/35 text-[#93C5FD] ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph} fill="currentColor">
          <path d="M12 3 3 7.5v2h18v-2L12 3ZM5 11v6h2.5v-6H5Zm5.75 0v6h2.5v-6h-2.5ZM16.5 11v6H19v-6h-2.5ZM3 19v2h18v-2H3Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("spx") || key.includes("gspc") || key.includes("s&p")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#14532D] border border-[#22C55E]/40 text-[#4ADE80] ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph} fill="none" stroke="currentColor" strokeWidth="2.4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16 9.5 10.5 13 14l7-7m0 0h-4.5m4.5 0v4.5" />
        </svg>
      </span>
    );
  }

  if (key.includes("gold") || key.includes("gc=f")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#2A2416] border border-[#D4AF37]/45 text-[#EAB308] font-mono font-bold ${monoSize} ${box} ${className}`}
      >
        Au
      </span>
    );
  }

  if (key.includes("oil") || key.includes("cl=f") || key.includes("petroleum")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#27272A] border border-[#F59E0B]/40 text-[#F59E0B] ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph} fill="currentColor">
          <path d="M12 3.2C9.5 7 6.5 10.6 6.5 14a5.5 5.5 0 0 0 11 0c0-3.4-3-7-5.5-10.8Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("nba")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#EA580C] text-[#18181B] ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph} fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.7 12h16.6M12 3.5v17M6.3 6.3c2.4 2 2.4 9.4 0 11.4M17.7 6.3c-2.4 2-2.4 9.4 0 11.4" />
        </svg>
      </span>
    );
  }

  if (key.includes("tiger")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#991B1B] border border-[#F87171]/40 text-white ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph} fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" d="M8 20V4l8 3.5L8 11" />
          <circle cx="16.5" cy="17.5" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      </span>
    );
  }

  if (key.includes("heated") || key.includes("romance")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#BE185D] text-white ${box} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={glyph} fill="currentColor">
          <path d="M12.3 20.4s-6.8-4.4-8.3-8.6C2.9 8.6 5.2 5.5 8.4 5.5c1.6 0 3 .9 3.9 2.2.9-1.3 2.3-2.2 3.9-2.2 3.2 0 5.5 3.1 4.4 6.3-1.5 4.2-8.3 8.6-8.3 8.6Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("gta")) {
    return (
      <span
        aria-hidden="true"
        className={`inline-grid place-items-center bg-[#231C2E] border border-[#D47EF5]/45 text-[#F3E8FF] font-display font-bold ${monoSize} ${box} ${className}`}
      >
        VI
      </span>
    );
  }

  // Fallback for user-proposed custom companies: load crisp official domain favicon cleanly
  const domain = resolveEntityFaviconDomain(key);
  if (domain) {
    return (
      <img
        src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className={`object-cover bg-card border border-border ${box} ${className}`}
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
    );
  }

  const words = String(signal?.entityName || signal?.observableTicker || signal?.title || "S")
    .trim()
    .split(/\s+/);
  const monogram =
    words.length >= 2
      ? `${words[0][0] || ""}${words[1][0] || ""}`.toUpperCase()
      : (words[0] || "S").slice(0, 2).toUpperCase();

  const cat = signalCategory(signal || {});
  const arenaColor = getArenaColor(cat);

  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: arenaColor }}
      className={`inline-flex items-center justify-center font-display text-signal-foreground font-normal ${
        signal?.type === "person" ? "rounded-full" : "rounded-md"
      } ${monoSize} ${box} ${className}`}
    >
      {monogram}
    </span>
  );
}

export const ARENA_ORDER = ["tech", "politics", "culture", "macro", "crypto"];

export const ARENA_COLORS = {
  tech: "var(--arena-business, #2f8b80)",
  politics: "var(--arena-politics, #4c5fd5)",
  culture: "var(--arena-culture, #b4437e)",
  macro: "var(--arena-macro, #2e7d91)",
  crypto: "var(--arena-media, #c67d2d)",
};

export const ARENA_HEX_COLORS = {
  tech: "#2f8b80",
  politics: "#4c5fd5",
  culture: "#b4437e",
  macro: "#2e7d91",
  crypto: "#c67d2d",
};

export function getArenaColor(arena) {
  return ARENA_COLORS[arena] || ARENA_COLORS.tech;
}

export function getArenaHexColor(arena) {
  return ARENA_HEX_COLORS[arena] || ARENA_HEX_COLORS.tech;
}

export function ArenaTag({ arena, className = "" }) {
  const label = categoryNames[arena] || arena;
  const color = getArenaColor(arena);
  return (
    <span
      style={{ color }}
      className={`eyebrow inline-flex items-center gap-1.5 whitespace-nowrap ${className}`}
    >
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full shrink-0"
        style={{ backgroundColor: color }}
      />
      <span>{label}</span>
    </span>
  );
}

export const pluralize = (count, singular, plural = `${singular}s`) =>
  `${count} ${count === 1 ? singular : plural}`;

export function hiveScoreValue(signal) {
  return Math.round(signal?.hiveScore ?? signal?.rawCrowdProbability ?? 0);
}

export function hiveTierLabel(score) {
  if (score >= 80) return "Surging";
  if (score >= 60) return "Hot";
  if (score >= 40) return "Active";
  return "Quiet";
}

export function HiveDeltaBadge({
  delta,
  showZero = true,
  suffix = " Hive pts · 7d",
  className = "",
}) {
  if (typeof delta !== "number" || !Number.isFinite(delta)) {
    return (
      <span className={`num inline-flex items-center gap-0.5 text-xs text-muted-foreground shrink-0 ${className}`}>
        —{suffix}
      </span>
    );
  }
  if (delta === 0 && !showZero) return null;
  const rounded = Math.round(delta);
  const Icon = rounded > 0 ? ArrowUpRight : rounded < 0 ? ArrowDownRight : Minus;
  const tone =
    rounded > 0
      ? "text-up"
      : rounded < 0
        ? "text-down"
        : "text-muted-foreground";
  const signed = rounded > 0 ? `+${rounded}` : rounded < 0 ? `${rounded}` : "0";
  return (
    <span
      className={`num inline-flex items-center gap-0.5 text-xs font-medium shrink-0 whitespace-nowrap ${tone} ${className}`}
      title="7-day Hive point change"
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span>
        {signed}
        {suffix}
      </span>
    </span>
  );
}

export function HiveSparkline({ signal, stretch = false, className = "" }) {
  const history = signal?.hiveData?.history;
  if (!Array.isArray(history) || history.length < 2) {
    return (
      <svg
        viewBox="0 0 64 20"
        preserveAspectRatio={stretch ? "none" : "xMidYMid meet"}
        role="img"
        aria-label="No history yet"
        className={`w-14 h-4 shrink-0 text-muted-foreground ${className}`}
      >
        <line
          x1="2"
          y1="10"
          x2="62"
          y2="10"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1.25"
          strokeDasharray="2.5 2.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  }
  const points = history.slice(-14).map((p) => p.hive);
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(8, max - min);
  const coords = points.map((val, idx) => {
    const x = (idx / (points.length - 1)) * 60 + 2;
    const y = 17 - ((val - min) / span) * 13 - 1.5;
    return [x, y];
  });
  const linePoints = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const last = coords[coords.length - 1];
  const delta = typeof signal?.hiveDelta7d === "number" ? Math.round(signal.hiveDelta7d) : 0;
  const toneClass =
    delta > 0
      ? "text-signal-positive"
      : delta < 0
        ? "text-signal-negative"
        : "text-muted-foreground";
  return (
    <svg
      viewBox="0 0 64 20"
      preserveAspectRatio={stretch ? "none" : "xMidYMid meet"}
      aria-hidden="true"
      className={`w-14 h-4 shrink-0 ${toneClass} overflow-visible ${className}`}
    >
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        points={linePoints}
      />
      {!stretch && (
        <circle cx={last[0].toFixed(1)} cy={last[1].toFixed(1)} r="1.8" fill="currentColor" />
      )}
    </svg>
  );
}

export function formatSpotPrice(signal) {
  if (!signal || typeof signal.currentValue !== "number" || !Number.isFinite(signal.currentValue)) {
    return null;
  }
  const unit = (signal.observableUnit || "USD").toUpperCase();
  const val = signal.currentValue;
  const digits = val >= 1000 ? 0 : 2;
  const num = val.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  if (unit === "USD" || unit === "$" || unit === "USD/OZ" || unit === "USD/BBL") {
    return `$${num}`;
  }
  if (unit === "%" || unit === "PERCENT" || unit === "YIELD") {
    return `${val.toFixed(2)}%`;
  }
  if (unit === "POINTS") {
    return `${num} pts`;
  }
  return `${num} ${signal.observableUnit}`;
}

export function useScrollFade() {
  const ref = useRef(null);
  useEffect(() => {
    const scroller = ref.current;
    if (!scroller || typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return undefined;
    }
    if (typeof CSS !== "undefined" && CSS.supports?.("animation-timeline", "scroll()")) {
      return undefined;
    }
    const first = scroller.firstElementChild;
    const last = scroller.lastElementChild;
    if (!first || !last) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, intersectionRatio } of entries) {
          if (target === first) scroller.classList.toggle("more-start", intersectionRatio < 1);
          if (target === last) scroller.classList.toggle("more-end", intersectionRatio < 1);
        }
      },
      { root: scroller, threshold: 1, rootMargin: "1px" },
    );
    observer.observe(first);
    observer.observe(last);
    return () => observer.disconnect();
  }, []);
  return ref;
}

export const signalCategory = (s) =>
  s.arena && ["politics", "culture", "tech", "macro", "crypto"].includes(s.arena)
    ? s.arena
    : s.domain === "politics"
      ? "politics"
      : s.domain === "crypto" || s.observableSource === "coingecko"
        ? "crypto"
        : s.domain === "business_macro"
          ? "macro"
          : s.domain === "attention"
            ? "culture"
            : "tech";
export const MIN_ARENA_ENTITIES = 8;

export function getPublicArenas(entities = []) {
  const counts = new Map();
  for (const item of entities) {
    const cat = signalCategory(item);
    counts.set(cat, (counts.get(cat) || 0) + 1);
  }
  const allowed = new Set();
  for (const [cat, count] of counts.entries()) {
    if (count >= MIN_ARENA_ENTITIES) allowed.add(cat);
  }
  return allowed;
}

export const categoryNames = {
  all: "All",
  tech: "Tech & AI",
  politics: "Politics",
  culture: "Culture",
  macro: "Economics",
  crypto: "Crypto",
};
export const evidencePercent = (s) => Math.round(s.epistemicProbability ?? 0);
export const closingDate = (s) =>
  s.closesAt
    ? new Date(s.closesAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Not set";

export function SignalPicture({ signal, className = "" }) {
  return (
    <img
      src={getSignalImageUrl(signal)}
      alt={signal.entityName || signal.observableTicker || ""}
      loading="lazy"
      decoding="async"
      className={`object-cover bg-muted ${className}`}
      onError={(e) => {
        const step = e.currentTarget.dataset.fallback;
        if (!step) {
          e.currentTarget.dataset.fallback = "1";
          e.currentTarget.src = getSignalFallbackImage(signal);
        } else if (step === "1") {
          e.currentTarget.dataset.fallback = "2";
          e.currentTarget.src = OFFLINE_FALLBACK_SVG;
        }
      }}
    />
  );
}
export function SaveSignal({ signal, saved, onSave, showLabel = false, className = "" }) {
  const name = signal?.name || signal?.entityName || signal?.observableTicker || signal?.title || "entity";
  const actionLabel = saved ? "Remove from watchlist" : "Add to watchlist";
  if (showLabel) {
    return (
      <Button
        type="button"
        variant="outline"
        aria-pressed={saved}
        aria-label={`${actionLabel}: ${name}`}
        onClick={(e) => {
          e.stopPropagation();
          onSave(signal.id);
        }}
        className={`min-h-10 sm:min-h-9 px-3 gap-2 text-sm font-medium ${
          saved
            ? "border-signal bg-signal text-signal-foreground hover:opacity-90 hover:bg-signal hover:text-signal-foreground"
            : "bg-card hover:bg-accent"
        } ${className}`}
      >
        <Star aria-hidden="true" className={`size-4 shrink-0 ${saved ? "fill-current" : ""}`} />
        <span>{saved ? "Following" : "Follow"}</span>
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-pressed={saved}
      className={`save-signal-button size-9 shrink-0 ${
        saved
          ? "border-signal bg-signal text-signal-foreground hover:bg-signal hover:text-signal-foreground"
          : "bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
      } ${className}`}
      aria-label={`${actionLabel}: ${name}`}
      title={actionLabel}
      onClick={(e) => {
        e.stopPropagation();
        onSave(signal.id);
      }}
    >
      <Star aria-hidden="true" className={`size-4 ${saved ? "fill-current" : ""}`} />
    </Button>
  );
}
export function EvidenceMeter({ signal }) {
  const pct = evidencePercent(signal);
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <span className="text-xs text-muted-foreground">Evidence support</span>
        <strong className="font-display text-[28px] leading-none tracking-tight text-signal-positive tabular-nums">
          {pct}
          <span className="text-sm font-semibold ml-0.5">%</span>
        </strong>
      </div>
      <progress
        aria-label={`Evidence support for ${signal.title}`}
        max={100}
        value={pct}
        className="forecast-meter mt-2.5"
      />
    </div>
  );
}
