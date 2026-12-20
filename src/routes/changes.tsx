import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { EVENT_KINDS } from "@/data/wiggle";
import { useWiggleData } from "@/lib/wiggle-data";
import { PageHeading } from "@/components/entity-bits";
import { ChangeFeed } from "@/components/change-feed";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/changes")({
  validateSearch: z.object({ kind: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "What's Changing — Wiggle Room" },
      {
        name: "description",
        content: "Rising entities, attention shifts, and live 7-day coverage drivers.",
      },
      { property: "og:title", content: "What's Changing — Wiggle Room" },
      {
        property: "og:description",
        content: "Rising entities, attention shifts, and live 7-day coverage drivers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Changes,
});

function Changes() {
  const search = Route.useSearch();
  const { events } = useWiggleData();
  const kind = EVENT_KINDS.find((k) => k === search.kind);
  const list = kind ? events.filter((e) => e.kind === kind) : events;
  const chip = (on: boolean) =>
    cn(
      "shrink-0 rounded-md border px-3 py-1.5 text-sm transition-colors",
      on
        ? "border-primary bg-primary text-primary-foreground"
        : "bg-card text-muted-foreground hover:text-foreground",
    );
  return (
    <>
      <PageHeading
        eyebrow="Movers & developments"
        title="What's Changing"
        intro="A live record of 7-day attention drivers across news, video, and developer discussions. Every entry links to its source."
      />
      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
        <div className="mb-6 flex gap-1.5 overflow-x-auto">
          <Link to="/changes" search={{}} className={chip(!kind)}>
            Everything <span className="num ml-1 text-xs opacity-70">{events.length}</span>
          </Link>
          {EVENT_KINDS.map((k) => (
            <Link key={k} to="/changes" search={{ kind: k }} className={chip(kind === k)}>
              {k}{" "}
              <span className="num ml-1 text-xs opacity-70">
                {events.filter((e) => e.kind === k).length}
              </span>
            </Link>
          ))}
        </div>
        <ChangeFeed items={list} />
      </div>
    </>
  );
}
