export interface SeedEntity {
  id: string;
  slug: string;
  name: string;
  type?: string;
  arena?: string;
  ticker?: string;
  wikipediaArticle?: string;
  wikipediaUrl?: string;
  aliases?: string[];
  description?: string;
  tags?: string[];
}

export const CURATED_ENTITIES: SeedEntity[] = [
  {
    id: "ent-nvidia",
    slug: "nvidia",
    name: "NVIDIA",
    type: "company",
    arena: "tech",
    ticker: "NVDA",
    wikipediaArticle: "Nvidia",
    aliases: ["NVIDIA", "NVDA"],
    description:
      "Semiconductor and accelerated computing company building GPUs and AI data-center platforms.",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Nvidia",
    tags: ["Semiconductors", "AI Compute", "GPUs", "Data Centers"],
  },
  {
    id: "ent-openai",
    slug: "openai",
    name: "OpenAI",
    type: "company",
    arena: "tech",
    wikipediaArticle: "OpenAI",
    aliases: ["OpenAI", "ChatGPT"],
    description:
      "AI research and deployment company behind ChatGPT, GPT models, and reasoning systems.",
    wikipediaUrl: "https://en.wikipedia.org/wiki/OpenAI",
    tags: ["Frontier AI", "LLMs", "ChatGPT", "Enterprise AI"],
  },
  {
    id: "ent-anthropic",
    slug: "anthropic",
    name: "Anthropic",
    type: "company",
    arena: "tech",
    wikipediaArticle: "Anthropic",
    aliases: ["Anthropic", "Claude"],
    description: "AI safety and research company behind the Claude family of language models.",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Anthropic",
    tags: ["Frontier AI", "Claude", "AI Safety", "LLMs"],
  },
  {
    id: "ent-cognition-ai",
    slug: "cognition-ai",
    name: "Cognition AI",
    type: "company",
    arena: "tech",
    wikipediaArticle: "Cognition_AI",
    aliases: ["Cognition AI", "Devin"],
    description:
      "Applied AI lab focused on autonomous software engineering agents, including Devin.",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Cognition_AI",
    tags: ["AI Agents", "Developer Tools", "Software Engineering"],
  },
  {
    id: "ent-cursor",
    slug: "cursor",
    name: "Cursor (Anysphere)",
    type: "company",
    arena: "tech",
    wikipediaArticle: "Cursor_(code_editor)",
    aliases: ["Cursor", "Anysphere"],
    description: "AI-first code editor built by Anysphere for multi-file codebase engineering.",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Cursor_(code_editor)",
    tags: ["Developer Tools", "AI Agents", "Software Engineering"],
  },
  {
    id: "ent-tesla",
    slug: "tesla",
    name: "Tesla",
    type: "company",
    arena: "tech",
    ticker: "TSLA",
    wikipediaArticle: "Tesla,_Inc.",
    aliases: ["Tesla", "TSLA"],
    description: "Electric vehicle, utility energy storage, and autonomous robotics manufacturer.",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Tesla,_Inc.",
    tags: ["Electric Vehicles", "Autonomy", "Robotics", "Energy"],
  },
  {
    id: "ent-spacex",
    slug: "spacex",
    name: "SpaceX",
    type: "company",
    arena: "tech",
    wikipediaArticle: "SpaceX",
    aliases: ["SpaceX", "Starlink"],
    description:
      "Aerospace manufacturer and launch provider operating Falcon, Starship, and Starlink.",
    wikipediaUrl: "https://en.wikipedia.org/wiki/SpaceX",
    tags: ["Aerospace", "Satellites", "Defense Tech"],
  },
];
