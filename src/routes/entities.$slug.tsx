import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Check, Share2 } from "lucide-react";
import { z } from "zod";
import {
  PILLAR_LABELS,
  getEntity as getSeedEntity,
  hiveLevel,
  type PolymarketOdds,
  type WikidataProfile,
} from "@/data/wiggle";
import { fetchEntityDossier } from "@/lib/dossier";
import type { WikipediaSummary } from "@/lib/wikipedia";
import { useWiggleData } from "@/lib/wiggle-data";
import { ArenaTag, Delta, EntityAvatar, WatchButton } from "@/components/entity-bits";
import { SourceLogo } from "@/components/source-logo";
import { AttentionChart } from "@/components/attention-chart";
import { LoadingBars } from "@/components/loading-bars";
import { ChangeFeed } from "@/components/change-feed";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "changes", label: "What's changing" },
  { id: "connections", label: "Connections" },
  { id: "sources", label: "Sources" },
] as const;

export const Route = createFileRoute("/entities/$slug")({
  validateSearch: z.object({ tab: z.string().optional() }),
  loader: ({ params }) => {
    const entity = getSeedEntity(params.slug);
    return entity
      ? { name: entity.name, role: entity.role, description: entity.description }
      : {
          name: params.slug,
          role: "Entity",
          description: "Live attention profile on Wiggle Room.",
        };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Profile — Wiggle Room" }] };
    const title = `${loaderData.name} — ${loaderData.role} | Wiggle Room`;
    return {
      meta: [
        { title },
        { name: "description", content: loaderData.description },
        { property: "og:title", content: title },
        { property: "og:description", content: loaderData.description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: Profile,
});

function Stat({ label, children, note }: { label: string; children: ReactNode; note: string }) {
  return (
    <div className="bg-card px-4 py-3">
      <p className="eyebrow text-muted-foreground">{label}</p>
      <p className="num mt-1 text-3xl leading-tight">{children}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

function Bar({
  label,
  note,
  value,
  tone,
}: {
  label: string;
  note: string;
  value: number | null;
  tone: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{label}</span>
        <span className="num text-sm">
          {value === null ? "No data" : `${Math.round(value)}/100`}
        </span>
      </div>
      <div className="mt-1.5 h-2 rounded-full bg-muted">
        {value !== null && (
          <div className={cn("h-full rounded-full", tone)} style={{ width: `${value}%` }} />
        )}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

function Profile() {
  const { slug } = Route.useParams();
  const search = Route.useSearch();
  const { entities, events, loading, snapshotLabel, getEntity } = useWiggleData();
  const entity = getEntity(slug);
  const [wikidata, setWikidata] = useState<WikidataProfile | null>(null);
  const [wikiSummary, setWikiSummary] = useState<WikipediaSummary | null>(null);
  const [dossierMarket, setDossierMarket] = useState<PolymarketOdds | null>(null);
  const [historyMetric, setHistoryMetric] = useState<"hive" | "share">("hive");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    setWikidata(null);
    setWikiSummary(null);
    setDossierMarket(null);
    if (!entity) return;

    void fetchEntityDossier(entity).then((dossier) => {
      if (!alive) return;
      setWikidata(dossier.wikidata);
      setWikiSummary(dossier.wikipedia);
      setDossierMarket(dossier.polymarket);
    });

    return () => {
      alive = false;
    };
  }, [entity?.slug, entity?.wikidataQid, entity?.wikipediaArticle, entity?.name]);

  if (!entity) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        {loading && <LoadingBars className="mx-auto mb-5 size-9" />}
        <h1 className="font-display text-5xl">{loading ? "Loading entity…" : "No record found"}</h1>
        <p className="mt-3 text-muted-foreground">
          {loading
            ? "Fetching live profile from the tracked registry."
            : "This person or organisation isn't in the tracked universe yet."}
        </p>
        <Link to="/entities" className="mt-6 inline-block underline underline-offset-4">
          Browse everyone we track
        </Link>
      </div>
    );
  }

  const tab = TABS.find((t) => t.id === search.tab)?.id ?? "overview";
  const changes = events.filter((e) => e.entity === entity.slug);

  return (
    <article>
      <header className="border-b">
        <div className="mx-auto max-w-7xl px-4 pb-4 pt-4 sm:px-6 sm:pb-5 sm:pt-5">
          <nav className="eyebrow text-muted-foreground" aria-label="Breadcrumb">
            <Link to="/entities" className="hover:text-foreground">
              Directory
            </Link>{" "}
            /{" "}
            <Link to="/" search={{ arena: entity.arena }} className="hover:text-foreground">
              {entity.arena}
            </Link>
          </nav>
          <div className="mt-4 flex flex-col gap-5 md:flex-row md:items-start">
            <EntityAvatar entity={entity} size="lg" />
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-4xl leading-none font-medium tracking-[-0.015em] sm:text-6xl">
                {entity.name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="eyebrow text-muted-foreground">{entity.type}</span>
                <ArenaTag arena={entity.arena} />
                {entity.wikipediaUrl && (
                  <a
                    href={entity.wikipediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="eyebrow inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                  >
                    Wikipedia <ArrowUpRight className="size-3" aria-hidden="true" />
                  </a>
                )}
                {wikidata && (
                  <a
                    href={wikidata.wikidataUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="eyebrow inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                  >
                    Wikidata ({wikidata.qid}) <ArrowUpRight className="size-3" aria-hidden="true" />
                  </a>
                )}
                {wikidata?.officialWebsite && (
                  <a
                    href={wikidata.officialWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="eyebrow inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                  >
                    Website <ArrowUpRight className="size-3" aria-hidden="true" />
                  </a>
                )}
              </div>
              <p className="mt-1.5 text-base font-semibold">{entity.role}</p>
              <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">{entity.description}</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <WatchButton slug={entity.slug} name={entity.name} />
              <button
                type="button"
                onClick={async () => {
                  const url = window.location.href;
                  if (navigator.share) {
                    try {
                      await navigator.share({
                        title: `${entity.name} — Wiggle Room`,
                        text: `${entity.name}: Hive Score ${entity.hive}/100`,
                        url,
                      });
                      return;
                    } catch {
                      // Fall back to clipboard copy if share sheet dismissed or unavailable
                    }
                  }
                  try {
                    await navigator.clipboard.writeText(url);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                  } catch {
                    // ignore clipboard errors
                  }
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground transition-opacity hover:opacity-90"
              >
                {copied ? (
                  <>
                    <Check className="size-4" aria-hidden="true" /> Copied
                  </>
                ) : (
                  <>
                    <Share2 className="size-4" aria-hidden="true" /> Share
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Hive Score"
              note={`${hiveLevel(entity.hive)} · ${entity.delta7d >= 0 ? `+${entity.delta7d}` : entity.delta7d} pts · 7d`}
            >
              <span className="text-signal">{entity.hive}</span>
              <span className="ml-1 text-base text-muted-foreground">/ 100</span>
            </Stat>
            <Stat
              label="Attention Share"
              note={
                entity.shareArenaDelta7d != null
                  ? `of ${entity.arena} · ${entity.shareArenaDelta7d > 0 ? `+${entity.shareArenaDelta7d.toFixed(1)}` : entity.shareArenaDelta7d.toFixed(1)} pp · 7d`
                  : `of ${entity.arena}`
              }
            >
              {entity.shareArenaPct != null ? `${entity.shareArenaPct.toFixed(1)}%` : "—"}
            </Stat>
            <Stat label="Hive pts · 7d" note="Absolute attention change (7d)">
              <Delta value={entity.delta7d} className="text-3xl font-normal [&_svg]:size-5" />
            </Stat>
            <Stat label="Rank" note={`Of ${entities.length} tracked entities`}>
              #{entity.rank}
            </Stat>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 rounded-md border bg-card px-3.5 py-2.5 text-[13px]">
            <p className="min-w-0">
              <span className="eyebrow mr-2.5 text-signal">Why it&apos;s moving</span>
              <span>{entity.why}</span>
            </p>
            {changes.length > 0 && (
              <Link
                to="/entities/$slug"
                params={{ slug: entity.slug }}
                search={{ tab: "changes" }}
                resetScroll={false}
                className="shrink-0 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {changes.length} development{changes.length === 1 ? "" : "s"} ↓
              </Link>
            )}
          </div>
        </div>
        <div
          className="mx-auto -mb-px flex max-w-7xl gap-5 overflow-x-auto overflow-y-hidden px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-6"
          role="tablist"
          aria-label="Profile sections"
        >
          {TABS.map((t) => (
            <Link
              key={t.id}
              to="/entities/$slug"
              params={{ slug: entity.slug }}
              search={t.id === "overview" ? {} : { tab: t.id }}
              resetScroll={false}
              role="tab"
              aria-selected={tab === t.id}
              className={cn(
                "shrink-0 border-b-2 py-2.5 text-sm font-medium transition-colors",
                tab === t.id
                  ? "border-signal text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
              {t.id === "changes" && (
                <span className="num ml-1.5 text-xs text-muted-foreground">{changes.length}</span>
              )}
            </Link>
          ))}
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        {tab === "overview" && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="space-y-7">
              <section>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display text-3xl">Attention history</h2>
                  <div className="flex items-center gap-3">
                    {entity.shareHistory && entity.shareHistory.length >= 2 && (
                      <div className="inline-flex rounded-sm border bg-card p-0.5 text-xs">
                        <button
                          type="button"
                          onClick={() => setHistoryMetric("hive")}
                          className={cn(
                            "rounded-xs px-2 py-0.5 transition-colors",
                            historyMetric === "hive"
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          Hive Score
                        </button>
                        <button
                          type="button"
                          onClick={() => setHistoryMetric("share")}
                          className={cn(
                            "rounded-xs px-2 py-0.5 transition-colors",
                            historyMetric === "share"
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          Attention Share %
                        </button>
                      </div>
                    )}
                    <span className="eyebrow text-muted-foreground">
                      {entity.historySource === "snapshots"
                        ? "Measured snapshots"
                        : "Modelled history"}
                    </span>
                  </div>
                </div>
                <p className="mb-4 text-sm text-muted-foreground">
                  {historyMetric === "share" && entity.shareHistory?.length
                    ? `Daily Attention Share (%) within ${entity.arena} across recorded snapshots.`
                    : `Daily Hive Score over the last ${Math.max(entity.history.length, 30)} days.`}
                </p>
                <div className="rounded-md border bg-card p-5">
                  {historyMetric === "share" &&
                  entity.shareHistory &&
                  entity.shareHistory.length >= 2 ? (
                    <AttentionChart
                      data={entity.shareHistory}
                      metricLabel="Attention Share"
                      unitSuffix="%"
                    />
                  ) : entity.history.length >= 2 ? (
                    <AttentionChart
                      data={entity.history}
                      metricLabel="Hive Score"
                      unitSuffix="/ 100"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-3 py-12 text-center text-sm text-muted-foreground">
                      {loading && <LoadingBars className="size-6" />}
                      <p>
                        {loading
                          ? "Loading live history…"
                          : "No daily history points recorded yet."}
                      </p>
                    </div>
                  )}
                </div>
              </section>
              {wikiSummary && (
                <section aria-labelledby="about-heading">
                  <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                    <h2 id="about-heading" className="font-display text-3xl">
                      About
                    </h2>
                    <a
                      href={wikiSummary.url}
                      target="_blank"
                      rel="noreferrer"
                      className="eyebrow inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    >
                      Wikipedia · CC BY-SA <ArrowUpRight className="size-3" aria-hidden="true" />
                    </a>
                  </div>
                  <p className="rounded-md border bg-card p-5 text-sm leading-relaxed text-foreground/90">
                    {wikiSummary.extract}
                  </p>
                </section>
              )}
              <section>
                <h2 className="mb-4 font-display text-3xl">Recent developments</h2>
                <ChangeFeed items={changes.slice(0, 5)} showEntity={false} />
              </section>
            </div>
            <aside className="space-y-7">
              <section>
                <h2 className="font-display text-3xl">What drives the score</h2>
                <p className="mb-4 text-sm text-muted-foreground">
                  The five attention pillars behind Hive.
                </p>
                <div className="space-y-4 rounded-md border bg-card p-5">
                  {PILLAR_LABELS.map((pl) => (
                    <Bar
                      key={pl.key}
                      label={pl.label}
                      note={pl.note}
                      value={entity.pillars[pl.key]}
                      tone="bg-signal"
                    />
                  ))}
                </div>
              </section>
              {(() => {
                const pm = dossierMarket ?? entity.polymarket;
                if (!pm) return null;
                return (
                  <section aria-labelledby="polymarket-heading">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 id="polymarket-heading" className="font-display text-3xl">
                        Market odds
                      </h2>
                      <span className="eyebrow inline-flex items-center gap-1.5 text-muted-foreground">
                        <SourceLogo source={pm.source} url={pm.url} />
                        {pm.source}
                      </span>
                    </div>
                    <p className="mb-4 text-sm text-muted-foreground">
                      External prediction market pricing, separate from Hive attention.
                    </p>
                    <div className="rounded-md border bg-card p-5">
                      <p className="text-sm font-medium leading-snug">{pm.question}</p>
                      <div className="mt-4 flex items-baseline justify-between gap-3 border-t pt-4">
                        <div>
                          <span className="eyebrow block text-muted-foreground">
                            Implied probability
                          </span>
                          <span className="font-display text-4xl num text-signal">
                            {pm.probability}%
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="eyebrow block text-muted-foreground">24h volume</span>
                          <span className="text-sm font-medium num">
                            {pm.volume24h >= 1_000_000
                              ? `$${(pm.volume24h / 1_000_000).toFixed(1)}M`
                              : pm.volume24h >= 1_000
                                ? `$${Math.round(pm.volume24h / 1_000)}k`
                                : `$${pm.volume24h}`}
                          </span>
                        </div>
                      </div>
                      {pm.url && (
                        <a
                          href={pm.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-signal hover:underline"
                        >
                          View on {pm.source}
                          <ArrowUpRight className="size-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </section>
                );
              })()}
              {(wikidata || entity.facts.length > 0) &&
                (() => {
                  const structuredFacts: Array<{ label: string; value: string }> = [];
                  if (wikidata?.inception) {
                    structuredFacts.push({
                      label: entity.type === "Person" ? "Born" : "Founded",
                      value: wikidata.inception,
                    });
                  }
                  if (wikidata?.headquarters)
                    structuredFacts.push({ label: "Headquarters", value: wikidata.headquarters });
                  if (wikidata?.country)
                    structuredFacts.push({ label: "Country", value: wikidata.country });
                  if (wikidata?.chiefExecutive)
                    structuredFacts.push({ label: "CEO", value: wikidata.chiefExecutive });
                  if (wikidata?.founder)
                    structuredFacts.push({ label: "Founder", value: wikidata.founder });
                  if (wikidata?.parentOrg)
                    structuredFacts.push({ label: "Parent", value: wikidata.parentOrg });
                  if (wikidata?.industry)
                    structuredFacts.push({ label: "Industry", value: wikidata.industry });
                  if (wikidata?.ticker)
                    structuredFacts.push({ label: "Ticker", value: wikidata.ticker });

                  if (structuredFacts.length === 0 && entity.facts.length === 0) return null;

                  return (
                    <section>
                      <div className="mb-4 flex items-baseline justify-between gap-2">
                        <h2 className="font-display text-3xl">Key facts</h2>
                        {structuredFacts.length > 0 && (
                          <span className="eyebrow text-muted-foreground">Wikidata · CC0</span>
                        )}
                      </div>
                      <ul className="space-y-3 rounded-md border bg-card p-5 text-sm">
                        {structuredFacts.map((fact) => (
                          <li
                            key={fact.label}
                            className="flex items-baseline justify-between gap-4"
                          >
                            <span className="eyebrow shrink-0 text-muted-foreground">
                              {fact.label}
                            </span>
                            <span className="text-right font-medium">{fact.value}</span>
                          </li>
                        ))}
                        {structuredFacts.length === 0 &&
                          entity.facts.map((f) => (
                            <li key={f} className="flex gap-3 break-all">
                              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-signal" />
                              <span>{f}</span>
                            </li>
                          ))}
                      </ul>
                    </section>
                  );
                })()}
              {wikidata?.relatedEntities && wikidata.relatedEntities.length > 0 && (
                <section>
                  <div className="mb-4 flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-3xl">Related</h2>
                    <Link
                      to="/connections"
                      search={{ focus: entity.slug }}
                      className="text-xs font-medium text-signal hover:underline"
                    >
                      All connections →
                    </Link>
                  </div>
                  <ul className="divide-y rounded-md border bg-card text-sm">
                    {wikidata.relatedEntities.map((rel) => {
                      const matched = entities.find(
                        (e) => e.name.toLowerCase() === rel.label.toLowerCase(),
                      );
                      return (
                        <li
                          key={`${rel.qid}-${rel.relation}`}
                          className="flex items-center justify-between gap-3 px-4 py-3"
                        >
                          <span className="eyebrow text-muted-foreground">{rel.relation}</span>
                          {matched ? (
                            <Link
                              to="/entities/$slug"
                              params={{ slug: matched.slug }}
                              className="font-medium text-signal hover:underline"
                            >
                              {rel.label}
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
                                className="size-3 text-muted-foreground"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </aside>
          </div>
        )}

        {tab === "changes" && (
          <section>
            <h2 className="mb-4 font-display text-3xl">What's changing</h2>
            <ChangeFeed items={changes} showEntity={false} />
          </section>
        )}

        {tab === "connections" &&
          (() => {
            const focusTerms = [entity.name, ...(entity.aliases || [])]
              .map((t) => t.trim().toLowerCase())
              .filter((t) => t.length >= 3);
            const coMentioned = entities.filter((other) => {
              if (other.slug === entity.slug) return false;
              const otherTerms = [other.name, ...(other.aliases || [])]
                .map((t) => t.trim().toLowerCase())
                .filter((t) => t.length >= 3);
              const inMine = (entity.drivers || []).some((d) =>
                otherTerms.some((t) => d.title.toLowerCase().includes(t)),
              );
              const inTheirs = (other.drivers || []).some((d) =>
                focusTerms.some((t) => d.title.toLowerCase().includes(t)),
              );
              return inMine || inTheirs;
            });
            const arenaPeers = entities
              .filter((other) => other.slug !== entity.slug && other.arena === entity.arena)
              .slice(0, 6);

            return (
              <section className="space-y-8">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <h2 className="font-display text-3xl">Connections</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Wikidata structure, 7-day coverage co-mentions, and {entity.arena} peers.
                    </p>
                  </div>
                  <Link
                    to="/connections"
                    search={{ focus: entity.slug }}
                    className="rounded-md border bg-card px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent"
                  >
                    Open full ledger →
                  </Link>
                </div>

                {wikidata?.relatedEntities && wikidata.relatedEntities.length > 0 && (
                  <div>
                    <h3 className="eyebrow mb-3 text-muted-foreground">
                      Direct structure · Wikidata
                    </h3>
                    <ul className="divide-y rounded-md border bg-card text-sm">
                      {wikidata.relatedEntities.map((rel) => {
                        const matched = entities.find(
                          (e) =>
                            e.slug !== entity.slug &&
                            (e.name.toLowerCase() === rel.label.toLowerCase() ||
                              (e.wikidataQid && e.wikidataQid === rel.qid)),
                        );
                        return (
                          <li
                            key={`${rel.qid}-${rel.relation}`}
                            className="flex items-center justify-between gap-3 px-4 py-3"
                          >
                            <span className="eyebrow text-muted-foreground">{rel.relation}</span>
                            {matched ? (
                              <Link
                                to="/entities/$slug"
                                params={{ slug: matched.slug }}
                                className="flex items-center gap-2 font-medium text-signal hover:underline"
                              >
                                <EntityAvatar entity={matched} size="sm" />
                                <span>{matched.name}</span>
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
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {coMentioned.length > 0 && (
                  <div>
                    <h3 className="eyebrow mb-3 text-muted-foreground">
                      Co-mentioned in 7-day coverage
                    </h3>
                    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {coMentioned.map((other) => (
                        <li key={other.slug}>
                          <Link
                            to="/entities/$slug"
                            params={{ slug: other.slug }}
                            className="flex items-center justify-between gap-3 rounded-md border bg-card p-3.5 text-sm transition-colors hover:border-foreground"
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <EntityAvatar entity={other} size="sm" />
                              <span className="truncate font-medium">{other.name}</span>
                            </span>
                            <span className="num text-xs font-semibold text-signal">
                              Hive {other.hive}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h3 className="eyebrow mb-3 text-muted-foreground">{entity.arena} peers</h3>
                  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {arenaPeers.map((other) => (
                      <li key={other.slug}>
                        <Link
                          to="/entities/$slug"
                          params={{ slug: other.slug }}
                          className="flex items-center justify-between gap-3 rounded-md border bg-card p-3.5 text-sm transition-colors hover:border-foreground"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <EntityAvatar entity={other} size="sm" />
                            <span className="min-w-0">
                              <span className="block truncate font-medium">{other.name}</span>
                              <span className="block truncate text-xs text-muted-foreground">
                                {other.role}
                              </span>
                            </span>
                          </span>
                          <span className="num shrink-0 text-xs font-semibold text-signal">
                            {other.hive}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            );
          })()}

        {tab === "sources" && (
          <section className="max-w-3xl">
            <h2 className="font-display text-3xl">Sources and methodology</h2>
            <p className="mb-6 text-sm text-muted-foreground">
              {snapshotLabel}.{" "}
              <Link to="/methodology" className="underline underline-offset-4">
                How we calculate Hive scores
              </Link>
              .
            </p>
            <ul className="divide-y rounded-md border bg-card">
              {entity.drivers.map((d, idx) => (
                <li
                  key={`${d.url}-${idx}`}
                  className="flex items-center justify-between gap-4 p-4 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <SourceLogo source={d.source} url={d.url} size="md" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{d.title}</p>
                      <p className="eyebrow mt-1 text-muted-foreground">
                        {d.source} · {d.pillar}
                      </p>
                    </div>
                  </div>
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-signal hover:underline"
                  >
                    Read <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
              <li className="p-4 text-sm">
                <p className="font-medium">Hive attention telemetry</p>
                <p className="eyebrow mt-1 text-muted-foreground">
                  Google News · YouTube · Wikipedia · Google Search · Hacker News
                </p>
              </li>
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
