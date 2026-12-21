import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type React from "react";
import { z } from "zod";
import { ARENAS, UNIVERSE_LABEL, type Arena, type Entity } from "@/data/wiggle";
import { useWiggleData } from "@/lib/wiggle-data";
import {
  ArenaTag,
  Delta,
  EntityAvatar,
  EntityLink,
  HiveScore,
  Sparkline,
  WatchButton,
} from "@/components/entity-bits";
import { radarImage } from "@/components/radar-images";
import { useWatchlist } from "@/lib/watchlist";
import { ChangeFeed } from "@/components/change-feed";
import { EntitySearch } from "@/components/entity-search";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  validateSearch: z.object({ arena: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Wiggle Room — understand who's shaping the world" },
      {
        name: "description",
        content:
          "Discover the people and organisations gaining attention, their live Hive scores, and what is driving the change.",
      },
      { property: "og:title", content: "Wiggle Room — understand who's shaping the world" },
      {
        property: "og:description",
        content:
          "Discover the people and organisations gaining attention, their live Hive scores, and what is driving the change.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Discover,
});

function RadarCard({ entity, position }: { entity: Entity; position: number }) {
  return (
    <li className="group relative flex flex-col overflow-hidden rounded-md border bg-card transition-colors hover:border-foreground">
      <div className="relative aspect-video bg-muted">
        <img
          src={radarImage(entity.arena, position)}
          alt=""
          width={960}
          height={540}
          loading="lazy"
          className="size-full object-cover"
        />
        <span className="absolute bottom-3 left-3 rounded-sm border bg-card/95 px-2 py-1">
          <ArenaTag arena={entity.arena} />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2">
            <EntityAvatar entity={entity} size="sm" />
            <span className="num text-xs text-muted-foreground">Rank #{entity.rank}</span>
          </span>
          <span className="relative z-10">
            <WatchButton slug={entity.slug} name={entity.name} compact />
          </span>
        </div>
        <h3 className="mt-3 font-display text-3xl leading-none">
          <Link
            to="/entities/$slug"
            params={{ slug: entity.slug }}
            className="after:absolute after:inset-0"
          >
            {entity.name}
          </Link>
        </h3>
        <p className="mt-1 truncate text-sm text-muted-foreground">{entity.role}</p>
        <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{entity.why}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <p className="eyebrow text-muted-foreground">Hive attention</p>
            <HiveScore value={entity.hive} size="lg" className="mt-1" />
          </div>
          <div className="text-right">
            <Sparkline
              data={entity.history.slice(-14)}
              up={entity.delta7d >= 0}
              className="ml-auto w-20"
            />
            <Delta value={entity.delta7d} />
          </div>
        </div>
        <p className="mt-4 flex items-center justify-between border-t pt-3 text-sm text-muted-foreground">
          <span>View attention curve</span>
          <ArrowUpRight
            className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </p>
      </div>
    </li>
  );
}

function SidePanel({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-md border bg-card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-2xl leading-none">{title}</h2>
        <span className="eyebrow text-muted-foreground">{note}</span>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function SideRow({ entity, lead, score }: { entity: Entity; lead?: number; score: boolean }) {
  return (
    <li>
      <Link
        to="/entities/$slug"
        params={{ slug: entity.slug }}
        className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2"
      >
        <span className="flex items-center gap-2">
          {lead !== undefined && (
            <span className="num w-4 text-xs text-muted-foreground">{lead}</span>
          )}
          <EntityAvatar entity={entity} size="sm" />
        </span>
        <span className="truncate text-sm font-medium group-hover:underline group-hover:underline-offset-4">
          {entity.name}
        </span>
        <span className="flex items-center gap-3">
          <Delta value={entity.delta7d} />
          {score && (
            <span className="num w-7 text-right font-medium text-signal">{entity.hive}</span>
          )}
        </span>
      </Link>
    </li>
  );
}

function WatchlistPanel() {
  const { slugs } = useWatchlist();
  const { getEntity } = useWiggleData();
  const followed = slugs.map((s) => getEntity(s)).filter((e): e is Entity => e !== undefined);
  return (
    <SidePanel title="Your watchlist" note={String(followed.length)}>
      {followed.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Bookmark anyone to track their Hive attention here.
        </p>
      ) : (
        <ul className="divide-y">
          {followed.slice(0, 5).map((e) => (
            <SideRow key={e.slug} entity={e} score />
          ))}
        </ul>
      )}
      <Link
        to="/watchlist"
        className="mt-3 inline-flex items-center gap-1 text-sm underline underline-offset-4"
      >
        View watchlist <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </SidePanel>
  );
}

function Discover() {
  const { arena } = Route.useSearch();
  const { entities, events, loading, isLive, snapshotLabel, getEntity } = useWiggleData();
  const active = ARENAS.find((a) => a.toLowerCase() === String(arena || "").toLowerCase());
  const list = active ? entities.filter((e) => e.arena === active) : entities;
  const radar = list.slice(0, 3);
  const leaders = list.slice(0, 5);
  const risers = [...list]
    .sort((a, b) => b.delta7d - a.delta7d)
    .filter((e) => e.delta7d > 0)
    .slice(0, 4);
  const fallers = [...list]
    .sort((a, b) => a.delta7d - b.delta7d)
    .filter((e) => e.delta7d < 0)
    .slice(0, 4);
  const board = list.slice(0, 10);
  const tabs: { label: string; value: Arena | undefined }[] = [
    { label: "All arenas", value: undefined },
    ...ARENAS.map((a) => ({ label: a, value: a })),
  ];

  const topLead = list[0];
  const topRiser = risers[0];
  const topFaller = fallers[0];
  const editionDate = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <>
      <section className="border-b bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 py-2.5 text-xs text-muted-foreground">
            <span>{editionDate}</span>
            <span className="num inline-flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1.5 text-foreground">
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    isLive ? "bg-up" : loading ? "bg-signal" : "bg-muted-foreground",
                  )}
                />
                {isLive ? "Live desk" : "Tracked desk"}
              </span>
              <span aria-hidden="true">·</span>
              <span>{entities.length} entities</span>
              <span aria-hidden="true">·</span>
              <span>{events.length} sources (7d)</span>
              <span aria-hidden="true">·</span>
              <span>{snapshotLabel}</span>
            </span>
          </div>

          <div className="grid gap-8 py-8 sm:py-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-end">
            <div>
              <p className="eyebrow text-signal">
                {active ? `${active} Desk` : "Public Attention Index"}
              </p>
              <h1 className="mt-2 max-w-2xl font-display text-4xl leading-[1.02] tracking-tight sm:text-6xl">
                What the internet is paying attention to.
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                People, companies, and institutions scored 0–100 across newsrooms, YouTube,
                Wikipedia readership, search, and technical discussion.
              </p>
              <div className="mt-5 sm:hidden">
                <EntitySearch />
              </div>
            </div>

            <div className="lg:border-l lg:pl-8">
              <p className="eyebrow mb-2 text-muted-foreground">Today&apos;s desk</p>
              <dl className="divide-y border-y text-sm">
                {topLead && (
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-xs text-muted-foreground">Most attention</dt>
                    <dd className="flex min-w-0 items-center gap-2.5">
                      <Link
                        to="/entities/$slug"
                        params={{ slug: topLead.slug }}
                        className="flex min-w-0 items-center gap-2 font-medium hover:underline hover:underline-offset-4"
                      >
                        <EntityAvatar entity={topLead} size="sm" />
                        <span className="truncate">{topLead.name}</span>
                      </Link>
                      <span className="num text-xs font-semibold text-signal">
                        Hive {topLead.hive}
                      </span>
                    </dd>
                  </div>
                )}
                {topRiser && (
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-xs text-muted-foreground">Fastest rise · 7d</dt>
                    <dd className="flex min-w-0 items-center gap-2.5">
                      <Link
                        to="/entities/$slug"
                        params={{ slug: topRiser.slug }}
                        className="flex min-w-0 items-center gap-2 font-medium hover:underline hover:underline-offset-4"
                      >
                        <EntityAvatar entity={topRiser} size="sm" />
                        <span className="truncate">{topRiser.name}</span>
                      </Link>
                      <Delta value={topRiser.delta7d} />
                    </dd>
                  </div>
                )}
                {(topFaller ?? list[1]) &&
                  (() => {
                    const row = topFaller ?? list[1]!;
                    return (
                      <div className="flex items-center justify-between gap-3 py-2.5">
                        <dt className="text-xs text-muted-foreground">
                          {topFaller ? "Cooling off · 7d" : "Runner-up"}
                        </dt>
                        <dd className="flex min-w-0 items-center gap-2.5">
                          <Link
                            to="/entities/$slug"
                            params={{ slug: row.slug }}
                            className="flex min-w-0 items-center gap-2 font-medium hover:underline hover:underline-offset-4"
                          >
                            <EntityAvatar entity={row} size="sm" />
                            <span className="truncate">{row.name}</span>
                          </Link>
                          {topFaller ? (
                            <Delta value={row.delta7d} />
                          ) : (
                            <span className="num text-xs font-semibold text-signal">
                              Hive {row.hive}
                            </span>
                          )}
                        </dd>
                      </div>
                    );
                  })()}
              </dl>
            </div>
          </div>

          <div
            className="-mb-px flex gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label="Arena"
          >
            {tabs.map((t) => (
              <Link
                key={t.label}
                to="/"
                search={t.value ? { arena: t.value } : {}}
                role="tab"
                aria-selected={active === t.value}
                resetScroll={false}
                className={cn(
                  "shrink-0 border-b-2 px-3 py-2.5 text-sm transition-colors",
                  active === t.value
                    ? "border-signal font-medium text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-16">
          <section aria-labelledby="radar">
            <div className="flex items-end justify-between gap-4">
              <h2 id="radar" className="font-display text-4xl">
                On the radar
              </h2>
              <Link
                to="/changes"
                className="inline-flex shrink-0 items-center gap-1 text-sm underline underline-offset-4"
              >
                All changes <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium text-signal">
                <span className="size-1.5 rounded-full bg-signal" />
                Hive attention
              </span>
              Live traction across news, YouTube, Wikipedia, search, and discussion (0–100).
              <Link to="/methodology" className="underline underline-offset-4">
                How it works
              </Link>
            </p>
            {radar.length > 0 ? (
              <ul className="mt-6 grid gap-4 md:grid-cols-3">
                {radar.map((e, i) => (
                  <RadarCard key={e.slug} entity={e} position={i} />
                ))}
              </ul>
            ) : (
              <div className="mt-6 rounded-md border border-dashed bg-card p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  {loading
                    ? "Loading live entities…"
                    : `No entities currently tracked in ${active || "this arena"}.`}
                </p>
                {active && (
                  <Link
                    to="/"
                    search={{}}
                    className="mt-3 inline-block text-sm underline underline-offset-4"
                  >
                    Show all arenas
                  </Link>
                )}
              </div>
            )}
          </section>

          <section aria-labelledby="board">
            <p className="eyebrow text-muted-foreground">Ranked by Hive score · {UNIVERSE_LABEL}</p>
            <h2 id="board" className="font-display text-4xl">
              Hive leaderboard
            </h2>
            <div className="mt-6 overflow-x-auto rounded-md border bg-card">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="eyebrow border-b text-left text-muted-foreground">
                    <th className="w-10 px-4 py-3 font-normal">#</th>
                    <th className="px-4 py-3 font-normal">Entity</th>
                    <th className="px-4 py-3 font-normal">Arena</th>
                    <th className="px-4 py-3 font-normal">Hive attention</th>
                    <th className="px-4 py-3 text-right font-normal">7d</th>
                    <th className="px-4 py-3 text-right font-normal">30d</th>
                    <th className="w-12 px-4 py-3">
                      <span className="sr-only">Follow</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {board.map((e) => (
                    <tr key={e.slug} className="hover:bg-accent/50">
                      <td className="num px-4 py-2.5 text-muted-foreground">{e.rank}</td>
                      <td className="px-4 py-2.5">
                        <EntityLink entity={e} />
                      </td>
                      <td className="px-4 py-2.5">
                        <ArenaTag arena={e.arena} />
                      </td>
                      <td className="px-4 py-2.5">
                        <HiveScore value={e.hive} />
                        <div className="mt-1.5 h-1.5 w-32 rounded-xs bg-muted">
                          <div
                            className="h-full rounded-xs bg-signal"
                            style={{ width: `${e.hive}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Delta value={e.delta7d} />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Sparkline data={e.history} up={e.delta7d >= 0} className="ml-auto w-20" />
                      </td>
                      <td className="px-4 py-2.5">
                        <WatchButton slug={e.slug} name={e.name} compact />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Link
              to="/entities"
              search={active ? { arena: active } : {}}
              className="mt-4 inline-flex items-center gap-1 text-sm underline underline-offset-4"
            >
              Browse all {list.length} entities <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </section>

          <section aria-labelledby="latest">
            <p className="eyebrow text-muted-foreground">Linked to live coverage</p>
            <h2 id="latest" className="font-display text-4xl">
              Latest developments
            </h2>
            <div className="mt-6">
              <ChangeFeed
                items={(active
                  ? events.filter((e) => getEntity(e.entity)?.arena === active)
                  : events
                ).slice(0, 5)}
              />
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start" aria-label="At a glance">
          <SidePanel title="Hive leaders" note={isLive ? "Live index" : "Syncing"}>
            <ol className="divide-y">
              {leaders.map((e) => (
                <SideRow key={e.slug} entity={e} lead={e.rank} score />
              ))}
            </ol>
          </SidePanel>
          <SidePanel title="7-day risers" note="Hive points">
            {risers.length > 0 ? (
              <ul className="divide-y">
                {risers.map((e) => (
                  <SideRow key={e.slug} entity={e} score={false} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                {loading ? "Syncing live risers…" : "No risers recorded this week."}
              </p>
            )}
          </SidePanel>
          <SidePanel title="7-day fallers" note="Hive points">
            {fallers.length > 0 ? (
              <ul className="divide-y">
                {fallers.map((e) => (
                  <SideRow key={e.slug} entity={e} score={false} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                Nothing in this arena lost attention this week.
              </p>
            )}
          </SidePanel>
          <WatchlistPanel />
        </aside>
      </div>
    </>
  );
}
