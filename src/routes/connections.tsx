import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { useWiggleData } from "@/lib/wiggle-data";
import { EntityAvatar, PageHeading, StatusBadge } from "@/components/entity-bits";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/connections")({
  validateSearch: z.object({ focus: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Connections — Wiggle Room" },
      {
        name: "description",
        content: "Explore how tracked entities relate within arenas and shared themes.",
      },
      { property: "og:title", content: "Connections — Wiggle Room" },
      {
        property: "og:description",
        content: "Explore how tracked entities relate within arenas and shared themes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Explorer,
});

function Explorer() {
  const search = Route.useSearch();
  const { entities, getEntity } = useWiggleData();
  const focus = getEntity(search.focus ?? "") ?? entities[0];
  if (!focus) return null;

  const focusTags = new Set((focus.tags || []).map((t) => t.toLowerCase()));
  const peers = entities
    .filter((e) => e.slug !== focus.slug)
    .map((e) => {
      const shared = (e.tags || []).filter((t) => focusTags.has(t.toLowerCase()));
      const sameArena = e.arena === focus.arena;
      return { entity: e, shared, sameArena, score: shared.length * 2 + (sameArena ? 1 : 0) };
    })
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score || b.entity.hive - a.entity.hive)
    .slice(0, 8);

  const nodes = peers.map((p, i, arr) => {
    const angle = (i / Math.max(1, arr.length)) * Math.PI * 2 - Math.PI / 2;
    return { ...p, x: 50 + Math.cos(angle) * 37, y: 50 + Math.sin(angle) * 37 };
  });

  return (
    <>
      <PageHeading
        eyebrow="Peer network"
        title="Connections"
        intro="Pick any tracked entity to see its closest peers in the same arena and shared subject tags."
      />
      <div className="mx-auto grid max-w-7xl gap-8 px-4 pt-8 sm:px-6 lg:grid-cols-[14rem_minmax(0,1fr)_22rem]">
        <aside>
          <h2 className="eyebrow mb-3 text-muted-foreground">Centre the map on</h2>
          <ul className="flex gap-1 overflow-x-auto lg:max-h-[640px] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:pr-2">
            {entities.map((e) => (
              <li key={e.slug} className="shrink-0">
                <Link
                  to="/connections"
                  search={{ focus: e.slug }}
                  resetScroll={false}
                  aria-current={e.slug === focus.slug ? "true" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
                    e.slug === focus.slug
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-accent",
                  )}
                >
                  <EntityAvatar entity={e} size="sm" />
                  <span className="truncate">{e.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        <section aria-label={`Peer network of ${focus.name}`}>
          <div className="relative aspect-square w-full overflow-hidden rounded-md border bg-card">
            <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r="37"
                fill="none"
                className="stroke-border"
                strokeWidth="0.2"
                strokeDasharray="0.6 1.2"
              />
              {nodes.map((n) => (
                <line
                  key={n.entity.slug}
                  x1="50"
                  y1="50"
                  x2={n.x}
                  y2={n.y}
                  strokeWidth={n.shared.length > 0 ? 2 : 1.5}
                  strokeDasharray={n.shared.length > 0 ? undefined : "6 4"}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  className="stroke-foreground"
                />
              ))}
            </svg>
            <div className="absolute left-1/2 top-1/2 flex w-32 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 text-center">
              <span className="rounded-full bg-card p-1.5 ring-3 ring-signal">
                <EntityAvatar entity={focus} size="lg" />
              </span>
              <Link
                to="/entities/$slug"
                params={{ slug: focus.slug }}
                className="rounded-sm bg-card px-1 font-display text-xl leading-tight hover:underline"
              >
                {focus.name}
              </Link>
            </div>
            {nodes.map((n) => (
              <Link
                key={n.entity.slug}
                to="/connections"
                search={{ focus: n.entity.slug }}
                resetScroll={false}
                title={`Centre the map on ${n.entity.name}`}
                style={{ left: `${n.x}%`, top: `${n.y}%` }}
                className="group absolute flex w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 text-center"
              >
                <span className="rounded-full bg-card p-1 transition-transform group-hover:scale-110">
                  <EntityAvatar entity={n.entity} />
                </span>
                <span className="rounded-sm bg-card/90 px-1 text-xs font-medium leading-tight group-hover:underline">
                  {n.entity.name}
                </span>
              </Link>
            ))}
          </div>
        </section>

        <aside>
          <h2 className="eyebrow mb-3 text-muted-foreground">
            {peers.length} peer{peers.length === 1 ? "" : "s"} · {focus.arena}
          </h2>
          <ul className="space-y-3">
            {peers.map((p) => (
              <li key={p.entity.slug} className="rounded-md border bg-card p-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    to="/entities/$slug"
                    params={{ slug: p.entity.slug }}
                    className="flex min-w-0 items-center gap-2 font-medium hover:underline"
                  >
                    <EntityAvatar entity={p.entity} size="sm" />
                    <span className="truncate">{p.entity.name}</span>
                  </Link>
                  <StatusBadge status={p.shared.length > 0 ? "Verified" : "Reported"} />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {p.shared.length > 0
                    ? `Shared themes: ${p.shared.join(", ")}`
                    : `Same arena: ${p.entity.arena}`}
                </p>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
