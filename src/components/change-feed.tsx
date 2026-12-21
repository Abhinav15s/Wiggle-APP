import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { formatDay, type ChangeEvent } from "@/data/wiggle";
import { useWiggleData } from "@/lib/wiggle-data";
import { Delta, EntityAvatar, KindBadge } from "@/components/entity-bits";
import { SourceLogo } from "@/components/source-logo";

export function ChangeFeed({
  items,
  showEntity = true,
}: {
  items: ChangeEvent[];
  showEntity?: boolean;
}) {
  const { getEntity } = useWiggleData();

  if (items.length === 0) {
    return (
      <p className="rounded-md border border-dashed p-6 text-sm text-muted-foreground">
        No recent 7-day coverage drivers recorded yet.
      </p>
    );
  }
  return (
    <ol className="divide-y rounded-md border bg-card">
      {items.map((e) => {
        const entity = getEntity(e.entity);
        return (
          <li key={e.id} className="grid gap-3 p-4 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:gap-5">
            <div className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
              <span className="num text-xs text-muted-foreground">{formatDay(e.date)}</span>
              <KindBadge kind={e.kind} />
            </div>
            <div className="min-w-0">
              <h3 className="font-medium leading-snug">
                {e.url ? (
                  <a
                    href={e.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-baseline gap-1 hover:underline hover:underline-offset-4"
                  >
                    <span>{e.title}</span>
                    <ArrowUpRight className="size-3.5 shrink-0 text-signal" aria-hidden="true" />
                  </a>
                ) : (
                  e.title
                )}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">{e.detail}</p>
              <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                <SourceLogo source={e.source} url={e.url} />
                <span className="font-medium text-foreground/80">{e.source}</span>
              </p>
            </div>
            <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:justify-between">
              {showEntity && entity && (
                <Link
                  to="/entities/$slug"
                  params={{ slug: entity.slug }}
                  className="inline-flex items-center gap-2 text-sm hover:underline hover:underline-offset-4"
                >
                  <EntityAvatar entity={entity} size="sm" />
                  <span className="truncate">{entity.name}</span>
                </Link>
              )}
              {e.delta !== null && <Delta value={e.delta} suffix=" Hive" />}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
