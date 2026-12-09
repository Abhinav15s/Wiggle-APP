import { z } from "zod";

/**
 * Schema for proposing new forecast claims / prediction markets.
 */
export const ProposeClaimPayloadSchema = z.object({
  entityName: z.string().min(2, "Entity name must be at least 2 characters").max(80),
  speaker: z.string().min(2, "Speaker attribution must be specified").max(100),
  quote: z
    .string()
    .min(10, "Quote must be at least 10 characters of public verbatim text")
    .max(500),
  claimedAt: z.string().min(4, "Claim date is required").optional(),
  sourceUrl: z
    .string()
    .url("A valid public source URL (http:// or https://) is strictly required."),
  checkableMilestone: z
    .string()
    .min(
      15,
      "Checkable milestone must be specific and checkable against an external benchmark (minimum 15 characters)",
    )
    .max(500),
  resolutionDate: z.string().min(4, "Target resolution date is required").optional(),
  resolutionAuthorityName: z.string().min(2, "Resolution authority is required").max(100),
  resolutionAuthorityUrl: z.string().url().optional().or(z.literal("")),
  resolutionCriteria: z
    .string()
    .min(15, "Resolution criteria must be specified")
    .max(600)
    .optional(),
  category: z.enum(["ai_tech", "attention", "business_macro"]).optional().default("ai_tech"),
  observableTicker: z.string().optional(),
  observableUnit: z.string().optional(),
});

/**
 * Schema for statutory Section 5 takedown complaints (UK Defamation Act).
 */
export const Section5ComplaintPayloadSchema = z.object({
  signalId: z.string().optional().nullable(),
  complainantName: z
    .string()
    .min(2, "Statutory Notice requires a valid complainant name under Section 5(6)(a).")
    .max(120),
  complainantEmail: z
    .string()
    .email("Statutory Notice requires a valid contact email under Section 5(6)(b)."),
  complainantJurisdiction: z.string().optional().default("United Kingdom"),
  complaintType: z
    .enum(["defamatory", "misquotation", "private_individual", "ip_nda", "other"])
    .optional()
    .default("defamatory"),
  defamatoryWords: z
    .string()
    .min(5, "Notice must specify the exact words complained of under Section 5(6)(c).")
    .max(1000),
  whyDefamatory: z
    .string()
    .min(10, "Notice must set out why the words are defamatory/inaccurate under Section 5(6)(d).")
    .max(2000),
  requestedAction: z
    .enum(["takedown", "correction", "clarification"])
    .optional()
    .default("takedown"),
  truthDeclaration: z.literal(true, {
    message: "Declaration of truth is required under Section 5 notice regulations.",
  }),
});
