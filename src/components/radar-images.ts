import type { Arena } from "@/data/wiggle";
import politics1 from "@/assets/radar/politics-1.jpg";
import politics2 from "@/assets/radar/politics-2.jpg";
import politics3 from "@/assets/radar/politics-3.jpg";
import business1 from "@/assets/radar/business-1.jpg";
import business2 from "@/assets/radar/business-2.jpg";
import business3 from "@/assets/radar/business-3.jpg";
import media1 from "@/assets/radar/media-1.jpg";
import media2 from "@/assets/radar/media-2.jpg";
import media3 from "@/assets/radar/media-3.jpg";
import culture1 from "@/assets/radar/culture-1.jpg";
import culture2 from "@/assets/radar/culture-2.jpg";
import culture3 from "@/assets/radar/culture-3.jpg";

// Illustrative scene photos per arena, not pictures of the entity itself.
const POOL: Record<Arena, [string, string, string]> = {
  Politics: [politics1, politics2, politics3],
  "Tech & AI": [business1, business2, business3],
  Economics: [business2, business3, business1],
  Crypto: [media1, media2, media3],
  Culture: [culture1, culture2, culture3],
};

/** Picks a photo for the card in the given position, so cards from one arena never repeat. */
export function radarImage(arena: Arena, position: number): string {
  const pool = POOL[arena] ?? POOL["Tech & AI"];
  return pool[position % pool.length] ?? pool[0];
}
