import { CURATED_ENTITIES, type SeedEntity } from "@/data/entities-seed";

export const ARENAS = ["Politics", "Tech & AI", "Culture", "Economics", "Crypto"] as const;
export type Arena = (typeof ARENAS)[number];
export const ENTITY_TYPES = [
  "Person",
  "Organisation",
  "Institution",
  "Asset",
  "Topic",
  "Event",
] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];
export type Status = "Verified" | "Reported" | "Inferred";
export const REL_TYPES = ["Role", "Ownership", "Funding", "Collaboration", "Coverage"] as const;
export type RelType = (typeof REL_TYPES)[number];
export const EVENT_KINDS = ["Attention", "Connection", "Appointment", "Development"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export const UNIVERSE_LABEL = "Live tracked universe";
export const SNAPSHOT_LABEL = "Live · syncing";

export type HiveLevel = "Surging" | "Hot" | "Steady" | "Quiet";

/** Word label for a Hive score: 80+ Surging, 60+ Hot, 40+ Steady, below 40 Quiet. */
export function hiveLevel(hive: number): HiveLevel {
  if (hive >= 80) return "Surging";
  if (hive >= 60) return "Hot";
  if (hive >= 40) return "Steady";
  return "Quiet";
}

export interface Pillars {
  news: number | null;
  youtube: number | null;
  wikipedia: number | null;
  search: number | null;
  discussion: number | null;
}

export interface Influence {
  institutional: number | null;
  financial: number | null;
  media: number | null;
  cultural: number | null;
}

export interface DriverItem {
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  pillar: "news" | "youtube" | "discussion";
}

export interface PolymarketOdds {
  source: string;
  question: string;
  probability: number;
  volume24h: number;
  url: string | null;
  matchType?: string | undefined;
  updatedAt?: string | undefined;
}

export interface ExternalIds {
  wikidata_qid?: string | undefined;
  wikipedia_title?: string | undefined;
  sec_cik?: string | undefined;
  companies_house_number?: string | undefined;
  github_org?: string | undefined;
  coingecko_id?: string | undefined;
  parliament_id?: string | undefined;
  ticker?: string | undefined;
  legacy_slug?: string | undefined;
}

export interface WikidataProfile {
  qid: string;
  label?: string | undefined;
  description?: string | undefined;
  officialWebsite?: string | undefined;
  inception?: string | undefined;
  headquarters?: string | undefined;
  country?: string | undefined;
  chiefExecutive?: string | undefined;
  founder?: string | undefined;
  parentOrg?: string | undefined;
  industry?: string | undefined;
  ticker?: string | undefined;
  wikipediaTitle?: string | undefined;
  wikidataUrl: string;
  relatedEntities?: Array<{ qid: string; label: string; relation: string }> | undefined;
  fetchedAt?: string | undefined;
}

export interface Entity {
  id: string;
  slug: string;
  name: string;
  type: EntityType;
  arena: Arena;
  rawArena: string;
  role: string;
  description: string;
  hive: number;
  delta7d: number;
  sharePct: number | null;
  shareArenaPct: number | null;
  shareArenaDelta7d: number | null;
  shareHistory?: number[] | undefined;
  rank: number;
  rankArena: number | null;
  pillars: Pillars;
  influence: Influence;
  facts: string[];
  why: string;
  history: number[];
  historySource: "snapshots" | "modelled";
  drivers: DriverItem[];
  wikipediaArticle?: string | undefined;
  wikipediaUrl?: string | undefined;
  wikidataQid?: string | undefined;
  externalIds?: ExternalIds | undefined;
  aliases?: string[] | undefined;
  tags?: string[] | undefined;
  snapshotAt?: string | null;
  updatedAt?: string | null;
  polymarket?: PolymarketOdds | null;
}

export interface Relationship {
  id: string;
  from: string;
  to: string;
  type: RelType;
  label: string;
  start: string;
  end: string | null;
  source: string;
  sourceType: string;
  status: Status;
}

export interface ChangeEvent {
  id: string;
  date: string;
  kind: EventKind;
  entity: string;
  title: string;
  detail: string;
  source: string;
  url?: string;
  delta: number | null;
}

export function normalizeArena(raw?: string | null): Arena {
  const key = String(raw || "")
    .trim()
    .toLowerCase();
  if (key === "politics") return "Politics";
  if (key === "culture" || key === "attention") return "Culture";
  if (key === "macro" || key === "economics" || key === "business" || key === "business_macro") {
    return "Economics";
  }
  if (key === "crypto") return "Crypto";
  return "Tech & AI";
}

export function toRawArena(arena: Arena): string {
  if (arena === "Politics") return "politics";
  if (arena === "Culture") return "culture";
  if (arena === "Economics") return "macro";
  if (arena === "Crypto") return "crypto";
  return "tech";
}

const KNOWN_INSTITUTIONS =
  /\b(federal reserve|european central bank|us treasury|european union|nato|uk parliament|united nations|us congress|us supreme court|white house|nba|nfl)\b/i;

export function normalizeEntityType(raw?: string | null, name?: string | null): EntityType {
  const key = String(raw || "")
    .trim()
    .toLowerCase();
  if (key === "person") return "Person";
  if (key === "institution") return "Institution";
  if (key === "asset") return "Asset";
  if (key === "event") return "Event";
  if (key === "topic") {
    if (name && KNOWN_INSTITUTIONS.test(name)) return "Institution";
    return "Topic";
  }
  return "Organisation";
}

export const INITIAL_REAL_ENTITIES: Entity[] = CURATED_ENTITIES.map((item, index) => {
  const arena = normalizeArena(item.arena);
  const type = normalizeEntityType(item.type, item.name);
  const tags = Array.isArray(item.tags) ? item.tags : [];
  const facts: string[] = [];
  if (item.ticker) facts.push(`Ticker: ${item.ticker}`);
  if (tags.length > 0) facts.push(`Focus: ${tags.join(", ")}`);
  if (item.wikipediaUrl) facts.push(`Reference: ${item.wikipediaUrl}`);
  return {
    id: item.id,
    slug: item.slug,
    name: item.name,
    type,
    arena,
    rawArena: item.arena || "tech",
    role: tags.slice(0, 2).join(" · ") || type,
    description: item.description || "",
    hive: 0,
    delta7d: 0,
    sharePct: null,
    shareArenaPct: null,
    shareArenaDelta7d: null,
    shareHistory: undefined,
    rank: index + 1,
    rankArena: null,
    pillars: { news: null, youtube: null, wikipedia: null, search: null, discussion: null },
    influence: { institutional: null, financial: null, media: null, cultural: null },
    facts,
    why: item.description || "Awaiting live 7-day coverage drivers.",
    history: [],
    historySource: "modelled",
    drivers: [],
    wikipediaArticle: item.wikipediaArticle,
    wikipediaUrl: item.wikipediaUrl,
    aliases: item.aliases,
    tags,
    snapshotAt: null,
    updatedAt: null,
    polymarket: null,
  };
});

export const entities: Entity[] = INITIAL_REAL_ENTITIES;
export const relationships: Relationship[] = [];
export const events: ChangeEvent[] = [];

export const getEntity = (slug: string): Entity | undefined =>
  entities.find(
    (e) => e.slug.toLowerCase() === slug.toLowerCase() || e.id.toLowerCase() === slug.toLowerCase(),
  );

export const relationshipsFor = (slug: string): Relationship[] =>
  relationships.filter((r) => r.from === slug || r.to === slug);

export const otherEnd = (r: Relationship, slug: string): string =>
  r.from === slug ? r.to : r.from;

export const eventsFor = (slug: string): ChangeEvent[] => events.filter((e) => e.entity === slug);

export const formatDay = (iso: string): string => {
  const d = new Date(iso.includes("T") ? iso : `${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
};

export const PILLAR_LABELS: { key: keyof Pillars; label: string; note: string }[] = [
  { key: "news", label: "News coverage", note: "Google News RSS (24h & 7d)" },
  { key: "youtube", label: "YouTube", note: "Weekly views & creator breadth" },
  { key: "wikipedia", label: "Wikipedia", note: "Daily human readership vs 30d" },
  { key: "search", label: "Search", note: "Google Suggest & Daily Trends" },
  { key: "discussion", label: "Discussion", note: "Hacker News stories & depth" },
];

export const INFLUENCE_LABELS: { key: keyof Influence; label: string; note: string }[] = [
  {
    key: "institutional",
    label: "Institutional",
    note: "Public office, committees and statutory roles",
  },
  { key: "financial", label: "Financial", note: "Capital allocation, ownership and market reach" },
  { key: "media", label: "Media", note: "Publishing, broadcasting and editorial reach" },
  { key: "cultural", label: "Cultural", note: "Public debate, entertainment and social reach" },
];
