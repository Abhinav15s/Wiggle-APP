import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDownRight, ArrowUpRight, Bookmark, BookmarkCheck, Minus } from "lucide-react";
import { hiveLevel, type Arena, type Entity, type EventKind, type Status } from "@/data/wiggle";
import { getSyncEntityLogoUrl, resolveEntityLogoUrl } from "@/lib/entity-logos";
import { useWatchlist } from "@/lib/watchlist";
import { cn } from "@/lib/utils";

const ARENA_BG: Record<Arena, string> = {
  Politics: "bg-arena-politics",
  "Tech & AI": "bg-arena-business",
  Economics: "bg-arena-economics",
  Crypto: "bg-arena-media",
  Culture: "bg-arena-culture",
};
const ARENA_TEXT: Record<Arena, string> = {
  Politics: "text-arena-politics",
  "Tech & AI": "text-arena-business",
  Economics: "text-arena-economics",
  Crypto: "text-arena-media",
  Culture: "text-arena-culture",
};

export function arenaBg(arena: Arena) {
  return ARENA_BG[arena] ?? "bg-arena-business";
}

function initials(name: string) {
  const words = name
    .replace(/^The /, "")
    .split(/[\s-]+/)
    .filter((w) => /^[A-Za-z0-9]/.test(w));
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "WR";
}

export function EntityAvatar({
  entity,
  size = "md",
}: {
  entity: Entity;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = { sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-20 text-3xl" };
  const padding = { sm: "p-1", md: "p-1.5", lg: "p-2.5" };
  const syncUrl = getSyncEntityLogoUrl(entity);
  const [logoUrl, setLogoUrl] = useState<string | null>(syncUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setFailed(false);
    if (syncUrl) {
      setLogoUrl(syncUrl);
      return () => {
        alive = false;
      };
    }
    setLogoUrl(null);
    void resolveEntityLogoUrl(entity).then((resolved) => {
      if (alive && resolved) setLogoUrl(resolved);
    });
    return () => {
      alive = false;
    };
  }, [
    entity.id,
    entity.name,
    entity.slug,
    entity.type,
    entity.wikipediaArticle,
    entity.wikipediaUrl,
    syncUrl,
  ]);

  if (logoUrl && !failed) {
    const isPerson = entity.type === "Person";
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center overflow-hidden border border-border/80 bg-white",
          isPerson ? "rounded-full" : cn("rounded-md", padding[size]),
          sizes[size],
        )}
      >
        <img
          src={logoUrl}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className={cn("size-full", isPerson ? "object-cover" : "object-contain")}
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center font-display text-signal-foreground",
        arenaBg(entity.arena),
        entity.type === "Person" ? "rounded-full" : "rounded-md",
        sizes[size],
      )}
    >
      {initials(entity.name)}
    </span>
  );
}

export function ArenaTag({ arena }: { arena: Arena }) {
  return (
    <span
      className={cn(
        "eyebrow inline-flex items-center gap-1.5",
        ARENA_TEXT[arena] ?? "text-arena-business",
      )}
    >
      <span className={cn("size-1.5 rounded-full", arenaBg(arena))} />
      {arena}
    </span>
  );
}

export function Delta({
  value,
  suffix = "",
  className,
}: {
  value: number;
  suffix?: string;
  className?: string;
}) {
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  return (
    <span
      className={cn(
        "num inline-flex items-center gap-0.5 text-sm font-medium",
        value > 0 ? "text-up" : value < 0 ? "text-down" : "text-muted-foreground",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {value > 0 ? "+" : ""}
      {value}
      {suffix}
    </span>
  );
}

export function HiveScore({
  value,
  size = "md",
  className,
}: {
  value: number;
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-baseline gap-1.5 whitespace-nowrap", className)}>
      <span
        className={cn(
          "num font-medium leading-none text-signal",
          size === "lg" ? "text-4xl" : "text-2xl",
        )}
      >
        {value}
      </span>
      <span className="num text-xs text-muted-foreground">/100 · {hiveLevel(value)}</span>
    </span>
  );
}

export function Sparkline({
  data,
  up,
  className,
}: {
  data: number[];
  up: boolean;
  className?: string;
}) {
  if (!data || data.length < 2) {
    return (
      <svg
        viewBox="0 0 100 28"
        preserveAspectRatio="none"
        className={cn("h-7 w-24", className)}
        aria-hidden="true"
      >
        <line
          x1="0"
          y1="14"
          x2="100"
          y2="14"
          strokeWidth="1.25"
          strokeDasharray="3 3"
          className="stroke-border"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  }
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data
    .map(
      (v, i) =>
        `${((i / (data.length - 1)) * 100).toFixed(1)},${(28 - ((v - min) / span) * 24 - 2).toFixed(1)}`,
    )
    .join(" ");
  return (
    <svg
      viewBox="0 0 100 28"
      preserveAspectRatio="none"
      className={cn("h-7 w-24", className)}
      aria-hidden="true"
    >
      <polyline
        points={pts}
        fill="none"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        className={up ? "stroke-up" : "stroke-down"}
      />
    </svg>
  );
}

const STATUS_STYLE: Record<Status, string> = {
  Verified: "border-foreground bg-foreground text-background",
  Reported: "border-foreground/60 border-dashed text-foreground",
  Inferred: "border-muted-foreground/60 border-dotted text-muted-foreground",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        "eyebrow inline-flex shrink-0 items-center rounded-sm border px-1.5 py-0.5",
        STATUS_STYLE[status],
      )}
    >
      {status}
    </span>
  );
}

const KIND_STYLE: Record<EventKind, string> = {
  Attention: "bg-signal text-signal-foreground",
  Connection: "bg-primary text-primary-foreground",
  Appointment: "bg-arena-politics text-signal-foreground",
  Development: "bg-secondary text-secondary-foreground border",
};

export function KindBadge({ kind }: { kind: EventKind }) {
  return (
    <span className={cn("eyebrow inline-flex shrink-0 rounded-sm px-1.5 py-0.5", KIND_STYLE[kind])}>
      {kind}
    </span>
  );
}

export function WatchButton({
  slug,
  name,
  compact = false,
}: {
  slug: string;
  name: string;
  compact?: boolean;
}) {
  const { isWatched, toggle } = useWatchlist();
  const watched = isWatched(slug);
  const Icon = watched ? BookmarkCheck : Bookmark;
  return (
    <button
      type="button"
      onClick={() => toggle(slug)}
      aria-pressed={watched}
      aria-label={watched ? `Stop following ${name}` : `Follow ${name}`}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border text-sm transition-colors",
        compact ? "size-8" : "px-3 py-2",
        watched ? "border-signal bg-signal text-signal-foreground" : "bg-card hover:bg-accent",
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {!compact && (watched ? "Following" : "Follow")}
    </button>
  );
}

export function EntityLink({ entity, showRole = true }: { entity: Entity; showRole?: boolean }) {
  return (
    <Link
      to="/entities/$slug"
      params={{ slug: entity.slug }}
      className="group flex min-w-0 items-center gap-3"
    >
      <EntityAvatar entity={entity} />
      <span className="min-w-0">
        <span className="block truncate font-medium group-hover:underline group-hover:underline-offset-4">
          {entity.name}
        </span>
        {showRole && (
          <span className="block truncate text-xs text-muted-foreground">{entity.role}</span>
        )}
      </span>
    </Link>
  );
}

export function PageHeading({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro: string;
}) {
  return (
    <div className="border-b">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <p className="eyebrow text-signal">{eyebrow}</p>
        <h1 className="mt-1.5 font-display text-4xl leading-none font-medium tracking-[-0.015em] sm:text-5xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{intro}</p>
      </div>
    </div>
  );
}
