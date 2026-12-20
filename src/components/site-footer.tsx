import { Link } from "@tanstack/react-router";
import { useWiggleData } from "@/lib/wiggle-data";

export function SiteFooter() {
  const { isLive, snapshotLabel } = useWiggleData();

  return (
    <footer className="mt-20 border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:px-6 md:flex-row md:items-center md:justify-between">
        <p className="max-w-xl">
          <span className="eyebrow mr-2 rounded-sm bg-signal px-1.5 py-0.5 text-signal-foreground">
            {isLive ? "Live index" : "Tracking"}
          </span>
          Scored from public Google News, YouTube, Wikipedia readership, Google search, and Hacker
          News.
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="num text-xs">{snapshotLabel}</span>
          <Link to="/methodology" className="underline underline-offset-4 hover:text-foreground">
            Sources and methodology
          </Link>
        </div>
      </div>
    </footer>
  );
}
