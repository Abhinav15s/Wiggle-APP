import { Link } from "@tanstack/react-router";
import { Wordmark } from "@/components/site-header";
import { useWiggleData } from "@/lib/wiggle-data";
import { cn } from "@/lib/utils";

export function SiteFooter() {
  const { entities, isLive, snapshotLabel } = useWiggleData();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t bg-background text-muted-foreground">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-10 py-10 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_repeat(2,minmax(0,1fr))]">
          <div className="space-y-3">
            <Link to="/" aria-label="Wiggle Room home" className="inline-block text-foreground">
              <Wordmark />
            </Link>
            <p className="max-w-md text-xs leading-relaxed">
              Public attention index tracking {entities.length} people, companies, and institutions
              across open-web news, video, readership, search, and discussion.
            </p>
            <p className="num inline-flex items-center gap-2 text-xs">
              <span
                className={cn("size-1.5 rounded-full", isLive ? "bg-up" : "bg-muted-foreground")}
              />
              <span>{isLive ? "Live index" : "Tracked index"}</span>
              <span aria-hidden="true">·</span>
              <span>{snapshotLabel}</span>
            </p>
          </div>

          <div>
            <p className="eyebrow mb-3 text-foreground">Index</p>
            <ul className="space-y-2 text-xs">
              <li>
                <Link
                  to="/"
                  className="hover:text-foreground hover:underline hover:underline-offset-4"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/pulse"
                  className="hover:text-foreground hover:underline hover:underline-offset-4"
                >
                  Pulse
                </Link>
              </li>
              <li>
                <Link
                  to="/entities"
                  className="hover:text-foreground hover:underline hover:underline-offset-4"
                >
                  Directory
                </Link>
              </li>
              <li>
                <Link
                  to="/connections"
                  className="hover:text-foreground hover:underline hover:underline-offset-4"
                >
                  Connections
                </Link>
              </li>
              <li>
                <Link
                  to="/changes"
                  className="hover:text-foreground hover:underline hover:underline-offset-4"
                >
                  Developments
                </Link>
              </li>
              <li>
                <Link
                  to="/watchlist"
                  className="hover:text-foreground hover:underline hover:underline-offset-4"
                >
                  Watchlist
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="eyebrow mb-3 text-foreground">Methodology &amp; Attribution</p>
            <ul className="space-y-2 text-xs">
              <li>
                <Link
                  to="/methodology"
                  className="hover:text-foreground hover:underline hover:underline-offset-4"
                >
                  Hive Score &amp; Attention Share
                </Link>
              </li>
              <li>
                <Link
                  to="/methodology"
                  className="hover:text-foreground hover:underline hover:underline-offset-4"
                >
                  Sources &amp; update cadence
                </Link>
              </li>
              <li className="pt-1 leading-relaxed text-muted-foreground/80">
                Identity &amp; facts via Wikidata (CC0). Summaries via Wikipedia (CC BY-SA). Market
                odds via Polymarket.
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t py-4 text-[11px] text-muted-foreground/85 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} Wiggle Room · Attention telemetry for informational use only, not investment or
            financial advice.
          </p>
          <p className="num">Google News · YouTube · Wikipedia · Search · Hacker News</p>
        </div>
      </div>
    </footer>
  );
}
