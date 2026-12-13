import { describe, it, expect } from "vitest";
import {
  calculateExplainableDivergenceScore,
  computeSignalGap,
} from "../../wiggle/utils/signals/signalGapService";
describe("Signal Gap & Divergence Engine", () => {
  it("computes high divergence score when crowd directly contradicts news narrative", () => {
    // Crowd is strongly UP (bullish 85% confidence), News reports crash/DOWN (intensity 85%)
    const score = calculateExplainableDivergenceScore("up", 85, "down", 85, "up", "high");
    // Contradiction baseDisagreement (1.0) * conf (0.85) * rel (1.0) = 85
    expect(score).toBeGreaterThanOrEqual(75);
    expect(score).toBeLessThanOrEqual(95);
  });
  it("computes low divergence score when crowd and news are directionally aligned", () => {
    // Both crowd and news agree the asset is moving UP
    const score = calculateExplainableDivergenceScore("up", 80, "up", 80, "up", "high");
    // Alignment baseDisagreement (0.15) * conf (0.80) * rel (1.0) = ~12
    expect(score).toBeLessThan(25);
  });
  it("applies reliability discount factor when track record reliability is low", () => {
    const highScore = calculateExplainableDivergenceScore(
      "up",
      80,
      "down",
      80,
      "up",
      "high", // 1.0 multiplier
    );
    const lowReliabilityScore = calculateExplainableDivergenceScore(
      "up",
      80,
      "down",
      80,
      "up",
      "low", // 0.6 multiplier
    );
    expect(lowReliabilityScore).toBeLessThan(highScore);
  });
  it("returns undefined if community forecaster count is zero (Zero-Fabrication rule)", () => {
    const gap = computeSignalGap(
      {
        currentValue: 100,
        change24hPct: 2.5,
        domain: "business_macro",
      },
      {
        forecasterCount: 0,
        yesCount: 0,
        noCount: 0,
      },
    );
    expect(gap).toBeUndefined();
  });
  it("returns rich breakdown when real forecaster data is present", () => {
    const gap = computeSignalGap(
      {
        currentValue: 100,
        change24hPct: 1.2,
        domain: "business_macro",
      },
      {
        forecasterCount: 8,
        yesCount: 7,
        noCount: 1,
      },
      {
        headline: "Market Analysts Expect Tech Valuations to Plunge",
        impliedDirection: "no",
        impliedConfidence: 70,
      },
      {
        avgScore: 0.08,
        sampleSize: 10,
      },
    );
    expect(gap).toBeDefined();
    if (gap) {
      expect(gap.crowdForecast.direction).toBe("up");
      expect(gap.newsAttention.direction).toBe("down");
      expect(gap.calibration.reliability).toBe("high");
      expect(gap.score).toBeGreaterThan(40);
    }
  });
});
