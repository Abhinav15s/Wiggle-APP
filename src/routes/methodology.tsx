import { createFileRoute } from "@tanstack/react-router";
import { PILLAR_LABELS } from "@/data/wiggle";
import { useWiggleData } from "@/lib/wiggle-data";
import { PageHeading, StatusBadge } from "@/components/entity-bits";

export const Route = createFileRoute("/methodology")({
  head: () => ({
    meta: [
      { title: "Sources and Methodology — Wiggle Room" },
      {
        name: "description",
        content:
          "How Wiggle Room measures attention, what the Hive score means, and how live sources are weighted.",
      },
      { property: "og:title", content: "Sources and Methodology — Wiggle Room" },
      {
        property: "og:description",
        content:
          "How Wiggle Room measures attention, what the Hive score means, and how live sources are weighted.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Methodology,
});

const METRICS = [
  {
    name: "Hive Score",
    what: "Absolute online attention for one person or organisation right now, from 0 to 100. 80+ is Surging, 60+ Hot, 40+ Steady, below 40 Quiet.",
    example: "85 / 100 · +14 pts · 7d",
  },
  {
    name: "Attention Share",
    what: "Percentage of tracked attention within the entity's arena, computed server-side against the full fixed arena list so all entities in an arena sum to 100%. Hive Score and Attention Share can move in opposite directions — an entity's Hive Score can rise while its Attention Share falls if rival entities in the same arena grew faster. 7-day share change is measured in percentage points (pp).",
    example: "31.4% of Tech & AI · -0.8 pp · 7d",
  },
];

const STATUSES = [
  {
    status: "Verified" as const,
    text: "Measured directly from Wikimedia pageviews, YouTube Search, Google News RSS, Google Trends, and Hacker News.",
  },
  {
    status: "Reported" as const,
    text: "Linked directly to primary publisher headlines and creator videos in the 7-day driver feed.",
  },
  {
    status: "Inferred" as const,
    text: "Modelled 30-day trendline back-filled from Wikipedia readership and news volume until stored 4-hour snapshots accumulate.",
  },
];

function Methodology() {
  const { entities, snapshotLabel } = useWiggleData();

  return (
    <>
      <PageHeading
        eyebrow="Trust"
        title="Sources and methodology"
        intro="No number should need guessing. Here is what each measure means and how each signal earns its place."
      />
      <div className="mx-auto max-w-4xl space-y-12 px-4 pt-10 sm:px-6">
        <section>
          <h2 className="mb-4 font-display text-3xl">What the numbers mean</h2>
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
                    <td className="px-4 py-3 font-medium">{m.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{m.what}</td>
                    <td className="num px-4 py-3">{m.example}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            The active registry tracks {entities.length} entities. Snapshots run every 4 hours;{" "}
            {snapshotLabel}.
          </p>
        </section>
        <section>
          <h2 className="mb-4 font-display text-3xl">The five attention pillars</h2>
          <ul className="grid gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-5">
            {PILLAR_LABELS.map((p) => (
              <li key={p.key} className="bg-card p-4">
                <p className="font-medium">{p.label}</p>
                <p className="mt-1 text-xs text-muted-foreground">{p.note}</p>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-4 font-display text-3xl">How data is labelled</h2>
          <ul className="divide-y rounded-md border bg-card">
            {STATUSES.map((s) => (
              <li key={s.status} className="flex items-center gap-4 p-4 text-sm">
                <span className="w-24 shrink-0">
                  <StatusBadge status={s.status} />
                </span>
                {s.text}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
