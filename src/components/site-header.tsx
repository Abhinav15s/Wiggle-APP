import { Link } from "@tanstack/react-router";
import { Bookmark, LogOut, User } from "lucide-react";
import { EntitySearch } from "@/components/entity-search";
import { useAuth } from "@/lib/auth";
import { useWatchlist } from "@/lib/watchlist";

const NAV = [
  { to: "/", label: "Index", exact: true },
  { to: "/entities", label: "Directory", exact: false },
  { to: "/connections", label: "Connections", exact: false },
  { to: "/changes", label: "Developments", exact: false },
  { to: "/methodology", label: "Methodology", exact: false },
] as const;

export function Wordmark() {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 64 64" className="size-5 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="10" className="fill-primary" />
        <path
          d="M10 38c6 0 6-14 12-14s6 18 12 18 6-22 12-22 4 10 8 10"
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          className="stroke-signal"
        />
      </svg>
      <span className="font-display text-2xl leading-none tracking-tight">Wiggle Room</span>
    </span>
  );
}

export function SiteHeader() {
  const { slugs } = useWatchlist();
  const { user, loading, openAuth, signOut } = useAuth();
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2.5 sm:gap-6 sm:px-6">
        <Link to="/" aria-label="Wiggle Room home" className="shrink-0">
          <Wordmark />
        </Link>
        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.exact }}
              className="border-b-2 border-transparent px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "border-b-2 border-signal text-foreground font-medium" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-3">
          <div className="hidden sm:block">
            <EntitySearch compact enableShortcut />
          </div>
          <Link
            to="/watchlist"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            activeProps={{ className: "text-foreground font-medium" }}
          >
            <Bookmark className="size-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Watchlist</span>
            {slugs.length > 0 && (
              <span className="num rounded-xs bg-signal/15 px-1.5 py-0.5 text-[11px] font-medium text-signal">
                {slugs.length}
              </span>
            )}
          </Link>

          <span className="hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />

          {!loading &&
            (user ? (
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1.5 text-sm text-foreground sm:inline-flex">
                  <User className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span className="max-w-24 truncate">{user.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  aria-label="Sign out"
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  <LogOut className="size-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openAuth("login")}
                  className="cursor-pointer text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => openAuth("signup")}
                  className="cursor-pointer rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Sign up
                </button>
              </div>
            ))}
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto border-t px-3 py-1 lg:hidden" aria-label="Main">
        {NAV.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.exact }}
            className="shrink-0 border-b-2 border-transparent px-2.5 py-1.5 text-xs text-muted-foreground"
            activeProps={{ className: "border-b-2 border-signal text-foreground font-medium" }}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
