import {
  ARENAS,
  type Arena,
  type ChangeEvent,
  type DriverItem,
  type Entity,
  type EntityType,
} from "@/data/wiggle";

interface MockSeed {
  slug: string;
  name: string;
  type: EntityType;
  arena: Arena;
  role: string;
  description: string;
  hive: number;
  delta7d: number;
  tags: string[];
  wikidataQid?: string;
  wikipediaArticle?: string;
  wikipediaUrl?: string;
  drivers: Array<{ title: string; source: string; url: string; pillar: DriverItem["pillar"] }>;
}

const NOW_ISO = new Date().toISOString();
const daysAgoIso = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

const MOCK_SEEDS: MockSeed[] = [
  {
    slug: "donald-trump",
    name: "Donald Trump",
    type: "Person",
    arena: "Politics",
    role: "President of the United States",
    description:
      "American politician and businessman serving as President of the United States, driving policy, trade, and legislative coverage.",
    hive: 86,
    delta7d: 7,
    tags: ["US Politics", "White House", "Trade Policy", "Elections"],
    wikidataQid: "Q22686",
    wikipediaArticle: "Donald Trump",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Donald_Trump",
    drivers: [
      {
        title:
          "Reuters: White House signals new tariff framework ahead of Q1 congressional session",
        source: "Reuters",
        url: "https://www.reuters.com/",
        pillar: "news",
      },
      {
        title: "NPR: What Congress can do about changes to higher education and federal grants",
        source: "NPR",
        url: "https://www.npr.org/",
        pillar: "news",
      },
      {
        title: "Bloomberg: Markets price in updated fiscal agenda with Federal Reserve watching",
        source: "Bloomberg",
        url: "https://www.bloomberg.com/",
        pillar: "news",
      },
    ],
  },
  {
    slug: "spacex",
    name: "SpaceX",
    type: "Organisation",
    arena: "Tech & AI",
    role: "Aerospace · Launch & Starlink",
    description:
      "Aerospace manufacturer and launch provider operating Falcon, Starship, and the global Starlink satellite constellation.",
    hive: 84,
    delta7d: 18,
    tags: ["Aerospace", "Starship", "Starlink", "Satellites"],
    wikidataQid: "Q193701",
    wikipediaArticle: "SpaceX",
    wikipediaUrl: "https://en.wikipedia.org/wiki/SpaceX",
    drivers: [
      {
        title: "AP News: SpaceX clears final static-fire review ahead of next Starship test flight",
        source: "AP News",
        url: "https://apnews.com/",
        pillar: "news",
      },
      {
        title:
          "TechCrunch: Starlink direct-to-cell expands carrier partnerships across North America",
        source: "TechCrunch",
        url: "https://techcrunch.com/",
        pillar: "news",
      },
      {
        title: "The Verge: Elon Musk outlines 2027 cadence for reusable launch vehicles",
        source: "The Verge",
        url: "https://www.theverge.com/",
        pillar: "youtube",
      },
    ],
  },
  {
    slug: "nvidia",
    name: "NVIDIA",
    type: "Organisation",
    arena: "Tech & AI",
    role: "Semiconductors · AI Compute",
    description:
      "Semiconductor and accelerated computing company building GPUs, CUDA software, and AI data-center infrastructure.",
    hive: 82,
    delta7d: 12,
    tags: ["Semiconductors", "AI Compute", "GPUs", "Data Centers"],
    wikidataQid: "Q182477",
    wikipediaArticle: "Nvidia",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Nvidia",
    drivers: [
      {
        title:
          "Financial Times: Hyperscalers boost next-year orders for NVIDIA rack-scale AI clusters",
        source: "Financial Times",
        url: "https://www.ft.com/",
        pillar: "news",
      },
      {
        title: "Bloomberg: NVIDIA software ecosystem widens lead against custom cloud silicon",
        source: "Bloomberg",
        url: "https://www.bloomberg.com/",
        pillar: "news",
      },
      {
        title: "TechCrunch: OpenAI and Anthropic expand training fleets on Blackwell systems",
        source: "TechCrunch",
        url: "https://techcrunch.com/",
        pillar: "discussion",
      },
    ],
  },
  {
    slug: "nba",
    name: "NBA",
    type: "Institution",
    arena: "Culture",
    role: "North American Basketball League",
    description:
      "Premier men's professional basketball league comprising 30 franchises across the United States and Canada.",
    hive: 81,
    delta7d: 16,
    tags: ["Sports", "Basketball", "Broadcast", "Live Events"],
    wikidataQid: "Q155223",
    wikipediaArticle: "National Basketball Association",
    wikipediaUrl: "https://en.wikipedia.org/wiki/National_Basketball_Association",
    drivers: [
      {
        title: "ESPN: Christmas Day five-game slate posts highest viewership in a decade",
        source: "ESPN",
        url: "https://www.espn.com/",
        pillar: "news",
      },
      {
        title: "The Hollywood Reporter: Where to stream NBA marquee matchups worldwide",
        source: "The Hollywood Reporter",
        url: "https://www.hollywoodreporter.com/",
        pillar: "news",
      },
      {
        title: "AP News: Playoff race tightens across Western Conference heading into January",
        source: "AP News",
        url: "https://apnews.com/",
        pillar: "youtube",
      },
    ],
  },
  {
    slug: "bitcoin",
    name: "Bitcoin",
    type: "Asset",
    arena: "Crypto",
    role: "Digital Asset · Layer 1",
    description:
      "Decentralized peer-to-peer digital currency and settlement network secured by proof-of-work consensus.",
    hive: 80,
    delta7d: -4,
    tags: ["Digital Assets", "Proof of Work", "ETFs", "Macro"],
    wikidataQid: "Q131723",
    wikipediaArticle: "Bitcoin",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Bitcoin",
    drivers: [
      {
        title: "Bloomberg: Spot Bitcoin ETF flows cool after record December rebalancing",
        source: "Bloomberg",
        url: "https://www.bloomberg.com/",
        pillar: "news",
      },
      {
        title: "Reuters: Analysts weigh Bitcoin correlation with Gold and US Treasury yields",
        source: "Reuters",
        url: "https://www.reuters.com/",
        pillar: "news",
      },
    ],
  },
  {
    slug: "openai",
    name: "OpenAI",
    type: "Organisation",
    arena: "Tech & AI",
    role: "Frontier AI · Research Lab",
    description:
      "Artificial intelligence research and deployment company behind ChatGPT, reasoning models, and enterprise developer tools.",
    hive: 79,
    delta7d: 9,
    tags: ["Frontier AI", "LLMs", "ChatGPT", "Enterprise AI"],
    wikidataQid: "Q116879282",
    wikipediaArticle: "OpenAI",
    wikipediaUrl: "https://en.wikipedia.org/wiki/OpenAI",
    drivers: [
      {
        title: "The Verge: OpenAI previews faster reasoning tier for enterprise API customers",
        source: "The Verge",
        url: "https://www.theverge.com/",
        pillar: "news",
      },
      {
        title: "Financial Times: Sam Altman outlines compute buildout and safety evaluation plan",
        source: "Financial Times",
        url: "https://www.ft.com/",
        pillar: "news",
      },
    ],
  },
  {
    slug: "gold",
    name: "Gold",
    type: "Asset",
    arena: "Economics",
    role: "Commodities · Safe Haven",
    description:
      "Global reserve metal and inflation-hedge commodity closely watched alongside central-bank policy and real yields.",
    hive: 77,
    delta7d: 13,
    tags: ["Commodities", "Safe Haven", "Central Banks", "Inflation"],
    wikipediaArticle: "Gold",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Gold",
    drivers: [
      {
        title: "Bloomberg: Gold holds multi-week gain as traders parse Federal Reserve rate path",
        source: "Bloomberg",
        url: "https://www.bloomberg.com/",
        pillar: "news",
      },
      {
        title: "Reuters: Central bank bullion demand keeps spot prices supported into year-end",
        source: "Reuters",
        url: "https://www.reuters.com/",
        pillar: "news",
      },
    ],
  },
  {
    slug: "sam-altman",
    name: "Sam Altman",
    type: "Person",
    arena: "Tech & AI",
    role: "CEO of OpenAI",
    description:
      "Entrepreneur and investor leading OpenAI across frontier model deployment, infrastructure partnerships, and policy debates.",
    hive: 76,
    delta7d: 14,
    tags: ["Frontier AI", "Leadership", "Venture Capital"],
    wikidataQid: "Q7407093",
    wikipediaArticle: "Sam Altman",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Sam_Altman",
    drivers: [
      {
        title: "Financial Times: Sam Altman discusses energy requirements for next-generation AI",
        source: "Financial Times",
        url: "https://www.ft.com/",
        pillar: "news",
      },
      {
        title: "TechCrunch: OpenAI leadership responds to developer feedback on API pricing",
        source: "TechCrunch",
        url: "https://techcrunch.com/",
        pillar: "discussion",
      },
    ],
  },
  {
    slug: "federal-reserve",
    name: "Federal Reserve",
    type: "Institution",
    arena: "Economics",
    role: "Central Banking · Monetary Policy",
    description:
      "Central banking system of the United States setting benchmark interest rates and overseeing financial stability.",
    hive: 75,
    delta7d: -6,
    tags: ["Central Banking", "Monetary Policy", "Interest Rates", "Macro"],
    wikidataQid: "Q53536",
    wikipediaArticle: "Federal Reserve",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Federal_Reserve",
    drivers: [
      {
        title: "Reuters: Bond traders reassess rate-cut odds after updated Fed dot-plot guidance",
        source: "Reuters",
        url: "https://www.reuters.com/",
        pillar: "news",
      },
      {
        title: "Bloomberg: Jerome Powell emphasizes data dependence entering Q1 meetings",
        source: "Bloomberg",
        url: "https://www.bloomberg.com/",
        pillar: "news",
      },
    ],
  },
  {
    slug: "solana",
    name: "Solana",
    type: "Asset",
    arena: "Crypto",
    role: "Blockchain · High-Throughput L1",
    description:
      "High-throughput smart-contract blockchain hosting decentralized exchanges, stablecoins, and consumer apps.",
    hive: 74,
    delta7d: 10,
    tags: ["Digital Assets", "DeFi", "Smart Contracts", "DEX"],
    wikidataQid: "Q108695872",
    wikipediaArticle: "Solana (blockchain platform)",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Solana_(blockchain_platform)",
    drivers: [
      {
        title: "TechCrunch: Developer activity on Solana rises ahead of validator client upgrades",
        source: "TechCrunch",
        url: "https://techcrunch.com/",
        pillar: "discussion",
      },
      {
        title: "Bloomberg: Stablecoin settlement volume climbs on low-fee networks",
        source: "Bloomberg",
        url: "https://www.bloomberg.com/",
        pillar: "news",
      },
    ],
  },
  {
    slug: "gta-vi",
    name: "GTA VI",
    type: "Topic",
    arena: "Culture",
    role: "Rockstar Games Upcoming Title",
    description:
      "Flagship open-world video game release from Rockstar Games generating massive sustained video and search attention.",
    hive: 73,
    delta7d: 15,
    tags: ["Gaming", "Entertainment", "Rockstar", "Pop Culture"],
    wikipediaArticle: "Grand Theft Auto VI",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI",
    drivers: [
      {
        title: "The Verge: Holiday teaser breakdowns fuel renewed fan interest in GTA VI",
        source: "The Verge",
        url: "https://www.theverge.com/",
        pillar: "youtube",
      },
      {
        title: "BBC News: Analysts project record launch-week revenue for upcoming blockbuster",
        source: "BBC News",
        url: "https://www.bbc.com/news",
        pillar: "news",
      },
    ],
  },
  {
    slug: "anthropic",
    name: "Anthropic",
    type: "Organisation",
    arena: "Tech & AI",
    role: "Frontier AI · Claude",
    description:
      "AI safety and research company building the Claude family of models for coding, analysis, and enterprise workflows.",
    hive: 72,
    delta7d: 6,
    tags: ["Frontier AI", "Claude", "AI Safety", "Developer Tools"],
    wikidataQid: "Q116758847",
    wikipediaArticle: "Anthropic",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Anthropic",
    drivers: [
      {
        title: "TechCrunch: Anthropic expands agentic coding integrations for enterprise teams",
        source: "TechCrunch",
        url: "https://techcrunch.com/",
        pillar: "news",
      },
      {
        title: "The Verge: Developers compare Claude and ChatGPT reasoning workflows on GitHub",
        source: "The Verge",
        url: "https://www.theverge.com/",
        pillar: "discussion",
      },
    ],
  },
  {
    slug: "us-congress",
    name: "US Congress",
    type: "Institution",
    arena: "Politics",
    role: "US Federal Legislature",
    description:
      "Bicameral legislative branch of the United States federal government comprising the Senate and House of Representatives.",
    hive: 71,
    delta7d: 4,
    tags: ["US Politics", "Legislation", "Budget", "Senate"],
    wikidataQid: "Q11268",
    wikipediaArticle: "United States Congress",
    wikipediaUrl: "https://en.wikipedia.org/wiki/United_States_Congress",
    drivers: [
      {
        title: "AP News: Lawmakers negotiate spending priorities ahead of January committee votes",
        source: "AP News",
        url: "https://apnews.com/",
        pillar: "news",
      },
      {
        title:
          "Reuters: Bipartisan panel weighs new AI disclosure framework for federal contractors",
        source: "Reuters",
        url: "https://www.reuters.com/",
        pillar: "news",
      },
    ],
  },
  {
    slug: "taylor-swift",
    name: "Taylor Swift",
    type: "Person",
    arena: "Culture",
    role: "Musician & Songwriter",
    description:
      "Global recording artist and songwriter consistently leading streaming charts, touring impact, and cultural conversation.",
    hive: 70,
    delta7d: 3,
    tags: ["Music", "Entertainment", "Streaming", "Live Events"],
    wikidataQid: "Q26876",
    wikipediaArticle: "Taylor Swift",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Taylor_Swift",
    drivers: [
      {
        title: "Billboard: Year-end streaming charts place Taylor Swift at top of global rankings",
        source: "Billboard",
        url: "https://www.billboard.com/",
        pillar: "news",
      },
      {
        title: "BBC News: Touring economists tally multi-city hospitality boost from live shows",
        source: "BBC News",
        url: "https://www.bbc.com/news",
        pillar: "news",
      },
    ],
  },
  {
    slug: "perplexity-ai",
    name: "Perplexity AI",
    type: "Organisation",
    arena: "Tech & AI",
    role: "AI Search · Answer Engine",
    description:
      "Conversational AI search platform combining real-time web retrieval with cited synthesis answers.",
    hive: 68,
    delta7d: -5,
    tags: ["AI Search", "Frontier AI", "Consumer Tech"],
    wikipediaArticle: "Perplexity AI",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Perplexity_AI",
    drivers: [
      {
        title: "TechCrunch: AI search traffic cools slightly after busy December product cycle",
        source: "TechCrunch",
        url: "https://techcrunch.com/",
        pillar: "news",
      },
      {
        title: "The Verge: Publishers negotiate licensing terms with answer-engine providers",
        source: "The Verge",
        url: "https://www.theverge.com/",
        pillar: "news",
      },
    ],
  },
  {
    slug: "keir-starmer",
    name: "Keir Starmer",
    type: "Person",
    arena: "Politics",
    role: "Prime Minister of the United Kingdom",
    description:
      "Leader of the Labour Party and Prime Minister of the United Kingdom overseeing domestic reform and foreign policy.",
    hive: 66,
    delta7d: -2,
    tags: ["UK Politics", "Downing Street", "Europe"],
    wikidataQid: "Q6383803",
    wikipediaArticle: "Keir Starmer",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Keir_Starmer",
    drivers: [
      {
        title: "BBC News: Downing Street previews infrastructure and housing agenda for new year",
        source: "BBC News",
        url: "https://www.bbc.com/news",
        pillar: "news",
      },
      {
        title: "Financial Times: UK business groups await clarity on trade talks with EU",
        source: "Financial Times",
        url: "https://www.ft.com/",
        pillar: "news",
      },
    ],
  },
  {
    slug: "ethereum",
    name: "Ethereum",
    type: "Asset",
    arena: "Crypto",
    role: "Smart-Contract Network · L1",
    description:
      "Leading programmable blockchain powering decentralized finance, Layer 2 rollups, and tokenized real-world assets.",
    hive: 65,
    delta7d: 2,
    tags: ["Digital Assets", "DeFi", "Layer 2", "Smart Contracts"],
    wikidataQid: "Q16783523",
    wikipediaArticle: "Ethereum",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Ethereum",
    drivers: [
      {
        title: "Bloomberg: Tokenized treasury funds accelerate settlement on Ethereum rollups",
        source: "Bloomberg",
        url: "https://www.bloomberg.com/",
        pillar: "news",
      },
    ],
  },
  {
    slug: "sp500",
    name: "S&P 500",
    type: "Asset",
    arena: "Economics",
    role: "US Large-Cap Equity Index",
    description:
      "Benchmark stock market index tracking the performance of 500 leading publicly traded US companies.",
    hive: 64,
    delta7d: 5,
    tags: ["Equities", "Macro", "Index Funds", "US Markets"],
    wikipediaArticle: "S&P 500",
    wikipediaUrl: "https://en.wikipedia.org/wiki/S%26P_500",
    drivers: [
      {
        title: "Financial Times: S&P 500 closes year-end rally led by semiconductors and banks",
        source: "Financial Times",
        url: "https://www.ft.com/",
        pillar: "news",
      },
    ],
  },
];

function buildHistory(hive: number, delta7d: number, seed: number): number[] {
  const points: number[] = [];
  const start = Math.max(15, Math.min(95, hive - delta7d));
  for (let i = 0; i < 30; i += 1) {
    const t = i / 29;
    const wave = Math.sin(i * 0.65 + seed) * 2.5 + Math.cos(i * 0.3 + seed * 2) * 1.5;
    const baseline = start + (hive - start) * Math.pow(t, 1.35);
    points.push(Math.round(Math.max(10, Math.min(98, baseline + wave * (1 - t * 0.6)))));
  }
  points[points.length - 1] = hive;
  return points;
}

export function buildMockBootstrap(): {
  entities: Entity[];
  events: ChangeEvent[];
  snapshotAt: string;
} {
  const arenaTotals = new Map<Arena, number>();
  for (const arena of ARENAS) arenaTotals.set(arena, 0);
  for (const seed of MOCK_SEEDS) {
    arenaTotals.set(seed.arena, (arenaTotals.get(seed.arena) ?? 0) + seed.hive);
  }

  const ranked = [...MOCK_SEEDS].sort((a, b) => b.hive - a.hive || b.delta7d - a.delta7d);
  const arenaCounters = new Map<Arena, number>();

  const entities: Entity[] = ranked.map((s, idx) => {
    const arenaRank = (arenaCounters.get(s.arena) ?? 0) + 1;
    arenaCounters.set(s.arena, arenaRank);
    const total = arenaTotals.get(s.arena) || 1;
    const shareArenaPct = Math.round((s.hive / total) * 1000) / 10;
    const history = buildHistory(s.hive, s.delta7d, idx + 1);
    const shareHistory = history.map((v) => Math.round((v / total) * 1000) / 10);
    const shareDelta = Math.round((s.delta7d / total) * 100 * 10) / 10;

    const drivers: DriverItem[] = s.drivers.map((d, dIdx) => ({
      title: d.title,
      source: d.source,
      url: d.url,
      publishedAt: daysAgoIso(dIdx * 2),
      pillar: d.pillar,
    }));

    return {
      id: `mock-${s.slug}`,
      slug: s.slug,
      name: s.name,
      type: s.type,
      arena: s.arena,
      rawArena: s.arena.toLowerCase(),
      role: s.role,
      description: s.description,
      hive: s.hive,
      delta7d: s.delta7d,
      sharePct: Math.round((s.hive / ranked.reduce((acc, r) => acc + r.hive, 0)) * 1000) / 10,
      shareArenaPct,
      shareArenaDelta7d: shareDelta,
      shareHistory,
      rank: idx + 1,
      rankArena: arenaRank,
      pillars: {
        news: Math.min(98, s.hive + ((idx % 3) * 3 - 2)),
        youtube: Math.min(95, Math.max(25, s.hive - 8 + (idx % 5) * 3)),
        wikipedia: Math.min(95, Math.max(28, s.hive - 4 + (idx % 4) * 2)),
        search: Math.min(98, Math.max(30, s.hive + 2 - (idx % 3) * 2)),
        discussion: Math.min(94, Math.max(22, s.hive - 10 + (idx % 6) * 3)),
      },
      influence: {
        institutional: Math.min(95, Math.max(35, s.hive - 5)),
        financial: Math.min(95, Math.max(35, s.hive - 2)),
        media: Math.min(98, s.hive + 3),
        cultural: Math.min(95, Math.max(30, s.hive - 4)),
      },
      facts: s.tags.length > 0 ? [`Focus: ${s.tags.join(", ")}`] : [],
      why: drivers[0]?.title || s.description,
      history,
      historySource: "snapshots",
      drivers,
      wikidataQid: s.wikidataQid,
      wikipediaArticle: s.wikipediaArticle,
      wikipediaUrl: s.wikipediaUrl,
      aliases: [s.name],
      tags: s.tags,
      snapshotAt: NOW_ISO,
      updatedAt: NOW_ISO,
      polymarket: null,
    };
  });

  const events: ChangeEvent[] = [];
  for (const entity of entities) {
    for (const d of entity.drivers) {
      events.push({
        id: `evt-${entity.slug}-${d.publishedAt}-${events.length}`,
        entity: entity.slug,
        date: d.publishedAt.slice(0, 10),
        kind: d.pillar === "youtube" ? "Attention" : "Development",
        title: d.title,
        detail: `${entity.name} (${entity.arena}) — Hive ${entity.hive}/100 (${entity.delta7d >= 0 ? `+${entity.delta7d}` : entity.delta7d} pts · 7d).`,
        source: d.source,
        url: d.url,
        delta: entity.delta7d,
      });
    }
  }

  return { entities, events, snapshotAt: NOW_ISO };
}
