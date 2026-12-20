import React from "react";

const METRICS = [
  {
    name: "Hive score",
    what: "Weighted composite of public internet attention for one entity right now, from 0 to 100. 80+ is Surging, 60+ Hot, 40+ Active, below 40 Quiet.",
    example: "Hive 85/100",
  },
  {
    name: "Attention Share",
    what: "Fixed-universe share of tracked attention, both within an arena (e.g. Tech & AI) and across all tracked entities. Shares sum to 100%.",
    example: "7.0% of Tech & AI",
  },
  {
    name: "7-day change",
    what: "How many Hive points an entity has gained or lost compared with 7 days ago.",
    example: "+14 Hive pts · 7d",
  },
];

const PILLARS = [
  {
    name: "News coverage",
    weight: "30.4%",
    source: "Google News RSS",
    detail:
      "24h and 7d article volume weighted by publisher authority, relevance, and headline deduplication.",
  },
  {
    name: "YouTube",
    weight: "25.0%",
    source: "YouTube Search (7d)",
    detail:
      "Weekly video views, unique creators, verified channels, and long-form vs. short-form duration.",
  },
  {
    name: "Wikipedia",
    weight: "21.4%",
    source: "Wikimedia REST API",
    detail:
      "Daily human pageviews (bots excluded), comparing 3-day velocity against the 30-day baseline.",
  },
  {
    name: "Search interest",
    weight: "12.5%",
    source: "Google Suggest & Trends",
    detail: "Query autocomplete breadth, live-intent modifiers, and Google Daily Trends matches.",
  },
  {
    name: "Discussion",
    weight: "10.7%",
    source: "Hacker News Algolia (7d)",
    detail: "Story volume, points, comment depth, and unique authors across 7-day discussions.",
  },
];

export default function MethodologyContent({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "space-y-6" : "space-y-12"}>
      {/* 1. What the numbers mean */}
      <section className="space-y-4">
        <h2 className="font-display text-3xl text-foreground">What the numbers mean</h2>
        <div className="overflow-x-auto rounded-md border bg-card">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="eyebrow border-b text-left text-muted-foreground">
                <th className="px-4 py-3 font-normal">Metric</th>
                <th className="px-4 py-3 font-normal">What it measures</th>
                <th className="px-4 py-3 font-normal">Example</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {METRICS.map((m) => (
                <tr key={m.name}>
                  <td className="px-4 py-3 font-medium text-foreground">{m.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{m.what}</td>
                  <td className="num px-4 py-3 text-foreground whitespace-nowrap">{m.example}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          <strong className="text-foreground">What the denominator is:</strong> Attention Share is
          computed server-side against the fixed active entity registry—both across all tracked
          entities and within each arena—so percentages never shift when you search or sort. Ties
          break deterministically by Hive score, then 7-day change, then alphabetically by entity
          name.
        </p>
      </section>

      {/* 2. Sources & Pillars */}
      <section id="sources" className="space-y-4 scroll-mt-24">
        <div>
          <h2 className="font-display text-3xl text-foreground">The five attention pillars</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Normalized weights sum to 100.0%. When a pillar is unavailable for an entity, its weight
            is redistributed proportionally across active pillars.
          </p>
        </div>
        <ul className="grid gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-2 lg:grid-cols-5">
          {PILLARS.map((p) => (
            <li key={p.name} className="bg-card p-4 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-medium text-foreground">{p.name}</p>
                <span className="num text-xs font-medium text-signal">{p.weight}</span>
              </div>
              <p className="eyebrow text-muted-foreground">{p.source}</p>
              <p className="text-xs text-muted-foreground leading-relaxed pt-1">{p.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. Update cadence & history */}
      <section className="space-y-3">
        <h2 className="font-display text-3xl text-foreground">Update cadence &amp; history</h2>
        <div className="rounded-md border bg-card p-5 text-sm text-muted-foreground space-y-2.5 leading-relaxed">
          <p>
            <strong className="text-foreground">Snapshot cadence:</strong> Automated background
            snapshots run every <strong className="text-foreground">4 hours</strong> to record Hive
            scores, pillar breakdowns, and fixed-universe attention shares.
          </p>
          <p>
            <strong className="text-foreground">Measured vs. modelled history:</strong> Scheduled
            snapshot collection began in December 2026. Until an entity accumulates at least 7 days
            of stored snapshots, its trendline is visibly labelled{" "}
            <strong className="text-foreground">Modelled history</strong> (back-filled from 30-day
            Wikipedia readership and recent news coverage).
          </p>
        </div>
      </section>

      {/* 4. Limitations */}
      <section className="space-y-3">
        <h2 className="font-display text-3xl text-foreground">Known limitations</h2>
        <ul className="divide-y rounded-md border bg-card text-sm text-muted-foreground">
          <li className="p-4 leading-relaxed">
            <strong className="text-foreground">No X (Twitter), TikTok, or Instagram yet:</strong>{" "}
            Short-form social and real-time X posts are not yet indexed; attention reflects open web
            news, YouTube, Wikipedia, Google search signals, and Hacker News.
          </li>
          <li className="p-4 leading-relaxed">
            <strong className="text-foreground">Tech-skewed discussion signal:</strong> The
            discussion pillar reads Hacker News, which over-indexes technology and startup topics
            relative to mainstream entertainment or politics.
          </li>
          <li className="p-4 leading-relaxed">
            <strong className="text-foreground">Automated relevance filtering:</strong>{" "}
            Deterministic disambiguation and spam-suppression rules run on headlines and titles,
            which can occasionally filter ambiguous phrasing.
          </li>
        </ul>
      </section>
    </div>
  );
}
