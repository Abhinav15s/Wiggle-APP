import React from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Plus, Search, X } from "lucide-react";
import { initials } from "./ProfileDialog";
import { Button } from "@/components/ui/button";
import WREmblem from "./WREmblem";

function dispatchSignalsAction(detail) {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  if (path !== "/" && path !== "/signals") {
    const param = detail.type === "view" ? `view=${detail.view}` : `action=${detail.type}`;
    window.location.assign(`/?${param}`);
    return;
  }
  window.dispatchEvent(new CustomEvent("wr-signals-action", { detail }));
}

function HeaderSearchInput({ value, onChange, inputRef, showShortcut = false, className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        aria-label="Search topics"
        placeholder="Search topics, entities, or categories…"
        value={value}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            if (value) onChange?.("");
            else e.currentTarget.blur();
          }
        }}
        onChange={(e) => {
          onChange?.(e.target.value);
          if (typeof window !== "undefined") {
            const path = window.location.pathname;
            if (path === "/" || path === "/signals") {
              window.dispatchEvent(
                new CustomEvent("wr-signals-action", { detail: { type: "search" } }),
              );
            }
          }
        }}
        className="h-9 w-full bg-card/85 border border-border rounded-md pl-9 pr-9 text-sm sm:text-xs text-foreground placeholder:text-muted-foreground/80 focus:outline-none focus:bg-card focus:border-primary transition-colors [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange?.("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <X className="size-3.5" />
        </button>
      ) : (
        showShortcut && (
          <kbd
            aria-hidden="true"
            className="hidden lg:inline-flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 h-5 min-w-5 px-1.5 rounded border border-border/80 bg-background/70 font-mono text-[10px] text-muted-foreground pointer-events-none select-none"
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
  onAuthClick,
  onSignupClick,
  onProfileClick,
}) {
  const desktopSearchRef = React.useRef(null);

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
      if (desktopSearchRef.current && desktopSearchRef.current.offsetParent !== null) {
        e.preventDefault();
        desktopSearchRef.current.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="signals-experience site-header border-b border-border bg-background/95 backdrop-blur-sm sticky top-0 z-40">
      <div className="site-header-inner max-w-[1500px] mx-auto flex items-center justify-between gap-2 sm:gap-5 px-4 sm:px-7 lg:px-12 py-2.5 sm:py-3">
        <Link
          to="/"
          aria-label="Wiggle Room home"
          onClick={() => {
            onSearchChange?.("");
            dispatchSignalsAction({ type: "view", view: "attention" });
          }}
          className="site-header-brand flex items-center gap-2 min-w-0 min-h-10 shrink-0 group"
        >
          <WREmblem className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 transition-transform duration-200 group-hover:scale-[1.03]" />
          <span className="font-display text-base sm:text-xl font-semibold tracking-tight text-foreground truncate">
            Wiggle Room
          </span>
        </Link>

        <HeaderSearchInput
          inputRef={desktopSearchRef}
          showShortcut
          value={searchQuery}
          onChange={onSearchChange}
          className="hidden md:block flex-1 max-w-sm lg:max-w-md"
        />

        <div className="flex gap-1.5 sm:gap-2 items-center shrink-0">
          <Link
            to="/methodology"
            className="hidden sm:inline-flex items-center h-9 px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Methodology
          </Link>
          <Button
            variant="ghost"
            className="site-header-action h-9 w-9 sm:w-auto text-xs text-muted-foreground hover:text-foreground p-0 sm:px-2.5"
            onClick={() => dispatchSignalsAction({ type: "propose" })}
            aria-label="Suggest an entity"
            title="Suggest an entity"
          >
            <Plus className="size-3.5" />
            <span className="hidden sm:inline">Suggest an entity</span>
          </Button>
          {user ? (
            <Button
              variant="ghost"
              className="site-header-profile h-9 gap-2 px-2 min-w-9"
              onClick={onProfileClick}
              aria-label="Open your profile"
            >
              <span className="hidden sm:block text-xs text-muted-foreground max-w-40 truncate">
                {user.name}
              </span>
              {user.avatar ? (
                <img src={user.avatar} alt="" className="size-7 rounded-full object-cover" />
              ) : (
                <span className="size-7 rounded-full bg-primary text-primary-foreground text-[11px] font-semibold grid place-items-center">
                  {initials(user.name)}
                </span>
              )}
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                className="site-header-login h-9 text-xs px-2 sm:px-4"
                onClick={onAuthClick}
              >
                Log in
              </Button>
              <Button className="h-9 text-xs px-2.5 sm:px-4" onClick={onSignupClick}>
                Create account
                <ArrowRight className="hidden min-[400px]:inline size-3.5" />
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Mobile top search strip without crowding brand/auth */}
      <div className="md:hidden px-4 pb-3">
        <HeaderSearchInput value={searchQuery} onChange={onSearchChange} />
      </div>
    </header>
  );
}
