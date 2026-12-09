// =========================================================================
// WIGGLE ROOM: UK SECTION 5 NOTICE OF COMPLAINT HANDLER
// Defamation (Operators of Websites) Regulations 2013 Statutory Compliance
// =========================================================================

import { calculateSection5Deadline, generateComplaintReference } from "./_lib/section5.js";
import { Section5ComplaintPayloadSchema } from "./_lib/schemas.js";

export default async function handler(req, res, supabase) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  // 1. Zod Schema Validation for Defamation Regulations
  const parseResult = Section5ComplaintPayloadSchema.safeParse(req.body);
  if (!parseResult.success) {
    const firstIssue = parseResult.error.issues[0];
    return res.status(400).json({
      success: false,
      error: firstIssue ? firstIssue.message : "Invalid Section 5 complaint notice payload.",
    });
  }

  const payload = parseResult.data;
  const {
    signalId,
    complainantName,
    complainantEmail,
    complainantJurisdiction,
    complaintType,
    defamatoryWords,
    whyDefamatory,
    requestedAction,
    truthDeclaration,
  } = payload;

  // 2. Compute 48-hour working-hours deadline (excluding weekends and UK bank holidays)
  const receivedAt = new Date();
  const deadlineInfo = calculateSection5Deadline(receivedAt);
  const complaintId = generateComplaintReference();

  const record = {
    id: complaintId,
    signal_id: signalId || null,
    user_id: req.userId || null,
    complainant_name: complainantName.trim(),
    complainant_email: complainantEmail.trim().toLowerCase(),
    complainant_jurisdiction: complainantJurisdiction?.trim() || "United Kingdom",
    complaint_type: complaintType || "defamatory",
    defamatory_words: defamatoryWords.trim(),
    why_defamatory: whyDefamatory.trim(),
    requested_action: requestedAction || "takedown",
    status: "received",
    received_at: receivedAt.toISOString(),
    deadline_48h: deadlineInfo.deadlineIso,
  };

  try {
    const { error: dbError } = await supabase.from("signal_complaints").insert([record]);
    if (dbError) {
      return res
        .status(500)
        .json({ success: false, error: "Your notice could not be recorded. Please try again." });
    }
  } catch (err) {
    return res
      .status(500)
      .json({ success: false, error: "Your notice could not be recorded. Please try again." });
  }

  return res.status(200).json({
    success: true,
    complaintId,
    receivedAt: receivedAt.toISOString(),
    deadline48h: deadlineInfo.deadlineIso,
    deadlineFormatted: deadlineInfo.deadlineFormatted,
    hoursRemaining: deadlineInfo.hoursRemaining,
    message: `Notice of Complaint received. Under the UK Defamation (Operators of Websites) Regulations 2013, our response SLA is within 48 working hours (${deadlineInfo.deadlineFormatted}). Reference: ${complaintId}.`,
  });
}
