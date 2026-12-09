// =========================================================================
// WIGGLE ROOM: SOURCED CLAIM PROPOSAL & VERIFICATION PIPELINE
// Server-side endpoint for proposing and auto-verifying public sourced claims
// =========================================================================

import { ProposeClaimPayloadSchema } from "./_lib/schemas.js";

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default async function handler(req, res, supabase) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  // 1. Zod Schema Validation
  const parseResult = ProposeClaimPayloadSchema.safeParse(req.body);
  if (!parseResult.success) {
    const firstIssue = parseResult.error.issues[0];
    return res.status(400).json({
      status: "rejected",
      reason: firstIssue ? firstIssue.message : "Invalid claim proposal payload.",
    });
  }

  const payload = parseResult.data;
  const {
    entityName,
    speaker,
    quote,
    claimedAt,
    sourceUrl,
    checkableMilestone,
    resolutionDate,
    resolutionAuthorityName,
    resolutionAuthorityUrl,
    resolutionCriteria,
    category,
  } = payload;

  // 6. Safeguard: Flag subjective character judgments ("scam", "fraud", "overhyped") in milestone
  const defamatoryPattern = /\b(scam|fraud|fake|criminal|ponzi|swindler|con artist|cheat)\b/i;
  if (defamatoryPattern.test(checkableMilestone) || defamatoryPattern.test(quote)) {
    return res.status(200).json({
      status: "review",
      reason:
        "Contains flagged subjective character terminology. Wiggle Room tracks checkable empirical outcomes rather than subjective verdicts. This submission has been routed to editorial review.",
      slug: slugify(entityName),
    });
  }

  // 7. Dedupe & Signal Assembly
  const entitySlug = slugify(entityName);
  const milestoneSlug = slugify(checkableMilestone).slice(0, 30);
  const slug = `claim-${entitySlug}-${milestoneSlug}`;
  const now = new Date().toISOString();

  const parsedResDate = resolutionDate ? new Date(resolutionDate) : null;
  const closesAt =
    parsedResDate && !Number.isNaN(parsedResDate.getTime())
      ? parsedResDate.toISOString()
      : new Date(Date.now() + 90 * 86400000).toISOString();

  const horizonDays = Math.max(
    7,
    Math.round((new Date(closesAt).getTime() - Date.now()) / 86400000),
  );

  const dbSignal = {
    title: `${entityName.trim()}: ${checkableMilestone.trim()}`,
    slug,
    description: `Public claim made by ${speaker.trim()} on behalf of ${entityName.trim()}. Tracked against ${resolutionAuthorityName.trim()} benchmark.`,
    domain:
      category && ["ai_tech", "business_macro", "attention"].includes(category)
        ? category
        : "ai_tech",
    observable_source: "sec_edgar",
    observable_ticker: entityName.trim().toUpperCase(),
    observable_unit: "Probability",
    forecast_horizon_days: Number.isFinite(horizonDays) ? horizonDays : 90,
    current_value: 50.0,
    current_value_updated_at: now,
    status: "active",
    created_at: now,
    closes_at: closesAt,
    resolves_at: closesAt,
    source_claim: {
      quote: quote.trim(),
      speaker: speaker.trim(),
      sourceUrl: sourceUrl.trim(),
      claimedAt: claimedAt || now,
    },
    checkable_milestone: checkableMilestone.trim(),
    resolution_authority: {
      name: resolutionAuthorityName.trim(),
      url: typeof resolutionAuthorityUrl === "string" ? resolutionAuthorityUrl.trim() : undefined,
      criteria:
        typeof resolutionCriteria === "string"
          ? resolutionCriteria.trim()
          : `Verified publication by ${resolutionAuthorityName.trim()} before deadline.`,
    },
  };

  const newSignal = {
    ...dbSignal,
    sourceClaim: dbSignal.source_claim,
    resolutionAuthority: dbSignal.resolution_authority,
    checkableMilestone: dbSignal.checkable_milestone,
    observableSource: dbSignal.observable_source,
    observableTicker: dbSignal.observable_ticker,
    observableUnit: dbSignal.observable_unit,
    currentValue: dbSignal.current_value,
    id: `sig-claim-${entitySlug}-${Date.now().toString(36)}`,

    epistemicProbability: 50,
    rawCrowdProbability: 50,
    forecasterCount: 0,
    evidenceCount: 0,
  };

  let savedSignal = { ...newSignal };
  try {
    const { data: inserted, error: dbError } = await supabase
      .from("signals")
      .insert([dbSignal])
      .select("*")
      .maybeSingle();

    if (dbError) {
      return res
        .status(500)
        .json({ status: "error", error: "Your claim could not be saved. Please try again." });
    } else if (inserted) {
      savedSignal = {
        ...newSignal,
        id: inserted.id,
      };
    }
  } catch (err) {
    return res
      .status(500)
      .json({ status: "error", error: "Your claim could not be saved. Please try again." });
  }

  return res.status(200).json({
    status: "listed",
    slug,
    signal: savedSignal,
    message: `Claim tracked and listed. Empirical resolution authority: ${resolutionAuthorityName.trim()}.`,
  });
}
