import { z } from "zod";
/**
 * Zod schemas for AI news distillation and epistemic market payloads.
 * Validates responses across Groq, OpenRouter, NVIDIA NIM, and Gemini tiers
 * before any record reaches Supabase.
 */
export const NewsClassificationEnum = z.enum(["BREAKING", "POPULAR", "BOTH", "NEITHER"]);
export const NewsTopicEnum = z.enum([
  "Global",
  "Local",
  "Politics",
  "Tech",
  "Business",
  "Sports",
  "Entertainment",
]);
export const ImpliedDirectionEnum = z.enum(["yes", "no", "unclear"]);
/**
 * Schema for an individual distilled news article synthesized by an LLM tier.
 */
export const DistilledArticleSchema = z.object({
  index: z.number().int().optional().default(0),
  headline: z.string().min(5, "Headline must be at least 5 characters").max(280),
  gist: z
    .array(z.string().min(10, "Each gist bullet must be at least 10 characters"))
    .min(1, "At least 1 gist bullet required"),
  take: z
    .union([z.string(), z.null()])
    .optional()
    .transform((val) => {
      if (!val || typeof val !== "string") return "";
      const clean = val.trim();
      if (
        clean.length < 5 ||
        clean.toLowerCase() === "null" ||
        clean.toLowerCase() === "none" ||
        clean.toLowerCase().includes("wire transmission recorded") ||
        clean.toLowerCase().includes("primary facts verified")
      ) {
        return "";
      }
      return clean;
    }),
  content: z.string().optional().default(""),
  classification: NewsClassificationEnum.optional().default("NEITHER"),
  topic: z.string().optional().default("Global"),
  implied_direction: z
    .union([
      ImpliedDirectionEnum,
      z.string().transform((val) => {
        const lower = val.toLowerCase().trim();
        return lower === "yes" || lower === "no" ? lower : "unclear";
      }),
    ])
    .optional()
    .default("unclear"),
  implied_confidence: z
    .union([
      z.number().min(0).max(100),
      z.string().transform((val) => {
        const num = parseInt(val, 10);
        return !isNaN(num) && num >= 0 && num <= 100 ? num : 50;
      }),
    ])
    .optional()
    .default(50),
});
/**
 * Schema for the top-level response envelope returned by the AI distillation cascade.
 */
export const DistillResponseSchema = z.object({
  articles: z.array(DistilledArticleSchema).min(1, "LLM output must include at least 1 article"),
});
/**
 * Helper to safely extract and validate JSON articles from any raw LLM string.
 * Strips code fences, detects object vs array envelopes, and returns clean typed items.
 */
export function validateAndNormalizeDistillation(rawText) {
  if (!rawText || typeof rawText !== "string") {
    return { success: false, articles: [], error: "Empty raw text received from LLM" };
  }
  let cleaned = rawText
    .replace(/^```(?:json)?\s*/im, "")
    .replace(/\s*```\s*$/m, "")
    .trim();
  let parsedJson = null;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      try {
        parsedJson = JSON.parse(cleaned.substring(firstBrace, lastBrace + 1));
      } catch {}
    }
    if (!parsedJson) {
      const firstBracket = cleaned.indexOf("[");
      const lastBracket = cleaned.lastIndexOf("]");
      if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
        try {
          parsedJson = JSON.parse(cleaned.substring(firstBracket, lastBracket + 1));
        } catch {}
      }
    }
  }
  if (!parsedJson) {
    return { success: false, articles: [], error: "Failed to extract valid JSON from LLM string" };
  }
  // Handle case where LLM returned an array directly
  const envelope = Array.isArray(parsedJson)
    ? { articles: parsedJson }
    : typeof parsedJson === "object" && parsedJson !== null && "news" in parsedJson
      ? { articles: parsedJson.news }
      : parsedJson;
  const result = DistillResponseSchema.safeParse(envelope);
  if (!result.success) {
    const errorDetails = result.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join(", ");
    return { success: false, articles: [], error: `Zod validation failed: ${errorDetails}` };
  }
  return { success: true, articles: result.data.articles };
}
/**
 * Schema for proposing new forecast claims / prediction markets.
 */
export const ProposeClaimPayloadSchema = z.object({
  entityName: z.string().min(2, "Entity name is required").max(80),
  speaker: z.string().min(2, "Speaker/origin is required").max(100),
  quote: z.string().min(10, "Public quote must be at least 10 characters").max(500),
  claimedAt: z.string().min(4, "Claim date is required"),
  sourceUrl: z.string().url("Must be a valid source URL"),
  checkableMilestone: z
    .string()
    .min(15, "Milestone must be checkable and detailed (min 15 chars)")
    .max(500),
  resolutionDate: z.string().min(4, "Target resolution date is required"),
  resolutionAuthorityName: z.string().min(3, "Resolution authority is required").max(100),
  resolutionAuthorityUrl: z.string().url().optional().or(z.literal("")),
  resolutionCriteria: z.string().min(15, "Resolution criteria must be specified").max(600),
  category: z.enum(["ai_tech", "attention", "business_macro"]).optional().default("ai_tech"),
  observableTicker: z.string().optional(),
  observableUnit: z.string().optional(),
});
/**
 * Schema for statutory Section 5 takedown complaints (UK Defamation Act).
 */
export const Section5ComplaintPayloadSchema = z.object({
  signalId: z.string().min(1, "Signal ID is required"),
  complainantName: z.string().min(2, "Complainant name is required").max(120),
  complainantEmail: z.string().email("Valid email is required for Section 5 notice"),
  complainantJurisdiction: z.string().optional().default("UK"),
  complaintType: z.enum(["defamatory", "misquotation", "private_individual", "ip_nda", "other"]),
  defamatoryWords: z.string().min(5, "Specific offending words must be cited").max(1000),
  whyDefamatory: z.string().min(15, "Detailed factual basis for defamation is required").max(2000),
  requestedAction: z.enum(["takedown", "correction", "clarification"]).default("takedown"),
  truthDeclaration: z.literal(true, {
    message: "You must declare truthfulness under penalty of false representation",
  }),
});
