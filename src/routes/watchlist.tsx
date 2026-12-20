import { createFileRoute, Link } from "@tanstack/react-router";
import { useWiggleData } from "@/lib/wiggle-data";
import {
  ArenaTag,
  Delta,
  EntityLink,
  PageHeading,
  Sparkline,
  WatchButton,
} from "@/components/entity-bits";
import { ChangeFeed } from "@/components/change-feed";
import { useWatchlist } from "@/lib/watchlist";

export const Route = createFileRoute("/watchlist")({
  head: () => ({
    meta: [
      { title: "Your Watchlist — Wiggle Room" },
      {
        name: "description",
        content:
          "Follow people and organisations and see their live Hive attention changes in one feed.",
      },
      { property: "og:title", content: "Your Watchlist — Wiggle Room" },
      {
        property: "og:description",
        content:
          "Follow people and organisations and see their live Hive attention changes in one feed.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Watchlist,
});

function Watchlist() {
  const { slugs } = useWatchlist();
  const { entities, events } = useWiggleData();
  const followed = entities.filter((e) => slugs.includes(e.slug));
  const feed = events.filter((e) => slugs.includes(e.entity));
  const suggestions = [...entities].sort((a, b) => b.delta7d - a.delta7d).slice(0, 4);

  return (
    <>
      <PageHeading
        eyebrow="Your research"
        title="Watchlist"
        intro="Follow the people and organisations you care about and see everything that changes for them in one place."
      />
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        {followed.length === 0 ? (
          <div className="rounded-md border border-dashed p-8">
            <h2 className="font-display text-3xl">You're not following anyone yet</h2>
            <p className="mt-2 text-muted-foreground">
              Start with this week's fastest risers, or{" "}
              <Link to="/entities" className="underline underline-offset-4">
                browse everyone
              </Link>
              .
            </p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {suggestions.map((e) => (
                <li
                  key={e.slug}
                  className="flex items-center justify-between gap-3 rounded-md border bg-card p-4"
                >
                  <EntityLink entity={e} />
                  <WatchButton slug={e.slug} name={e.name} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <section>
              <h2 className="mb-4 font-display text-3xl">
                Following{" "}
                <span className="num text-lg text-muted-foreground">{followed.length}</span>
              </h2>
              <ul className="divide-y rounded-md border bg-card">
                {followed.map((e) => (
                  <li
                    key={e.slug}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4"
                  >
                    <div className="min-w-0">
                      <EntityLink entity={e} />
                      <div className="mt-2 flex items-center gap-4 pl-13">
                        <ArenaTag arena={e.arena} />
                        <span className="num text-xs text-muted-foreground">Hive {e.hive}</span>
                        <Delta value={e.delta7d} />
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Sparkline
                        data={e.history}
                        up={e.delta7d >= 0}
                        className="hidden w-20 sm:block"
                      />
                      <WatchButton slug={e.slug} name={e.name} compact />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2 className="mb-4 font-display text-3xl">Their changes</h2>
              <ChangeFeed items={feed} />
            </section>
          </div>
        )}
      </div>
    </>
  );
}
