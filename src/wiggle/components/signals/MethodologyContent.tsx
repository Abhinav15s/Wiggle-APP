import React from "react";
import { Activity, Clock, Database, Layers, PieChart, AlertTriangle } from "lucide-react";

const PILLARS = [
  {
    name: "News coverage",
    weight: "34%",
    source: "Google News RSS",
    detail:
      "Scores 24h and 7d article volume weighted by publisher authority, contextual relevance, headline deduplication, and spam filtering.",
  },
  {
    name: "YouTube",
    weight: "28%",
    source: "YouTube Search (7d)",
    detail:
      "Measures weekly video views, unique creators, verified channels, and long-form vs. short-form duration quality.",
  },
  {
    name: "Wikipedia readership",
    weight: "24%",
    source: "Wikimedia REST API",
    detail:
      "Tracks daily human pageviews (all-access/user, bots excluded) and compares 3-day velocity against the 30-day baseline.",
  },
  {
    name: "Search interest",
    weight: "14%",
    source: "Google Suggest & Trends",
    detail:
      "Measures query autocomplete breadth, live-intent modifiers, and matches against Google Daily Trends.",
  },
  {
    name: "Discussion",
    weight: "12%",
    source: "Hacker News Algolia (7d)",
    detail:
      "Captures story volume, points, comment depth, and unique authors across 7-day developer and tech discussions.",
  },
];

export default function MethodologyContent({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "space-y-6" : "space-y-8"}>
      {/* 1. Hive Score & Share */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="rounded-lg border border-signal-attention/25 bg-card/60 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-signal-attention font-semibold text-xs">
              <Activity className="size-4" />
              <span>Hive Index</span>
            </div>
            <span className="font-mono text-xs font-semibold text-signal-attention">0 – 100</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            A weighted composite of live attention across five public channels. When a pillar is
            unavailable for an entity, its weight is redistributed proportionally across active
            pillars.
          </p>
        </div>

        <div className="rounded-lg border border-primary/25 bg-card/60 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-primary font-semibold text-xs">
              <PieChart className="size-4" />
              <span>Mindshare Share (%)</span>
            </div>
            <span className="font-mono text-xs font-semibold text-primary">Sums to 100%</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Computed server-side against the fixed active entity registry—both within an entity’s
            arena (e.g. Tech &amp; AI) and across all tracked entities—so share % never shifts based
            on client filters. Ties break deterministically by Hive score, then 7-day delta, then
            alphabetically by entity name.
          </p>
        </div>
      </section>

      {/* 2. Pillars & Weights */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <Layers className="size-4 text-signal-attention" />
          <h3>Attention Pillars &amp; High-Level Weights</h3>
        </div>
        <div className="divide-y divide-border/60 rounded-lg border border-border/75 bg-card/45">
          {PILLARS.map((pillar) => (
            <div
              key={pillar.name}
              className="p-3.5 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4"
            >
              <div className="sm:w-44 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">{pillar.name}</span>
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                    {pillar.weight}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">{pillar.source}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{pillar.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Inclusion Criteria */}
      <section className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <Database className="size-4 text-primary" />
          <h3>Tracked-Set Inclusion Criteria</h3>
        </div>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-muted-foreground leading-relaxed">
          <li>
            Each tracked subject is a canonical real-world entity (company, person, asset, topic,
            or event) stored in our entity registry—duplicates are merged into aliases rather than
            splitting mindshare.
          </li>
          <li>
            Entities must have a disambiguated Wikipedia article and alias context so provider
            queries stay on-topic.
          </li>
          <li>
            Dedicated public arenas require at least <strong>8 active entities</strong> before
            appearing as a standalone category leaderboard; smaller categories are grouped in the
            overall index.
          </li>
        </ul>
      </section>

      {/* 4. Cadence & History Start Date */}
      <section className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <Clock className="size-4 text-signal-positive" />
          <h3>Update Cadence &amp; History Start Date</h3>
        </div>
        <div className="rounded-lg border border-border/75 bg-card/45 p-3.5 text-xs text-muted-foreground space-y-2 leading-relaxed">
          <p>
            <strong className="text-foreground">Snapshot cadence:</strong> Scheduled background
            snapshots run every <strong>4 hours</strong> via{" "}
            <code className="font-mono text-[11px]">/api/internal/hive-snapshot-cron</code> and
            persist Hive scores, pillar scores, and fixed-universe shares to{" "}
            <code className="font-mono text-[11px]">hive_snapshots</code>.
          </p>
          <p>
            <strong className="text-foreground">History start date:</strong> Scheduled snapshot
            collection began in <strong>December 2026</strong>. Until an entity accumulates at
            least 7 days of stored snapshots, its trendline is explicitly labelled{" "}
            <strong className="text-foreground">Modelled history</strong> (back-filled from
            30-day Wikipedia readership and recent news coverage).
          </p>
        </div>
      </section>

      {/* 5. Known Limitations */}
      <section className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <AlertTriangle className="size-4 text-signal-attention" />
          <h3>Limitations &amp; Source Coverage</h3>
        </div>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-muted-foreground leading-relaxed">
          <li>
            <strong className="text-foreground">No X (Twitter), TikTok, or Instagram yet:</strong>{" "}
            Short-form social and real-time X discourse are not yet indexed; mindshare currently
            reflects open web news, YouTube, Wikipedia, Google search signals, and Hacker News.
          </li>
          <li>
            <strong className="text-foreground">Tech-skewed discussion signal:</strong> The
            discussion pillar reads Hacker News, which over-indexes technology and startup topics
            relative to mainstream entertainment or politics.
          </li>
          <li>
            <strong className="text-foreground">Automated filtering:</strong> Relevance and
            spam-suppression heuristics run deterministically on headlines and titles, which can
            occasionally filter ambiguous phrasing.
          </li>
        </ul>
      </section>
    </div>
  );
}
