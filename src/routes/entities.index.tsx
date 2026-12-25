import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { z } from "zod";
import { ARENAS, ENTITY_TYPES, type EntityType } from "@/data/wiggle";
import { useWiggleData } from "@/lib/wiggle-data";
import {
  ArenaTag,
  Delta,
  EntityAvatar,
  HiveScore,
  PageHeading,
  Sparkline,
  WatchButton,
} from "@/components/entity-bits";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/entities/")({
  validateSearch: z.object({
    q: z.string().optional(),
    arena: z.string().optional(),
    type: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Directory — Wiggle Room" },
      {
        name: "description",
        content:
          "Browse every tracked person, organisation, institution, asset, and topic by arena and Hive score.",
      },
      { property: "og:title", content: "Directory — Wiggle Room" },
      {
        property: "og:description",
        content: "Browse every tracked person and organisation by arena, type, and Hive score.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Directory,
});

const TYPES: readonly EntityType[] = ENTITY_TYPES;
const chip = (on: boolean) =>
  cn(
    "shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
    on
      ? "border-primary bg-primary text-primary-foreground"
      : "bg-card text-muted-foreground hover:text-foreground",
  );

interface Filters {
  q: string | undefined;
  arena: string | undefined;
  type: string | undefined;
}
function clean(v: Filters) {
  return {
    ...(v.q ? { q: v.q } : {}),
    ...(v.arena ? { arena: v.arena } : {}),
    ...(v.type ? { type: v.type } : {}),
  };
}

function Directory() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { entities } = useWiggleData();
  const arena = ARENAS.find((a) => a.toLowerCase() === String(search.arena || "").toLowerCase());
  const type = TYPES.find((t) => t === search.type);
  const q = search.q ?? "";
  const term = q.trim().toLowerCase();
  const cur: Filters = { q: q || undefined, arena, type };
  const list = entities.filter(
    (e) =>
      (!arena || e.arena === arena) &&
      (!type || e.type === type) &&
      (!term ||
        `${e.name} ${e.role} ${e.description} ${(e.aliases || []).join(" ")}`
          .toLowerCase()
          .includes(term)),
  );

  return (
    <>
      <PageHeading
        eyebrow="Directory"
        title="Tracked Entities"
        intro="Every person, organisation, institution, asset, and topic in the live tracked universe, with its current Hive Score and 7-day coverage drivers."
      />
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative lg:w-64">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                void navigate({
                  to: "/entities",
                  search: clean({ ...cur, q: e.target.value || undefined }),
                  replace: true,
                });
              }}
              aria-label="Filter by name or role"
              placeholder="Filter by name or role"
              className="h-9 w-full rounded-md border bg-card pl-8 pr-3 text-xs outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto" aria-label="Arena">
            <Link
              to="/entities"
              search={clean({ ...cur, arena: undefined })}
              className={chip(!arena)}
            >
              All arenas
            </Link>
            {ARENAS.map((a) => (
              <Link
                key={a}
                to="/entities"
                search={clean({ ...cur, arena: a })}
                className={chip(arena === a)}
              >
                {a}
              </Link>
            ))}
          </div>
          <div className="flex gap-1.5 overflow-x-auto lg:ml-auto" aria-label="Type">
            <Link
              to="/entities"
              search={clean({ ...cur, type: undefined })}
              className={chip(!type)}
            >
              Everyone
            </Link>
            <Link
              to="/entities"
              search={clean({ ...cur, type: "Person" })}
              className={chip(type === "Person")}
            >
              People
            </Link>
            <Link
              to="/entities"
              search={clean({ ...cur, type: "Organisation" })}
              className={chip(type === "Organisation")}
            >
              Organisations
            </Link>
          </div>
        </div>

        <p className="num mt-4 text-xs text-muted-foreground">
          {list.length} of {entities.length} entities · ranked by Hive score
        </p>

        {list.length === 0 ? (
          <p className="mt-3 rounded-md border border-dashed p-10 text-center text-muted-foreground">
            Nothing matches those filters. Try a different name or clear a filter.
          </p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((e) => (
              <li
                key={e.slug}
                className="relative flex flex-col rounded-md border bg-card p-3.5 transition-colors hover:border-foreground"
              >
                <div className="flex items-start gap-2.5">
                  <EntityAvatar entity={e} size="md" />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-display text-xl leading-tight font-medium">
                      <Link
                        to="/entities/$slug"
                        params={{ slug: e.slug }}
                        className="after:absolute after:inset-0"
                      >
                        {e.name}
                      </Link>
                    </h2>
                    <p className="truncate text-xs text-muted-foreground">{e.role}</p>
                  </div>
                  <div className="relative z-10 shrink-0">
                    <WatchButton slug={e.slug} name={e.name} compact />
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <ArenaTag arena={e.arena} />
                  <span className="eyebrow text-muted-foreground">{e.type}</span>
                </div>
                <div className="mt-3 flex items-end justify-between gap-3 border-t pt-2.5">
                  <div>
                    <p className="eyebrow text-[10px] text-muted-foreground">Hive</p>
                    <HiveScore value={e.hive} className="mt-0.5 text-2xl" />
                  </div>
                  <div className="text-right">
                    <Sparkline data={e.history} up={e.delta7d >= 0} className="ml-auto h-6 w-16" />
                    <Delta value={e.delta7d} className="text-xs" />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
