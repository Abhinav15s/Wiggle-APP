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
import { LoadingBars } from "@/components/loading-bars";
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
  const { entities, events, loading, isLive, getEntity } = useWiggleData();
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

  const companies = entities.filter((e) => e.type === "Organisation");
  const deskLead = companies[0];
  const deskRiser = [...companies]
    .filter((e) => e.delta7d > 0 && e.slug !== deskLead?.slug)
    .sort((a, b) => b.delta7d - a.delta7d)[0];
  const deskFaller = [...companies]
    .filter((e) => e.delta7d < 0 && e.slug !== deskLead?.slug && e.slug !== deskRiser?.slug)
    .sort((a, b) => a.delta7d - b.delta7d)[0];

  const deskDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date());
  const deskThird = deskFaller ?? companies[1];
  const deskRows = [
    deskLead
      ? {
          key: "lead",
          eyebrow: `Most attention · ${deskLead.arena}`,
          entity: deskLead,
          metric: (
            <span className="num text-sm font-semibold text-signal">Hive {deskLead.hive}</span>
          ),
        }
      : null,
    deskRiser
      ? {
          key: "riser",
          eyebrow: "Fastest rise · 7d",
          entity: deskRiser,
          metric: <Delta value={deskRiser.delta7d} className="text-sm font-semibold" />,
        }
      : null,
    deskThird
      ? {
          key: "third",
          eyebrow: deskFaller ? "Cooling off · 7d" : "Runner-up",
          entity: deskThird,
          metric: deskFaller ? (
            <Delta value={deskThird.delta7d} className="text-sm font-semibold" />
          ) : (
            <span className="num text-sm font-semibold text-signal">Hive {deskThird.hive}</span>
          ),
        }
      : null,
  ].filter((r): r is NonNullable<typeof r> => r !== null);

  return (
    <>
      <section className="bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-6 pt-5 pb-5 lg:grid-cols-12 lg:items-stretch">
            <div className="flex flex-col justify-start gap-2.5 pt-1 lg:col-span-7 lg:pr-8">
              <p className="eyebrow inline-flex items-center gap-2 font-medium text-signal">
                <span className="size-1.5 rounded-full bg-signal" aria-hidden="true" />
                {active ? `${active} Desk` : "Public Attention Index"}
              </p>
              <h1 className="font-display text-4xl leading-[1.06] font-medium tracking-[-0.015em] text-balance sm:text-[3.25rem]">
                What the internet is paying attention to.
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-pretty text-muted-foreground sm:text-[15px]">
                A live index of the people, ideas and events shaping public attention across the
                internet.
              </p>
              <div className="mt-1 sm:hidden">
                <EntitySearch />
              </div>
            </div>

            <aside className="flex flex-col lg:col-span-5">
              <div className="mb-1.5 flex items-baseline justify-between gap-3 px-5">
                <span className="text-sm font-semibold text-foreground">Today&apos;s movers</span>
                <span className="text-xs font-medium text-muted-foreground">
                  {deskDate} · {isLive ? "Live" : loading ? "Syncing" : "Tracked"}
                </span>
              </div>
              <dl className="flex flex-1 flex-col divide-y overflow-hidden rounded-md border border-foreground/15 bg-card px-5 text-sm shadow-[0_1px_3px_rgba(22,22,20,0.05)]">
                {deskRows.map((row) => (
                  <Link
                    key={row.key}
                    to="/entities/$slug"
                    params={{ slug: row.entity.slug }}
                    className="-mx-2 flex flex-1 items-center justify-between gap-4 rounded-sm px-2 py-2.5 transition-colors hover:bg-accent/50"
                  >
                    <dt className="min-w-0">
                      <span className="eyebrow block font-medium text-muted-foreground">
                        {row.eyebrow}
                      </span>
                      <span className="mt-1 block truncate text-[13px] text-foreground">
                        {(
                          row.entity.drivers?.[0]?.title ||
                          row.entity.why ||
                          row.entity.role
                        ).replace(/^[^:]{2,28}:\s+/, "")}
                      </span>
                    </dt>
                    <dd className="flex shrink-0 items-center gap-2.5">
                      <span className="font-semibold text-foreground">{row.entity.name}</span>
                      {row.metric}
                    </dd>
                  </Link>
                ))}
              </dl>
            </aside>
          </div>

          <div
            className="flex gap-4 overflow-x-auto overflow-y-hidden border-b [scrollbar-width:none] sm:gap-6 [&::-webkit-scrollbar]:hidden"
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
                  "shrink-0 border-b-2 pb-2 text-sm font-medium transition-colors",
                  active === t.value
                    ? "border-signal text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 pt-7 sm:px-6 sm:pt-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-12">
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
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              <span>Ranked by 7-day public attention.</span>
              <span aria-hidden="true">·</span>
              <Link
                to="/methodology"
                className="underline underline-offset-4 hover:text-foreground"
              >
                How we score →
              </Link>
            </p>
            {radar.length > 0 ? (
              <ul className="mt-4 grid gap-4 md:grid-cols-3">
                {radar.map((e, i) => (
                  <RadarCard key={e.slug} entity={e} position={i} />
                ))}
              </ul>
            ) : (
              <div className="mt-6 flex flex-col items-center rounded-md border border-dashed bg-card p-8 text-center">
                {loading && <LoadingBars className="mb-3 size-6" />}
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
              <div className="flex flex-col items-center gap-2.5 py-4 text-center text-sm text-muted-foreground">
                {loading && <LoadingBars className="size-5" />}
                <p>{loading ? "Syncing live risers…" : "No risers recorded this week."}</p>
              </div>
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
