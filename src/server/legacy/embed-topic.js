// api/embed-topic.js
// Vercel Serverless Function: Generates 768-dim embeddings for user-followed topics

export default async function handler(req, res, supabase) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  const { text } = req.body || {};
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return res.status(400).json({ error: "Missing or empty topic text." });
  }

  const cleanText = text.trim();
  if (cleanText.length > 1000) {
    return res
      .status(400)
      .json({ error: "Topic text exceeds maximum length of 1,000 characters." });
  }

  const GEMINI_KEY = process.env["GEMINI_API_KEY"];

  if (!GEMINI_KEY) {
    return res.status(500).json({
      error: "GEMINI_API_KEY environment variable is not configured on the server.",
    });
  }

  try {
    const embedRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${GEMINI_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          model: "models/text-embedding-004",
          content: { parts: [{ text: cleanText }] },
        }),
      },
    );

    if (!embedRes.ok) {
      return res.status(embedRes.status).json({
        error: `Gemini API returned status ${embedRes.status}`,
      });
    }

    const embedData = await embedRes.json();
    if (embedData.embedding?.values && Array.isArray(embedData.embedding.values)) {
      return res.status(200).json({
        embedding: embedData.embedding.values,
        dimension: embedData.embedding.values.length,
      });
    }

    return res.status(502).json({
      error: "Invalid response from embedding provider.",
    });
  } catch (err) {
    console.error("[embed-topic] Error generating embedding:", err);
    return res.status(500).json({ error: "Internal server error generating embedding" });
  }
}
