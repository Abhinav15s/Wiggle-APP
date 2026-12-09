import { describe, it, expect } from "vitest";
import {
  DistilledArticleSchema,
  DistillResponseSchema,
  ProposeClaimPayloadSchema,
  Section5ComplaintPayloadSchema,
} from "../../wiggle/utils/schemas/distillationSchemas";
describe("DistilledArticleSchema Zod Validation", () => {
  it("validates a well-formed distilled article object", () => {
    const valid = {
      headline: "Bank of England Holds Interest Rates at 5.0% Amid Services Inflation",
      gist: [
        "The Monetary Policy Committee voted 8-1 to maintain the official bank rate at five percent.",
        "Core inflation remained persistent at 3.6 percent, driven primarily by hospitality and wage pressure.",
        "Governor Andrew Bailey indicated rate cuts remain contingent on continued cooling in services sector pricing.",
      ],
      take: "A cautious central bank playing defence while markets clamour for relief.",
      content:
        "The Bank of England held its benchmark interest rate steady today following a split vote.",
      classification: "BREAKING",
      topic: "Business",
      implied_direction: "no",
      implied_confidence: 75,
    };
    const parsed = DistilledArticleSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.headline).toBe(valid.headline);
      expect(parsed.data.gist.length).toBe(3);
      expect(parsed.data.implied_direction).toBe("no");
    }
  });
  it("rejects an article with empty gist array or short headline", () => {
    const invalid = {
      headline: "Hey", // too short (< 5 chars)
      gist: [], // empty (< 1 bullet)
      take: null,
      content: "Short content",
      classification: "POPULAR",
      topic: "Tech",
      implied_direction: "unclear",
      implied_confidence: 50,
    };
    const parsed = DistilledArticleSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
  });
  it("validates a complete distillation response envelope", () => {
    const envelope = {
      articles: [
        {
          headline: "NVIDIA Announces Blackwell Architecture Ultra-Server Deployment",
          gist: [
            "NVIDIA has officially initiated global mass shipments of its GB200 NVL72 server racks to hyperscale clients.",
            "The systems deliver up to thirty times faster real-time inference performance compared to previous H100 configurations.",
            "Initial volume availability will be distributed primarily to Microsoft, Google Cloud, and Amazon Web Services.",
          ],
          take: "Hardware hegemony continues unchallenged as enterprise demand shows zero signs of fatigue.",
          content:
            "NVIDIA announced broad delivery of its next-generation Blackwell artificial intelligence supercomputing platforms.",
          classification: "BREAKING",
          topic: "Tech",
          implied_direction: "yes",
          implied_confidence: 90,
        },
      ],
    };
    const parsed = DistillResponseSchema.safeParse(envelope);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.articles.length).toBe(1);
    }
  });
});
describe("Community Claim & Epistemic Payloads Validation", () => {
  it("validates a valid claim proposal payload", () => {
    const payload = {
      entityName: "Federal Reserve",
      speaker: "Jerome Powell",
      quote: "We will continue to assess incoming macroeconomic telemetry prior to any easing.",
      claimedAt: "2026-03-15",
      sourceUrl: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm",
      checkableMilestone: "Federal Reserve cuts Fed Funds rate upper bound below 3.50%",
      resolutionDate: "2026-12-31",
      resolutionAuthorityName: "Federal Reserve Board of Governors",
      resolutionAuthorityUrl: "https://www.federalreserve.gov",
      resolutionCriteria: "Resolves YES if target rate upper bound <= 3.50% by December 31 2026",
      category: "business_macro",
    };
    const parsed = ProposeClaimPayloadSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
  });
  it("rejects an invalid source URL in claim proposal", () => {
    const payload = {
      entityName: "Federal Reserve",
      speaker: "Jerome Powell",
      quote: "We will continue to assess incoming macroeconomic telemetry.",
      claimedAt: "2026-03-15",
      sourceUrl: "not-a-valid-url",
      checkableMilestone: "Federal Reserve cuts Fed Funds rate upper bound below 3.50%",
      resolutionDate: "2026-12-31",
      resolutionAuthorityName: "Federal Reserve Board",
      resolutionCriteria: "Resolves YES if target rate <= 3.50%",
    };
    const parsed = ProposeClaimPayloadSchema.safeParse(payload);
    expect(parsed.success).toBe(false);
  });
  it("validates Section 5 statutory complaint payload", () => {
    const complaint = {
      signalId: "sig-uk-budget-2026",
      complainantName: "HM Treasury Legal Representative",
      complainantEmail: "legal.review@hmtreasury.gov.uk",
      complainantJurisdiction: "UK",
      complaintType: "misquotation",
      defamatoryWords: "Official government budget plan includes 50% retroactive wealth levy.",
      whyDefamatory:
        "The proposal was an opposition policy proposal, misattributed as official Treasury policy.",
      requestedAction: "correction",
      truthDeclaration: true,
    };
    const parsed = Section5ComplaintPayloadSchema.safeParse(complaint);
    expect(parsed.success).toBe(true);
  });
});
