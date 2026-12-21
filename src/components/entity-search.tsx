import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useWiggleData } from "@/lib/wiggle-data";
import { EntityAvatar } from "@/components/entity-bits";
import { cn } from "@/lib/utils";

export function EntitySearch({
  compact = false,
  enableShortcut = false,
}: {
  compact?: boolean;
  enableShortcut?: boolean;
}) {
  const { entities } = useWiggleData();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();
  const term = q.trim().toLowerCase();
  const matches = term
    ? entities
        .filter((e) =>
          `${e.name} ${e.role} ${e.arena} ${(e.aliases || []).join(" ")}`
            .toLowerCase()
            .includes(term),
        )
        .slice(0, 6)
    : [];

  useEffect(() => {
    if (!enableShortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enableShortcut]);

  return (
    <form
      role="search"
      className="relative"
      onSubmit={(e) => {
        e.preventDefault();
        setOpen(false);
        void navigate({ to: "/entities", search: term ? { q: q.trim() } : {} });
      }}
    >
      <Search
        className={cn(
          "pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground",
          compact ? "left-2.5 size-3.5" : "left-3.5 size-4",
        )}
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        aria-label="Search entities"
        placeholder={compact ? "Search entities…" : "Search a person, company, or topic…"}
        className={cn(
          "w-full rounded-md border bg-card text-foreground outline-hidden transition-colors placeholder:text-muted-foreground focus:border-foreground",
          compact ? "h-8 pl-8 pr-7 text-xs sm:w-44 lg:w-56" : "h-11 pl-10 pr-24 text-sm",
        )}
      />
      {compact ? (
        !q && (
          <kbd className="num pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-xs border bg-background px-1.5 text-[10px] text-muted-foreground sm:inline-block">
            /
          </kbd>
        )
      ) : (
        <button
          type="submit"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-sm bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          Search
        </button>
      )}
      {open && matches.length > 0 && (
        <ul
          className={cn(
            "absolute top-full z-30 mt-1.5 overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-xl",
            compact ? "right-0 w-72 sm:w-80" : "inset-x-0",
          )}
        >
          {matches.map((e) => (
            <li key={e.slug}>
              <Link
                to="/entities/$slug"
                params={{ slug: e.slug }}
                className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-accent"
              >
                <EntityAvatar entity={e} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{e.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {e.arena} · {e.role}
                  </span>
                </span>
                <span className="num text-xs font-medium text-signal">{e.hive}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
