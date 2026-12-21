import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Search } from "lucide-react";
import { z } from "zod";
import type { Entity, WikidataProfile } from "@/data/wiggle";
import { fetchEntityWikidata } from "@/lib/wikidata";
import { useWiggleData } from "@/lib/wiggle-data";
import { ArenaTag, Delta, EntityAvatar, PageHeading } from "@/components/entity-bits";
import { SourceLogo } from "@/components/source-logo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/connections")({
  validateSearch: z.object({ focus: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Connections — Wiggle Room" },
      {
        name: "description",
        content:
          "Editorial relationship ledger showing Wikidata links, news co-mentions with headline receipts, and arena peers.",
      },
      { property: "og:title", content: "Connections — Wiggle Room" },
      {
        property: "og:description",
        content:
          "Editorial relationship ledger showing Wikidata links, news co-mentions with headline receipts, and arena peers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Explorer,
});

type FilterMode = "all" | "direct" | "peers";

interface HeadlineReceipt {
  title: string;
  source: string;
  url: string;
}

interface CoMentionEntry {
  entity: Entity;
  receipts: HeadlineReceipt[];
}

interface PeerEntry {
  entity: Entity;
  sharedTags: string[];
  sameArena: boolean;
  score: number;
}

function collectCoMentions(focus: Entity, entities: Entity[]): CoMentionEntry[] {
  const focusTerms = [focus.name, ...(focus.aliases || [])]
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length >= 3);

  const out: CoMentionEntry[] = [];

  for (const other of entities) {
    if (other.slug === focus.slug) continue;
    const otherTerms = [other.name, ...(other.aliases || [])]
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length >= 3);

    const receipts: HeadlineReceipt[] = [];
    const seenUrls = new Set<string>();

    for (const d of focus.drivers || []) {
      const lower = d.title.toLowerCase();
      if (otherTerms.some((term) => lower.includes(term)) && !seenUrls.has(d.url)) {
        seenUrls.add(d.url);
        receipts.push({ title: d.title, source: d.source, url: d.url });
      }
    }

    for (const d of other.drivers || []) {
      const lower = d.title.toLowerCase();
      if (focusTerms.some((term) => lower.includes(term)) && !seenUrls.has(d.url)) {
        seenUrls.add(d.url);
        receipts.push({ title: d.title, source: d.source, url: d.url });
      }
    }

    if (receipts.length > 0) {
      out.push({ entity: other, receipts: receipts.slice(0, 3) });
    }
  }

  return out.sort((a, b) => b.receipts.length - a.receipts.length || b.entity.hive - a.entity.hive);
}

function Explorer() {
  const search = Route.useSearch();
  const { entities, getEntity } = useWiggleData();
  const focus = getEntity(search.focus ?? "") ?? entities[0];
  const [filter, setFilter] = useState<FilterMode>("all");
  const [railQuery, setRailQuery] = useState("");
  const [wikidata, setWikidata] = useState<WikidataProfile | null>(null);

  useEffect(() => {
    let alive = true;
    setWikidata(null);
    if (!focus) return;
    void fetchEntityWikidata(focus).then((profile) => {
      if (alive) setWikidata(profile);
    });
    return () => {
      alive = false;
    };
  }, [focus?.slug, focus?.wikidataQid, focus?.wikipediaArticle, focus?.wikipediaUrl]);

  const filteredSidebar = useMemo(() => {
    const q = railQuery.trim().toLowerCase();
    if (!q) return entities;
    return entities.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.arena.toLowerCase().includes(q) ||
        e.slug.toLowerCase().includes(q),
    );
  }, [entities, railQuery]);

  const wikidataLinks = useMemo(() => {
    if (!focus || !wikidata?.relatedEntities?.length) return [];
    return wikidata.relatedEntities.map((rel) => {
      const matched = entities.find(
        (e) =>
          e.slug !== focus.slug &&
          (e.name.toLowerCase() === rel.label.toLowerCase() ||
            (e.wikidataQid && e.wikidataQid === rel.qid)),
      );
      return { ...rel, matched };
    });
  }, [focus, entities, wikidata]);

  const coMentions = useMemo(() => {
    if (!focus) return [];
    return collectCoMentions(focus, entities);
  }, [focus, entities]);

  const peers = useMemo<PeerEntry[]>(() => {
    if (!focus) return [];
    const focusTags = new Set((focus.tags || []).map((t) => t.toLowerCase()));
    return entities
      .filter((e) => e.slug !== focus.slug)
      .map((e) => {
        const sharedTags = (e.tags || []).filter((t) => focusTags.has(t.toLowerCase()));
        const sameArena = e.arena === focus.arena;
        return {
          entity: e,
          sharedTags,
          sameArena,
          score: sharedTags.length * 2 + (sameArena ? 1 : 0),
        };
      })
      .filter((p) => p.score > 0)
      .sort((a, b) => b.score - a.score || b.entity.hive - a.entity.hive)
      .slice(0, 10);
  }, [focus, entities]);

  if (!focus) return null;

  const directCount = wikidataLinks.length + coMentions.length;
  const showDirect = filter === "all" || filter === "direct";
  const showPeers = filter === "all" || filter === "peers";

  return (
    <>
      <PageHeading
        eyebrow="Relationship ledger"
        title="Connections"
        intro="Structured Wikidata links, shared headline receipts from the last 7 days, and arena peers — without node clutter."
      />
      <div className="mx-auto grid max-w-7xl gap-8 px-4 pt-8 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside>
          <h2 className="eyebrow mb-2 text-muted-foreground">Focus entity</h2>
          <div className="relative mb-3">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={railQuery}
              onChange={(e) => setRailQuery(e.target.value)}
              placeholder="Filter entities…"
              aria-label="Filter entities"
              className="w-full rounded-md border bg-card py-1.5 pl-8 pr-2.5 text-xs outline-none focus:border-foreground"
            />
          </div>
          <ul className="flex gap-1 overflow-x-auto lg:max-h-[680px] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:pr-2">
            {filteredSidebar.map((e) => (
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

        <div className="min-w-0 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border bg-card p-5">
            <div className="flex min-w-0 items-center gap-4">
              <EntityAvatar entity={focus} size="md" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    to="/entities/$slug"
                    params={{ slug: focus.slug }}
                    className="font-display text-3xl leading-none hover:underline"
                  >
                    {focus.name}
                  </Link>
                  <ArenaTag arena={focus.arena} />
                </div>
                <p className="mt-1 truncate text-sm text-muted-foreground">{focus.role}</p>
              </div>
            </div>
            <div className="flex items-center gap-5">
              <div className="text-right">
                <span className="eyebrow block text-muted-foreground">Hive Score</span>
                <span className="font-display text-3xl num text-signal">{focus.hive}</span>
              </div>
              <Delta value={focus.delta7d} />
              <Link
                to="/entities/$slug"
                params={{ slug: focus.slug }}
                className="rounded-md border bg-background px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent"
              >
                Open profile →
              </Link>
            </div>
          </div>

          <div className="inline-flex rounded-md border bg-card p-0.5 text-xs">
            {(
              [
                ["all", `All (${directCount + peers.length})`],
                ["direct", `Direct & News (${directCount})`],
                ["peers", `Arena peers (${peers.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={cn(
                  "rounded-xs px-3 py-1.5 transition-colors",
                  filter === key
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {showDirect && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-3xl">Direct structure</h2>
                <span className="eyebrow text-muted-foreground">Wikidata · CC0</span>
              </div>
              {wikidataLinks.length === 0 ? (
                <p className="rounded-md border border-dashed p-5 text-sm text-muted-foreground">
                  No structured Wikidata leadership or corporate links returned for {focus.name}.
                </p>
              ) : (
                <ul className="divide-y rounded-md border bg-card">
                  {wikidataLinks.map((rel) => (
                    <li
                      key={`${rel.qid}-${rel.relation}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="eyebrow w-24 shrink-0 text-muted-foreground">
                          {rel.relation}
                        </span>
                        {rel.matched ? (
                          <Link
                            to="/entities/$slug"
                            params={{ slug: rel.matched.slug }}
                            className="flex min-w-0 items-center gap-2 font-medium hover:underline"
                          >
                            <EntityAvatar entity={rel.matched} size="sm" />
                            <span className="truncate">{rel.matched.name}</span>
                          </Link>
                        ) : (
                          <a
                            href={`https://www.wikidata.org/wiki/${rel.qid}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium hover:underline"
                          >
                            {rel.label}
                            <ArrowUpRight
                              className="size-3.5 text-muted-foreground"
                              aria-hidden="true"
                            />
                          </a>
                        )}
                      </div>
                      {rel.matched && (
                        <div className="flex items-center gap-3">
                          <span className="num text-xs text-muted-foreground">
                            Hive <strong className="text-signal">{rel.matched.hive}</strong>
                          </span>
                          <Link
                            to="/connections"
                            search={{ focus: rel.matched.slug }}
                            resetScroll={false}
                            className="rounded-sm border bg-background px-2.5 py-1 text-xs hover:bg-accent"
                          >
                            Focus
                          </Link>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {showDirect && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-3xl">Co-mentioned in 7-day coverage</h2>
                <span className="eyebrow text-muted-foreground">Headline receipts</span>
              </div>
              {coMentions.length === 0 ? (
                <p className="rounded-md border border-dashed p-5 text-sm text-muted-foreground">
                  No tracked entities appeared alongside {focus.name} in the current 7-day driver
                  headlines.
                </p>
              ) : (
                <ul className="space-y-3">
                  {coMentions.map((item) => (
                    <li key={item.entity.slug} className="rounded-md border bg-card p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <Link
                          to="/entities/$slug"
                          params={{ slug: item.entity.slug }}
                          className="flex min-w-0 items-center gap-2.5 font-medium hover:underline"
                        >
                          <EntityAvatar entity={item.entity} size="sm" />
                          <span className="truncate">{item.entity.name}</span>
                          <ArenaTag arena={item.entity.arena} />
                        </Link>
                        <div className="flex items-center gap-3">
                          <span className="num text-xs text-muted-foreground">
                            {item.receipts.length} shared headline
                            {item.receipts.length === 1 ? "" : "s"}
                          </span>
                          <Link
                            to="/connections"
                            search={{ focus: item.entity.slug }}
                            resetScroll={false}
                            className="rounded-sm border bg-background px-2.5 py-1 text-xs hover:bg-accent"
                          >
                            Focus
                          </Link>
                        </div>
                      </div>
                      <ul className="mt-3 space-y-2 border-t pt-3">
                        {item.receipts.map((r) => (
                          <li
                            key={r.url}
                            className="flex items-center justify-between gap-3 text-xs"
                          >
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex min-w-0 items-center gap-2 text-foreground/90 hover:underline"
                            >
                              <SourceLogo source={r.source} url={r.url} />
                              <span className="truncate">{r.title}</span>
                              <ArrowUpRight
                                className="size-3 shrink-0 text-signal"
                                aria-hidden="true"
                              />
                            </a>
                            <span className="shrink-0 text-muted-foreground">{r.source}</span>
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {showPeers && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-3xl">Arena peers &amp; shared themes</h2>
                <span className="eyebrow text-muted-foreground">{focus.arena}</span>
              </div>
              <div className="overflow-x-auto rounded-md border bg-card">
                <table className="w-full text-left text-sm">
                  <thead className="border-b text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Entity</th>
                      <th className="px-4 py-2.5 font-medium">Connection</th>
                      <th className="px-4 py-2.5 text-right font-medium">Hive</th>
                      <th className="px-4 py-2.5 text-right font-medium">7d</th>
                      <th className="px-4 py-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {peers.map((p) => (
                      <tr key={p.entity.slug} className="hover:bg-accent/40">
                        <td className="px-4 py-3">
                          <Link
                            to="/entities/$slug"
                            params={{ slug: p.entity.slug }}
                            className="flex items-center gap-2.5 font-medium hover:underline"
                          >
                            <EntityAvatar entity={p.entity} size="sm" />
                            <span>{p.entity.name}</span>
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {p.sharedTags.length > 0
                            ? `Shared: ${p.sharedTags.join(", ")}`
                            : `Same arena (${p.entity.arena})`}
                        </td>
                        <td className="num px-4 py-3 text-right font-semibold text-signal">
                          {p.entity.hive}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Delta value={p.entity.delta7d} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to="/connections"
                            search={{ focus: p.entity.slug }}
                            resetScroll={false}
                            className="rounded-sm border bg-background px-2.5 py-1 text-xs hover:bg-accent"
                          >
                            Focus
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
