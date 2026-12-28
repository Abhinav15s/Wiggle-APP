import { Link } from "@tanstack/react-router";
import { Bookmark } from "lucide-react";
import { AccountMenu } from "@/components/account-menu";
import { EntitySearch } from "@/components/entity-search";
import { useAuth } from "@/lib/auth";
import { useWatchlist } from "@/lib/watchlist";

const NAV = [
  { to: "/", label: "Home", exact: true },
  { to: "/pulse", label: "Pulse", exact: false },
  { to: "/entities", label: "Directory", exact: false },
  { to: "/connections", label: "Connections", exact: false },
  { to: "/changes", label: "Developments", exact: false },
  { to: "/methodology", label: "Methodology", exact: false },
] as const;

export function Wordmark() {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="90 100 480 460" className="size-6 shrink-0" aria-hidden="true">
        <g transform="translate(330, 330) rotate(-12) translate(-330, -330)">
          <path
            d="M 130 195 C 205 125, 270 125, 330 195 C 390 265, 455 265, 530 195"
            fill="none"
            strokeWidth="58"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-signal"
          />
          <path
            d="M 130 330 C 205 260, 270 260, 330 330 C 390 400, 455 400, 530 330"
            fill="none"
            strokeWidth="58"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-signal"
          />
          <path
            d="M 130 465 C 205 395, 270 395, 330 465 C 390 535, 455 535, 530 465"
            fill="none"
            strokeWidth="58"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-signal"
          />
        </g>
      </svg>
      <span className="font-display text-[1.45rem] leading-none font-semibold tracking-[-0.02em]">
        Wiggle Room
      </span>
    </span>
  );
}

export function SiteHeader() {
  const { slugs } = useWatchlist();
  const { user, loading, openAuth } = useAuth();
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:gap-5 sm:px-6">
        <Link to="/" aria-label="Wiggle Room home" className="shrink-0">
          <Wordmark />
        </Link>
        <span className="hidden h-5 w-px bg-border lg:inline-block" aria-hidden="true" />
        <nav className="hidden h-full items-center gap-5 lg:flex" aria-label="Main">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.exact }}
              className="flex h-full items-center border-b text-sm font-medium transition-colors"
              activeProps={{ className: "border-signal font-semibold text-foreground" }}
              inactiveProps={{
                className: "border-transparent text-foreground/75 hover:text-foreground",
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2.5">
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
              <AccountMenu />
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openAuth("login")}
                  className="cursor-pointer rounded-md border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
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
            className="shrink-0 border-b-2 px-2.5 py-1.5 text-xs font-medium transition-colors"
            activeProps={{ className: "border-signal text-foreground" }}
            inactiveProps={{ className: "border-transparent text-muted-foreground" }}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
