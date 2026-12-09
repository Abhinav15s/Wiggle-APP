// utils/articleFilters.js
// Single source of truth for story filtering and bullet balancing across client & worker
export const isIndianNews = (art) => {
  if (!art) return false;
  // 1. Country Code check (exact match)
  const country = art.country;
  if (Array.isArray(country)) {
    if (
      country.some(
        (c) => typeof c === "string" && (c.toLowerCase() === "in" || c.toLowerCase() === "india"),
      )
    )
      return true;
  } else if (typeof country === "string") {
    const cLow = country.toLowerCase().trim();
    if (cLow === "in" || cLow === "india") return true;
  }
  // 2. Publisher / Source Name check (exact or prefix match on publisher)
  const sourceName = String(art.source_id || art.source?.name || art.source || "")
    .toLowerCase()
    .trim();
  const indianSourceNames = [
    "ndtv",
    "times of india",
    "hindustan times",
    "the hindu",
    "india today",
    "moneycontrol",
    "zee news",
    "indian express",
    "livemint",
    "economic times",
    "deccan herald",
    "news18",
    "the-print",
    "the-wire",
    "the print",
    "the wire india",
    "ani news",
    "pti",
    "abp news",
    "aaj tak",
    "jagran",
    "amar ujala",
    "dnaindia",
    "firstpost",
  ];
  if (indianSourceNames.some((src) => sourceName === src || sourceName.startsWith(src)))
    return true;
  if (art.source_id && typeof art.source_id === "string" && art.source_id.includes("india"))
    return true;
  return false;
};
export const isJunkArticle = (art) => {
  if (!art) return true;
  const headline = String(art.headline || art.title || art.webTitle || "").toLowerCase();
  const content = String(art.content || art.description || art.bodyText || "").toLowerCase();
  const text = `${headline} ${content}`;
  // 1. Puzzles, Word Games, Crosswords, Quizzes
  if (
    /\b(word search|crossword|sudoku|daily puzzle|wordle|spelling bee|brain teaser|daily quiz|trivia puzzle|word game|puzzle game)\b/i.test(
      text,
    )
  )
    return true;
  // 2. Horoscopes & Astrology
  if (
    /\b(horoscope|daily horoscope|astrology|zodiac sign|zodiac predictions|tarot reading|sun sign)\b/i.test(
      text,
    )
  )
    return true;
  // 3. Lottery / Gambling results
  if (
    /\b(lottery numbers|powerball numbers|mega millions numbers|lotto winning numbers|winning lotto numbers)\b/i.test(
      text,
    )
  )
    return true;
  // 4. Coupons / Promo codes / Deal affiliate spam
  if (
    /\b(promo codes?|coupon codes?|discount codes?|best deals today|voucher codes?)\b/i.test(text)
  )
    return true;
  // 5. Automated Stock Filings Spam
  if (
    /\b(shares of [0-9,]+|shares acquired by|stake in .* corporation|position in .* inc\.)\b/i.test(
      text,
    )
  )
    return true;
  return false;
};
export const normalizeThreeGistBullets = (gistRaw, fallbackContent = "") => {
  let bullets = [];
  const cleanBullet = (s) =>
    String(s || "")
      .replace(/^here'?s\s+/i, "")
      .replace(/^here\s+is\s+/i, "")
      .replace(/^this\s+article\s+/i, "")
      .replace(/^according\s+to\s+[^,]+,\s*/i, "")
      .replace(/^in\s+a\s+(?:post|statement|report)[^,]*,?\s*/i, "")
      .replace(/^live\s+blog:\s*/i, "")
      .replace(/^live\s+updates:\s*/i, "")
      .replace(/ONLY AVAILABLE IN PAID PLANS/gi, "")
      .replace(/paid plans/gi, "")
      .replace(/newsdata/gi, "")
      .trim()
      .replace(/^[-•*\d.]+\s*/, "")
      .replace(/^[a-z]/, (c) => c.toUpperCase());
  if (Array.isArray(gistRaw)) {
    bullets = gistRaw
      .filter((item) => typeof item === "string" && item.trim().length > 0)
      .map(cleanBullet)
      .filter((s) => s.length > 10 && !s.toLowerCase().includes("paid plans"));
  } else if (typeof gistRaw === "string") {
    bullets = gistRaw
      .split(/\n+|•/)
      .map(cleanBullet)
      .filter((s) => s.length > 10 && !s.toLowerCase().includes("paid plans"));
  }
  if (bullets.length < 3 && fallbackContent) {
    const cleanContent = fallbackContent
      .replace(/<[^>]*>/g, "")
      .replace(/ONLY AVAILABLE IN PAID PLANS/gi, "")
      .replace(/paid plans/gi, "");
    const sentences = cleanContent
      .split(/(?<=[.!?])\s+/)
      .map(cleanBullet)
      .filter(
        (s) =>
          s.length > 20 &&
          !s.toLowerCase().includes("click to view") &&
          !s.toLowerCase().includes("offline") &&
          !s.toLowerCase().includes("paid plans"),
      );
    for (const sentence of sentences) {
      if (bullets.length >= 3) break;
      if (!bullets.includes(sentence)) {
        bullets.push(sentence);
      }
    }
  }
  const defaultFallbackFacts = [
    "Primary transmission signal confirmed and recorded across international news wires.",
    "Key regulatory, technological, and economic implications are being monitored continuously.",
    "Live wire stream remains active as official statements and developments emerge.",
  ];
  while (bullets.length < 3) {
    bullets.push(
      defaultFallbackFacts[bullets.length] ||
        "Primary verification details and source context are being compiled.",
    );
  }
  return bullets.slice(0, 3);
};
export const balanceGistBullets = (bullets, fallbackContent = "") => {
  if (!Array.isArray(bullets) || bullets.length === 0) {
    return bullets;
  }
  return bullets.map((b) => {
    let bullet = String(b || "").trim();
    const wordCount = bullet.split(/\s+/).filter(Boolean).length;
    if (wordCount < 18 && fallbackContent) {
      const cleanContent = fallbackContent
        .replace(/<[^>]*>/g, "")
        .replace(/ONLY AVAILABLE IN PAID PLANS/gi, "")
        .replace(/paid plans/gi, "")
        .trim();
      const candidateSentences = cleanContent
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(
          (s) =>
            s.length > 30 &&
            !bullets.some((existing) => existing.includes(s) || s.includes(existing)),
        );
      for (const sent of candidateSentences) {
        const combined = `${bullet.replace(/\.$/, "")} — ${sent.replace(/^[a-z]/, (c) => c.toUpperCase())}`;
        const combinedWords = combined.split(/\s+/).filter(Boolean).length;
        if (combinedWords >= 22 && combinedWords <= 42) {
          return combined.endsWith(".") ? combined : combined + ".";
        }
      }
      const spareWords = cleanContent
        .split(/\s+/)
        .filter((w) => !bullet.includes(w) && w.length > 2)
        .slice(0, 12);
      if (spareWords.length > 5) {
        const padded =
          bullet.replace(/\.$/, "") +
          ", " +
          spareWords.join(" ").replace(/^[a-z]/, (c) => c.toLowerCase());
        if (!padded.endsWith(".")) return padded + ".";
        return padded;
      }
    }
    return bullet;
  });
};
/**
 * Calculates cosine similarity between two numerical vectors (e.g. 768-dim embeddings).
 * Returns a value between -1.0 and 1.0 (typically 0.0 to 1.0 for normalized text embeddings).
 */
export const cosineSimilarity = (vecA, vecB) => {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecB.length === 0) {
    return 0;
  }
  const len = Math.min(vecA.length, vecB.length);
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    const a = vecA[i];
    const b = vecB[i];
    dotProduct += a * b;
    normA += a * a;
    normB += b * b;
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
};
