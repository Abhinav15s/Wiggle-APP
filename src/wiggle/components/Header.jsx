import React from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Plus, Search, X } from "lucide-react";
import { initials } from "./ProfileDialog";
import { Button } from "@/components/ui/button";
import WREmblem from "./WREmblem";

function HeaderSearchInput({
  value,
  onChange,
  onActivateSearch,
  inputRef,
  showShortcut = false,
  className = "",
}) {
  return (
    <div className={`relative ${className}`}>
      <Search
        aria-hidden="true"
        className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none"
      />
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        aria-label="Search entities"
        placeholder="Search entities or arenas…"
        value={value}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            if (value) onChange?.("");
            else e.currentTarget.blur();
          } else if (e.key === "Enter" && value?.trim()) {
            onActivateSearch?.();
          }
        }}
        onChange={(e) => {
          const next = e.target.value;
          onChange?.(next);
          if (next.trim()) {
            onActivateSearch?.();
          }
        }}
        className="h-11 lg:h-9 w-full bg-card border border-border rounded-[4px] pl-9 pr-10 text-base lg:text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange?.("")}
          className="absolute right-0.5 top-1/2 -translate-y-1/2 size-11 lg:size-8 grid place-items-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      ) : (
        showShortcut && (
          <kbd
            aria-hidden="true"
            className="hidden lg:inline-flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 h-5 min-w-5 px-1.5 rounded-[3px] border border-border bg-background font-mono text-[10px] text-muted-foreground pointer-events-none select-none"
          >
            /
          </kbd>
        )
      )}
    </div>
  );
}

export default function Header({
  user,
  searchQuery = "",
  onSearchChange,
  activeSection = "leaderboard",
  watchlistCount = 0,
  onAuthClick,
  onSignupClick,
  onProfileClick,
}) {
  const desktopSearchRef = React.useRef(null);
  const mobileSearchRef = React.useRef(null);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const isMethodologyRoute = pathname === "/methodology";
  const isEntityRoute = pathname.startsWith("/entity/");
  const isIndexRoute = pathname === "/" || pathname === "/signals";

  const dispatchOrNavigate = React.useCallback(
    (detail) => {
      if (typeof window === "undefined") return;
      if (isMethodologyRoute) {
        const search =
          detail.type === "view" && detail.view === "watchlist"
            ? { view: "watchlist" }
            : detail.type === "view" && detail.view === "movers"
              ? { view: "movers" }
              : detail.type === "propose"
                ? { action: "propose" }
                : {};
        navigate({ to: "/", search });
        return;
      }
      window.dispatchEvent(new CustomEvent("wr-signals-action", { detail }));
    },
    [isMethodologyRoute, navigate],
  );

  const handleActivateSearch = React.useCallback(() => {
    if (typeof window === "undefined") return;
    if (isMethodologyRoute) {
      navigate({ to: "/" });
      return;
    }
    window.dispatchEvent(
      new CustomEvent("wr-signals-action", { detail: { type: "search" } }),
    );
  }, [isMethodologyRoute, navigate]);

  React.useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        document.activeElement?.isContentEditable
      ) {
        return;
      }
      const target =
        desktopSearchRef.current && desktopSearchRef.current.offsetParent !== null
          ? desktopSearchRef.current
          : mobileSearchRef.current;
      if (target) {
        e.preventDefault();
        target.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const currentNav = isMethodologyRoute
    ? "methodology"
    : isEntityRoute
      ? null
      : isIndexRoute
        ? activeSection
        : null;

  const navLinkClass = (isActive) =>
    `relative inline-flex items-center gap-1.5 min-h-11 lg:min-h-[52px] px-2.5 lg:px-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
      isActive
        ? "border-primary text-foreground font-semibold"
        : "border-transparent text-muted-foreground hover:text-foreground"
    }`;

  const renderPrimaryNav = () => (
    <>
      <button
        type="button"
        aria-current={currentNav === "leaderboard" ? "page" : undefined}
        onClick={() => dispatchOrNavigate({ type: "view", view: "attention" })}
        className={navLinkClass(currentNav === "leaderboard")}
      >
        <span>Leaderboard</span>
      </button>
      <button
        type="button"
        aria-current={currentNav === "movers" ? "page" : undefined}
        onClick={() => dispatchOrNavigate({ type: "view", view: "movers" })}
        className={navLinkClass(currentNav === "movers")}
      >
        <span>Movers</span>
      </button>
      <button
        type="button"
        aria-current={currentNav === "watchlist" ? "page" : undefined}
        onClick={() => dispatchOrNavigate({ type: "view", view: "watchlist" })}
        className={navLinkClass(currentNav === "watchlist")}
      >
        <span>Watchlist</span>
        {watchlistCount > 0 && (
          <span className="rounded-[3px] bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground leading-none tabular-nums">
            {watchlistCount}
          </span>
        )}
      </button>
      <Link
        to="/methodology"
        aria-current={currentNav === "methodology" ? "page" : undefined}
        className={navLinkClass(currentNav === "methodology")}
      >
        <span>Methodology</span>
      </Link>
    </>
  );

  return (
    <header className="signals-experience site-header border-b border-border bg-background sticky top-0 z-40">
      <div className="site-header-inner max-w-[1500px] mx-auto flex items-center justify-between gap-2 lg:gap-5 px-3 sm:px-7 lg:px-12 min-h-[52px]">
        <div className="flex items-center gap-3 lg:gap-6 min-w-0">
          <Link
            to="/"
            aria-label="Wiggle Room home"
            onClick={() => {
              onSearchChange?.("");
              dispatchOrNavigate({ type: "view", view: "attention" });
            }}
            className="site-header-brand flex items-center gap-2 min-w-0 min-h-11 shrink-0"
          >
            <WREmblem className="size-6 sm:size-7 shrink-0" />
            <span className="font-display text-sm sm:text-lg font-semibold tracking-tight text-foreground truncate">
              Wiggle Room
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-0.5">
            {renderPrimaryNav()}
          </nav>
        </div>

        <HeaderSearchInput
          inputRef={desktopSearchRef}
          showShortcut
          value={searchQuery}
          onChange={onSearchChange}
          onActivateSearch={handleActivateSearch}
          className="hidden lg:block flex-1 max-w-md"
        />

        <div className="flex gap-1 sm:gap-2 items-center shrink-0">
          <button
            type="button"
            onClick={() => dispatchOrNavigate({ type: "propose" })}
            className="hidden lg:inline-flex items-center gap-1 min-h-9 px-2 text-xs text-muted-foreground hover:text-foreground whitespace-nowrap transition-colors cursor-pointer"
          >
            <Plus aria-hidden="true" className="size-3.5" />
            <span>Suggest an entity</span>
          </button>

          {user ? (
            <Button
              variant="ghost"
              className="site-header-profile min-h-11 lg:min-h-9 gap-2 px-2 min-w-11"
              onClick={onProfileClick}
              aria-label="Open your profile"
            >
              <span className="hidden sm:block text-xs text-muted-foreground max-w-36 truncate">
                {user.name}
              </span>
              {user.avatar ? (
                <img src={user.avatar} alt="" className="size-7 rounded-[4px] object-cover" />
              ) : (
                <span className="size-7 rounded-[4px] bg-primary text-primary-foreground text-[11px] font-semibold grid place-items-center">
                  {initials(user.name)}
                </span>
              )}
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                className="site-header-login min-h-11 lg:min-h-9 text-xs px-2 sm:px-3 text-muted-foreground hover:text-foreground"
                onClick={onAuthClick}
              >
                Log in
              </Button>
              <Button
                className="min-h-11 lg:min-h-9 text-xs px-2.5 sm:px-3.5 font-semibold"
                onClick={onSignupClick}
              >
                Create account
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Mobile & tablet search + horizontal primary nav */}
      <div className="lg:hidden px-3 sm:px-7 pb-2 pt-0.5">
        <HeaderSearchInput
          inputRef={mobileSearchRef}
          value={searchQuery}
          onChange={onSearchChange}
          onActivateSearch={handleActivateSearch}
        />
      </div>
      <nav
        aria-label="Primary mobile"
        className="lg:hidden flex items-center justify-between border-t border-border/70 px-3 sm:px-7 overflow-x-auto no-scrollbar"
      >
        <div className="flex items-center gap-0.5 shrink-0">{renderPrimaryNav()}</div>
        <button
          type="button"
          onClick={() => dispatchOrNavigate({ type: "propose" })}
          className="inline-flex items-center gap-1 min-h-11 pl-3 text-[11px] text-muted-foreground hover:text-foreground whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus aria-hidden="true" className="size-3" />
          <span>Suggest entity</span>
        </button>
      </nav>
    </header>
  );
}
