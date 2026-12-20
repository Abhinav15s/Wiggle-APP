import { Link } from "@tanstack/react-router";
import { Bookmark } from "lucide-react";
import { useWatchlist } from "@/lib/watchlist";

const NAV = [
  { to: "/", label: "Discover", exact: true },
  { to: "/entities", label: "People & Organisations", exact: false },
  { to: "/connections", label: "Connections", exact: false },
  { to: "/changes", label: "What's Changing", exact: false },
] as const;

export function Wordmark() {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 64 64" className="size-6 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="12" className="fill-primary" />
        <path
          d="M10 38c6 0 6-14 12-14s6 18 12 18 6-22 12-22 4 10 8 10"
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          className="stroke-signal"
        />
      </svg>
      <span className="font-display text-2xl leading-none">Wiggle Room</span>
    </span>
  );
}

export function SiteHeader() {
  const { slugs } = useWatchlist();
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3 sm:px-6">
        <Link to="/" aria-label="Wiggle Room home" className="shrink-0">
          <Wordmark />
        </Link>
        <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.exact }}
              className="border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "border-b-2 border-signal text-foreground font-medium" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <Link
          to="/watchlist"
          className="ml-auto inline-flex items-center gap-2 rounded-md border bg-card px-3 py-1.5 text-sm transition-colors hover:bg-accent"
          activeProps={{ className: "border-foreground" }}
        >
          <Bookmark className="size-4" aria-hidden="true" />
          Watchlist
          <span className="num rounded-sm bg-primary px-1.5 text-xs text-primary-foreground">
            {slugs.length}
          </span>
        </Link>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-t px-3 py-1.5 md:hidden" aria-label="Main">
        {NAV.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.exact }}
            className="shrink-0 border-b-2 border-transparent px-3 py-1.5 text-sm text-muted-foreground"
            activeProps={{ className: "border-b-2 border-signal text-foreground font-medium" }}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
