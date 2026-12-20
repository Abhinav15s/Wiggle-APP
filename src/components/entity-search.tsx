import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useWiggleData } from "@/lib/wiggle-data";
import { EntityAvatar } from "@/components/entity-bits";

export function EntitySearch() {
  const { entities } = useWiggleData();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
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

  return (
    <form
      role="search"
      className="relative"
      onSubmit={(e) => {
        e.preventDefault();
        void navigate({ to: "/entities", search: term ? { q: q.trim() } : {} });
      }}
    >
      <Search
        className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        aria-label="Search a person or organisation"
        placeholder="Search a person, organisation, movement or topic…"
        className="h-14 w-full rounded-md border border-transparent bg-background pl-12 pr-28 text-base text-foreground shadow-lg outline-hidden placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-signal"
      />
      <button
        type="submit"
        className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-md bg-signal px-4 py-2 text-sm font-medium text-signal-foreground transition-opacity hover:opacity-90"
      >
        Search
      </button>
      {open && matches.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-xl">
          {matches.map((e) => (
            <li key={e.slug}>
              <Link
                to="/entities/$slug"
                params={{ slug: e.slug }}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-accent"
              >
                <EntityAvatar entity={e} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{e.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{e.role}</span>
                </span>
                <span className="num text-xs text-muted-foreground">Hive {e.hive}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
