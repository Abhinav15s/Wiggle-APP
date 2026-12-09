import { describe, it, expect } from "vitest";
import {
  cosineSimilarity,
  isJunkArticle,
  isIndianNews,
  normalizeThreeGistBullets,
} from "../../wiggle/utils/articleFilters.js";
describe("Cosine Similarity Vector Engine", () => {
  it("returns 1.0 for identical non-zero vectors", () => {
    const v = [0.2, 0.5, 0.8, -0.1];
    expect(cosineSimilarity(v, v)).toBeCloseTo(1.0, 5);
  });
  it("returns 0.0 for orthogonal vectors", () => {
    const v1 = [1, 0];
    const v2 = [0, 1];
    expect(cosineSimilarity(v1, v2)).toBe(0);
  });
  it("returns -1.0 for opposite vectors", () => {
    const v1 = [1, 2, 3];
    const v2 = [-1, -2, -3];
    expect(cosineSimilarity(v1, v2)).toBeCloseTo(-1.0, 5);
  });
  it("returns 0 for empty or invalid arrays", () => {
    expect(cosineSimilarity([], [1, 2])).toBe(0);
    expect(cosineSimilarity(null, [1, 2])).toBe(0);
  });
});
describe("Junk & Regional News Filtering", () => {
  it("identifies puzzle and horoscope junk", () => {
    expect(isJunkArticle({ title: "Daily Wordle Hint and Answer for Saturday" })).toBe(true);
    expect(isJunkArticle({ title: "Daily Horoscope: What Zodiac Signs Face Today" })).toBe(true);
    expect(isJunkArticle({ title: "Powerball Winning Lottery Numbers" })).toBe(true);
  });
  it("allows high-signal legitimate news articles", () => {
    const legit = {
      headline: "Federal Reserve Signals Interest Rate Cut as Inflation Cools",
      content: "The central bank indicated monetary policy may shift during upcoming meetings.",
    };
    expect(isJunkArticle(legit)).toBe(false);
  });
  it("detects Indian publisher source names", () => {
    expect(isIndianNews({ source_id: "ndtv" })).toBe(true);
    expect(isIndianNews({ source_id: "times of india" })).toBe(true);
    expect(isIndianNews({ country: "IN" })).toBe(true);
    expect(isIndianNews({ source_id: "The Guardian" })).toBe(false);
  });
});
describe("Journalistic 3-Bullet Normalization", () => {
  it("normalizes single raw string into exactly 3 bullets", () => {
    const raw = ["Single summary sentence regarding the monetary policy announcement."];
    const fallback = "Additional context regarding treasury yields and bond markets reacting.";
    const normalized = normalizeThreeGistBullets(raw, fallback);
    expect(normalized.length).toBe(3);
    for (const bullet of normalized) {
      expect(typeof bullet).toBe("string");
      expect(bullet.length).toBeGreaterThan(10);
    }
  });
  it("cleans meta-phrases from bullets", () => {
    const raw = [
      "Here's what happened in the global oil markets today.",
      "According to reports, output was reduced by two million barrels.",
      "In a statement, OPEC confirmed new production caps.",
    ];
    const normalized = normalizeThreeGistBullets(raw);
    expect(normalized[0]).not.toMatch(/^here'?s/i);
    expect(normalized[1]).not.toMatch(/^according to/i);
  });
});
