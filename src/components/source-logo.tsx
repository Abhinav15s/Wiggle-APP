import { useEffect, useState } from "react";
import { Newspaper } from "lucide-react";
import { cn } from "@/lib/utils";

const SOURCE_DOMAINS: Array<[RegExp, string]> = [
  [/reuters/i, "reuters.com"],
  [/associated\s*press|\bap\s*news\b/i, "apnews.com"],
  [/bloomberg/i, "bloomberg.com"],
  [/financial\s*times|\bft\b/i, "ft.com"],
  [/wall\s*street\s*journal|\bwsj\b/i, "wsj.com"],
  [/new\s*york\s*times|\bnytimes\b/i, "nytimes.com"],
  [/economist/i, "economist.com"],
  [/\bbbc\b/i, "bbc.com"],
  [/\bcnbc\b/i, "cnbc.com"],
  [/washington\s*post/i, "washingtonpost.com"],
  [/guardian/i, "theguardian.com"],
  [/barron/i, "barrons.com"],
  [/forbes/i, "forbes.com"],
  [/axios/i, "axios.com"],
  [/politico/i, "politico.com"],
  [/\bnpr\b/i, "npr.org"],
  [/\bpbs\b/i, "pbs.org"],
  [/atlantic/i, "theatlantic.com"],
  [/new\s*yorker/i, "newyorker.com"],
  [/\btime\b/i, "time.com"],
  [/techcrunch/i, "techcrunch.com"],
  [/the\s*verge/i, "theverge.com"],
  [/wired/i, "wired.com"],
  [/ars\s*technica/i, "arstechnica.com"],
  [/technology\s*review/i, "technologyreview.com"],
  [/the\s*information/i, "theinformation.com"],
  [/semafor/i, "semafor.com"],
  [/404\s*media/i, "404media.co"],
  [/zdnet/i, "zdnet.com"],
  [/engadget/i, "engadget.com"],
  [/\bcnet\b/i, "cnet.com"],
  [/tom'?s\s*hardware/i, "tomshardware.com"],
  [/venturebeat/i, "venturebeat.com"],
  [/variety/i, "variety.com"],
  [/deadline/i, "deadline.com"],
  [/hollywood\s*reporter/i, "hollywoodreporter.com"],
  [/rolling\s*stone/i, "rollingstone.com"],
  [/billboard/i, "billboard.com"],
  [/pitchfork/i, "pitchfork.com"],
  [/\bespn\b/i, "espn.com"],
  [/the\s*athletic/i, "theathletic.com"],
  [/coindesk/i, "coindesk.com"],
  [/the\s*block/i, "theblock.co"],
  [/blockworks/i, "blockworks.co"],
  [/marketwatch/i, "marketwatch.com"],
  [/morningstar/i, "morningstar.com"],
  [/yahoo\s*finance/i, "finance.yahoo.com"],
  [/yahoo/i, "yahoo.com"],
  [/\bcnn\b/i, "cnn.com"],
  [/nbc\s*news/i, "nbcnews.com"],
  [/abc\s*news/i, "abcnews.go.com"],
  [/fox\s*business/i, "foxbusiness.com"],
  [/fox\s*news/i, "foxnews.com"],
  [/usa\s*today/i, "usatoday.com"],
  [/business\s*insider|\binsider\b/i, "businessinsider.com"],
  [/fortune/i, "fortune.com"],
  [/youtube/i, "youtube.com"],
  [/hacker\s*news/i, "news.ycombinator.com"],
  [/wikipedia/i, "en.wikipedia.org"],
  [/google\s*news/i, "news.google.com"],
  [/polymarket/i, "polymarket.com"],
  [/manifold/i, "manifold.markets"],
  [/seeking\s*alpha/i, "seekingalpha.com"],
  [/motley\s*fool/i, "fool.com"],
  [/investopedia/i, "investopedia.com"],
  [/decrypt/i, "decrypt.co"],
  [/cointelegraph/i, "cointelegraph.com"],
];

function resolveSourceDomain(source: string, url?: string | null): string | null {
  for (const [pattern, domain] of SOURCE_DOMAINS) {
    if (pattern.test(source)) return domain;
  }
  if (url) {
    try {
      const host = new URL(url).hostname.replace(/^www\./, "");
      if (host && host !== "news.google.com") return host;
    } catch {
      // ignore invalid URLs
    }
  }
  const clean = source.trim().toLowerCase().replace(/\s+/g, "");
  if (/^[a-z0-9-]+\.[a-z]{2,}$/.test(clean)) return clean;
  return null;
}

export function SourceLogo({
  source,
  url,
  size = "sm",
  className,
}: {
  source: string;
  url?: string | null | undefined;
  size?: "sm" | "md" | undefined;
  className?: string | undefined;
}) {
  const domain = resolveSourceDomain(source, url);
  const src = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`
    : null;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const boxSize = size === "md" ? "size-6 p-0.5" : "size-5 p-0.5";

  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-sm border border-border/70 bg-muted text-muted-foreground",
          boxSize,
          className,
        )}
      >
        <Newspaper className="size-3" />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border/80 bg-white",
        boxSize,
        className,
      )}
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className="size-full object-contain"
      />
    </span>
  );
}
