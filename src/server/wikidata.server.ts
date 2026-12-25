import type { WikidataProfile } from "@/data/wiggle";

const WIKIDATA_API = "https://www.wikidata.org/w/api.php";
const USER_AGENT = "WiggleRoom/2.0 (https://wiggleroom.app; attention-index)";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const VERIFIED_QID_BY_SLUG: Record<string, string> = {
  nvidia: "Q182477",
  openai: "Q116879282",
  anthropic: "Q116758847",
  "cognition-ai": "Q124982564",
  cursor: "Q125458643",
  tesla: "Q478214",
  spacex: "Q193701",
  apple: "Q312",
  microsoft: "Q2283",
  google: "Q95",
  alphabet: "Q20800404",
  meta: "Q355",
  amazon: "Q3884",
  bitcoin: "Q131723",
  ethereum: "Q16783523",
  solana: "Q108695872",
  "federal-reserve": "Q53536",
  "elon-musk": "Q317521",
  "sam-altman": "Q7407093",
  "jensen-huang": "Q305177",
  "dario-amodei": "Q103335665",
  "jerome-powell": "Q6182718",
  "christine-lagarde": "Q484605",
  "donald-trump": "Q22686",
  "keir-starmer": "Q6383803",
  "volodymyr-zelenskyy": "Q3874799",
  "vitalik-buterin": "Q16197959",
  "taylor-swift": "Q26876",
  druski: "Q108414502",
  stripe: "Q6474931",
  palantir: "Q7126761",
  amd: "Q128896",
  intel: "Q248",
  netflix: "Q907311",
};

type CacheEntry = { timestamp: number; profile: WikidataProfile | null };
const profileCache = new Map<string, CacheEntry>();

type ClaimSnak = {
  rank?: "preferred" | "normal" | "deprecated";
  qualifiers?: Record<string, unknown>;
  mainsnak?: {
    datavalue?: {
      type?: string;
      value?: unknown;
    };
  };
};

function rankClaims(list: ClaimSnak[] | undefined): ClaimSnak[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item?.rank !== "deprecated")
    .sort((a, b) => {
      const rankScore = (c: ClaimSnak) => (c.rank === "preferred" ? 0 : 1);
      const endedScore = (c: ClaimSnak) => (c.qualifiers?.["P582"] ? 1 : 0);
      return rankScore(a) - rankScore(b) || endedScore(a) - endedScore(b);
    });
}

type WikidataEntityRaw = {
  id?: string;
  missing?: string;
  labels?: Record<string, { value?: string }>;
  descriptions?: Record<string, { value?: string }>;
  claims?: Record<string, ClaimSnak[]>;
  sitelinks?: Record<string, { title?: string }>;
};

function firstStringClaim(
  claims: Record<string, ClaimSnak[]> | undefined,
  prop: string,
): string | undefined {
  const list = claims?.[prop];
  if (!Array.isArray(list) || list.length === 0) return undefined;
  const val = list[0]?.mainsnak?.datavalue?.value;
  return typeof val === "string" && val.trim() ? val.trim() : undefined;
}

function firstTimeClaim(
  claims: Record<string, ClaimSnak[]> | undefined,
  prop: string,
): string | undefined {
  const list = claims?.[prop];
  if (!Array.isArray(list) || list.length === 0) return undefined;
  const val = list[0]?.mainsnak?.datavalue?.value as
    { time?: string; precision?: number } | undefined;
  const raw = val?.time;
  if (!raw) return undefined;
  const match = raw.match(/^[+-]?(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return undefined;
  const [, year, month, day] = match;
  if (val.precision === 9 || month === "00") return year;
  if (val.precision === 10 || day === "00") return `${year}-${month}`;
  return `${year}-${month}-${day}`;
}

function entityIdClaims(
  claims: Record<string, ClaimSnak[]> | undefined,
  prop: string,
  limit = 3,
): string[] {
  const list = rankClaims(claims?.[prop]);
  const ids: string[] = [];
  for (const item of list) {
    const val = item?.mainsnak?.datavalue?.value as { id?: string } | undefined;
    if (val?.id && /^Q\d+$/.test(val.id) && !ids.includes(val.id)) {
      ids.push(val.id);
      if (ids.length >= limit) break;
    }
  }
  return ids;
}

async function fetchWikidataJson(
  params: Record<string, string>,
): Promise<{ entities?: Record<string, WikidataEntityRaw> } | null> {
  const url = new URL(WIKIDATA_API);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  url.searchParams.set("format", "json");
  const res = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
      "User-Agent": USER_AGENT,
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  return (await res.json()) as { entities?: Record<string, WikidataEntityRaw> };
}

function extractWikipediaTitle(wikipedia?: string | null): string | null {
  if (!wikipedia) return null;
  const trimmed = wikipedia.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/wiki\/([^?#]+)/);
  if (match?.[1]) return decodeURIComponent(match[1]).replace(/_/g, " ");
  return trimmed.replace(/_/g, " ");
}

export async function fetchWikidataProfile(input: {
  qid?: string | null;
  slug?: string | null;
  wikipedia?: string | null;
}): Promise<WikidataProfile | null> {
  const rawQid = input.qid?.trim().toUpperCase();
  const slugKey = input.slug?.trim().toLowerCase() || "";
  const resolvedQid =
    (rawQid && /^Q\d+$/.test(rawQid) ? rawQid : null) ||
    (slugKey ? VERIFIED_QID_BY_SLUG[slugKey] || null : null);
  const wikiTitle = extractWikipediaTitle(input.wikipedia);

  if (!resolvedQid && !wikiTitle) return null;

  const cacheKey = resolvedQid ? `qid:${resolvedQid}` : `enwiki:${wikiTitle}`;
  const cached = profileCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.profile;
  }

  try {
    const queryParams: Record<string, string> = resolvedQid
      ? {
          action: "wbgetentities",
          ids: resolvedQid,
          props: "labels|descriptions|claims|sitelinks",
          languages: "en",
        }
      : {
          action: "wbgetentities",
          sites: "enwiki",
          titles: wikiTitle!,
          props: "labels|descriptions|claims|sitelinks",
          languages: "en",
        };

    const data = await fetchWikidataJson(queryParams);
    const entitiesObj = data?.entities;
    if (!entitiesObj) return null;

    const entity = Object.values(entitiesObj).find(
      (e) => e && !("missing" in e) && e.id && /^Q\d+$/.test(e.id),
    );
    if (!entity || !entity.id) {
      profileCache.set(cacheKey, { timestamp: Date.now(), profile: null });
      return null;
    }

    const claims = entity.claims;
    const hqIds = entityIdClaims(claims, "P159", 1);
    const countryIds = entityIdClaims(claims, "P17", 3);
    const citizenshipIds = entityIdClaims(claims, "P27", 2);
    const ceoIds = entityIdClaims(claims, "P169", 1);
    const founderIds = entityIdClaims(claims, "P112", 2);
    const parentIds = entityIdClaims(claims, "P749", 1);
    const industryIds = entityIdClaims(claims, "P452", 2);
    const subsidiaryIds = entityIdClaims(claims, "P355", 2);
    const occupationIds = entityIdClaims(claims, "P106", 2);

    const refIds = Array.from(
      new Set([
        ...hqIds,
        ...countryIds,
        ...citizenshipIds,
        ...ceoIds,
        ...founderIds,
        ...parentIds,
        ...industryIds,
        ...subsidiaryIds,
        ...occupationIds,
      ]),
    );

    const labelMap = new Map<string, string>();
    if (refIds.length > 0) {
      const refData = await fetchWikidataJson({
        action: "wbgetentities",
        ids: refIds.slice(0, 50).join("|"),
        props: "labels",
        languages: "en",
      });
      for (const [id, item] of Object.entries(refData?.entities || {})) {
        const lbl = item?.labels?.["en"]?.value;
        if (lbl) labelMap.set(id, lbl);
      }
    }

    const joinLabels = (ids: string[]) => {
      const names = ids.map((id) => labelMap.get(id)).filter((v): v is string => Boolean(v));
      return names.length > 0 ? names.join(", ") : undefined;
    };

    const relatedEntities: Array<{ qid: string; label: string; relation: string }> = [];
    const pushRel = (ids: string[], relation: string) => {
      for (const id of ids) {
        const lbl = labelMap.get(id);
        if (lbl && !relatedEntities.some((r) => r.qid === id)) {
          relatedEntities.push({ qid: id, label: lbl, relation });
        }
      }
    };
    pushRel(ceoIds, "CEO");
    pushRel(founderIds, "Founder");
    pushRel(parentIds, "Parent");
    pushRel(subsidiaryIds, "Subsidiary");

    const profile: WikidataProfile = {
      qid: entity.id,
      label: entity.labels?.["en"]?.value,
      description: entity.descriptions?.["en"]?.value,
      officialWebsite: firstStringClaim(claims, "P856"),
      inception: firstTimeClaim(claims, "P571") || firstTimeClaim(claims, "P569"),
      headquarters: joinLabels(hqIds),
      country: joinLabels(countryIds) || joinLabels(citizenshipIds),
      chiefExecutive: joinLabels(ceoIds),
      founder: joinLabels(founderIds),
      parentOrg: joinLabels(parentIds),
      industry: joinLabels(industryIds) || joinLabels(occupationIds),
      ticker: firstStringClaim(claims, "P249"),
      wikipediaTitle: entity.sitelinks?.["enwiki"]?.title,
      wikidataUrl: `https://www.wikidata.org/wiki/${entity.id}`,
      relatedEntities: relatedEntities.length > 0 ? relatedEntities : undefined,
      fetchedAt: new Date().toISOString(),
    };

    profileCache.set(cacheKey, { timestamp: Date.now(), profile });
    profileCache.set(`qid:${entity.id}`, { timestamp: Date.now(), profile });
    return profile;
  } catch {
    return null;
  }
}
