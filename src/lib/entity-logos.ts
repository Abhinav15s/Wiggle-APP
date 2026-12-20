import type { Entity } from "@/data/wiggle";

const DOMAIN_MAP: Array<[RegExp, string]> = [
  [/\bnvidia\b|\bnvda\b/i, "nvidia.com"],
  [/\bopenai\b|\bchatgpt\b/i, "openai.com"],
  [/\banthropic\b|\bclaude\b/i, "anthropic.com"],
  [/\bcursor\b|\banysphere\b/i, "cursor.com"],
  [/\bcognition\b|\bdevin\b/i, "cognition.ai"],
  [/\btesla\b|\btsla\b/i, "tesla.com"],
  [/\bspacex\b|\bstarship\b|\bstarlink\b/i, "spacex.com"],
  [/\bapple\b|\baapl\b/i, "apple.com"],
  [/\bmicrosoft\b|\bmsft\b/i, "microsoft.com"],
  [/\bgoogle\b|\balphabet\b|\bdeepmind\b|\bgoogl\b/i, "google.com"],
  [/\bmeta\b|\bfacebook\b|\binstagram\b|\bthreads\b/i, "meta.com"],
  [/\bamazon\b|\baws\b|\bamzn\b/i, "amazon.com"],
  [/\bstripe\b/i, "stripe.com"],
  [/\bperplexity\b/i, "perplexity.ai"],
  [/\bmistral\b/i, "mistral.ai"],
  [/\bxai\b|\bgrok\b/i, "x.ai"],
  [/\bdeepseek\b/i, "deepseek.com"],
  [/\bhugging\s*face\b/i, "huggingface.co"],
  [/\bdatabricks\b/i, "databricks.com"],
  [/\bscale\s*ai\b/i, "scale.com"],
  [/\bpalantir\b|\bpltr\b/i, "palantir.com"],
  [/\bamd\b/i, "amd.com"],
  [/\btsmc\b/i, "tsmc.com"],
  [/\barm\s+holdings\b|\barm\b/i, "arm.com"],
  [/\bintel\b|\bintc\b/i, "intel.com"],
  [/\bbroadcom\b|\bavgo\b/i, "broadcom.com"],
  [/\bnetflix\b|\bnflx\b/i, "netflix.com"],
  [/\buber\b/i, "uber.com"],
  [/\bairbnb\b/i, "airbnb.com"],
  [/\bshopify\b/i, "shopify.com"],
  [/\bcloudflare\b/i, "cloudflare.com"],
  [/\bvercel\b/i, "vercel.com"],
  [/\bgithub\b/i, "github.com"],
  [/\breddit\b/i, "reddit.com"],
  [/\btiktok\b|\bbytedance\b/i, "tiktok.com"],
  [/\byoutube\b/i, "youtube.com"],
  [/\bspotify\b/i, "spotify.com"],
  [/\brabbit\b/i, "rabbit.tech"],
  [/\bfigma\b/i, "figma.com"],
  [/\blinear\b/i, "linear.app"],
  [/\bnotion\b/i, "notion.so"],
  [/\bcoinbase\b|\bcoin\b/i, "coinbase.com"],
  [/\brobinhood\b|\bhood\b/i, "robinhood.com"],
  [/\bblackrock\b/i, "blackrock.com"],
  [/\bgoldman\b/i, "goldmansachs.com"],
  [/\bjpmorgan\b|\bjp\s*morgan\b/i, "jpmorganchase.com"],
  [/\bberkshire\b/i, "berkshirehathaway.com"],
  [/\bbitcoin\b|\bbtc\b/i, "bitcoin.org"],
  [/\bethereum\b|\beth\b/i, "ethereum.org"],
  [/\bsolana\b|\bsol\b/i, "solana.com"],
  [/\bripple\b|\bxrp\b/i, "ripple.com"],
  [/\bcardano\b|\bada\b/i, "cardano.org"],
  [/\bchainlink\b|\blink\b/i, "chain.link"],
  [/\buniswap\b/i, "uniswap.org"],
  [/\baave\b/i, "aave.com"],
  [/\btether\b|\busdt\b/i, "tether.to"],
  [/\bcircle\b|\busdc\b/i, "circle.com"],
  [/\bpolymarket\b/i, "polymarket.com"],
  [/\bkalshi\b/i, "kalshi.com"],
  [/\bbinance\b|\bbnb\b/i, "binance.com"],
  [/\bdogecoin\b|\bdoge\b/i, "dogecoin.com"],
  [/\bsui\b/i, "sui.io"],
  [/\bavalanche\b|\bavax\b/i, "avax.network"],
  [/\bfederal\s*reserve\b|\bthe\s*fed\b|\bfomc\b/i, "federalreserve.gov"],
  [/\bimf\b|\binternational\s*monetary\s*fund\b/i, "imf.org"],
  [/\bsec\b|\bsecurities\s*and\s*exchange\b/i, "sec.gov"],
  [/\bnyse\b|\bnew\s*york\s*stock\s*exchange\b/i, "nyse.com"],
  [/\bnasdaq\b/i, "nasdaq.com"],
  [/\bbank\s*of\s*england\b/i, "bankofengland.co.uk"],
  [/\becb\b|\beuropean\s*central\s*bank\b/i, "ecb.europa.eu"],
  [/\bwhite\s*house\b/i, "whitehouse.gov"],
  [/\bsupreme\s*court\b/i, "supremecourt.gov"],
  [/\bpentagon\b|\bdepartment\s*of\s*defense\b/i, "defense.gov"],
  [/\bnato\b/i, "nato.int"],
  [/\bunited\s*nations\b/i, "un.org"],
  [/\bworld\s*health\s*organization\b/i, "who.int"],
  [/\bbbc\b/i, "bbc.com"],
  [/\bnew\s*york\s*times\b|\bnytimes\b/i, "nytimes.com"],
  [/\bbloomberg\b/i, "bloomberg.com"],
  [/\breuters\b/i, "reuters.com"],
  [/\bwall\s*street\s*journal\b|\bwsj\b/i, "wsj.com"],
  [/\bdisney\b/i, "disney.com"],
  [/\bnba\b/i, "nba.com"],
  [/\bnfl\b/i, "nfl.com"],
  [/\bfifa\b/i, "fifa.com"],
  [/\bufc\b/i, "ufc.com"],
];

const wikiCache = new Map<string, string | null>();
const inflight = new Map<string, Promise<string | null>>();

function getDomainForEntity(
  entity: Pick<Entity, "name" | "slug" | "type" | "aliases">,
): string | null {
  if (entity.type === "Person") return null;
  const haystacks = [entity.name, entity.slug, ...(entity.aliases ?? [])].filter(Boolean);
  for (const text of haystacks) {
    for (const [pattern, domain] of DOMAIN_MAP) {
      if (pattern.test(text)) return domain;
    }
  }
  return null;
}

function getWikipediaSlug(
  entity: Pick<Entity, "wikipediaArticle" | "wikipediaUrl" | "name">,
): string | null {
  if (entity.wikipediaArticle) return entity.wikipediaArticle;
  if (entity.wikipediaUrl) {
    const match = entity.wikipediaUrl.match(/\/wiki\/([^?#]+)/);
    if (match?.[1]) return decodeURIComponent(match[1]);
  }
  return entity.name ? entity.name.replace(/\s+/g, "_") : null;
}

export function getSyncEntityLogoUrl(
  entity: Pick<
    Entity,
    "id" | "name" | "slug" | "type" | "aliases" | "wikipediaArticle" | "wikipediaUrl"
  >,
): string | null {
  const domain = getDomainForEntity(entity);
  if (domain) {
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
  }

  const slug = getWikipediaSlug(entity);
  if (!slug) return null;
  const cacheKey = `${entity.type}:${slug}`;
  if (wikiCache.has(cacheKey)) return wikiCache.get(cacheKey) ?? null;

  if (typeof window !== "undefined" && window.sessionStorage) {
    try {
      const stored = window.sessionStorage.getItem(`wr_entity_logo_v1_${cacheKey}`);
      if (stored) {
        wikiCache.set(cacheKey, stored);
        return stored;
      }
    } catch {
      // ignore storage access errors
    }
  }

  return null;
}

export async function resolveEntityLogoUrl(
  entity: Pick<
    Entity,
    "id" | "name" | "slug" | "type" | "aliases" | "wikipediaArticle" | "wikipediaUrl"
  >,
): Promise<string | null> {
  const sync = getSyncEntityLogoUrl(entity);
  if (sync) return sync;

  const slug = getWikipediaSlug(entity);
  if (!slug) return null;

  const cacheKey = `${entity.type}:${slug}`;
  if (wikiCache.has(cacheKey)) return wikiCache.get(cacheKey) ?? null;
  const pending = inflight.get(cacheKey);
  if (pending) return pending;

  const request = (async () => {
    try {
      const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(slug)}`,
        { headers: { Accept: "application/json" } },
      );
      if (!res.ok) {
        wikiCache.set(cacheKey, null);
        return null;
      }
      const data = (await res.json()) as {
        thumbnail?: { source?: string };
        originalimage?: { source?: string };
      };
      const url =
        entity.type === "Person"
          ? data.thumbnail?.source || data.originalimage?.source || null
          : data.originalimage?.source || data.thumbnail?.source || null;

      // For people, avoid SVG icons; for organisations, SVGs are often official logos
      if (url && !(entity.type === "Person" && url.toLowerCase().includes(".svg"))) {
        wikiCache.set(cacheKey, url);
        if (typeof window !== "undefined" && window.sessionStorage) {
          try {
            window.sessionStorage.setItem(`wr_entity_logo_v1_${cacheKey}`, url);
          } catch {
            // ignore storage quota errors
          }
        }
        return url;
      }
      wikiCache.set(cacheKey, null);
      return null;
    } catch {
      wikiCache.set(cacheKey, null);
      return null;
    } finally {
      inflight.delete(cacheKey);
    }
  })();

  inflight.set(cacheKey, request);
  return request;
}
