import { describe, it, expect } from "vitest";
import {
  brierScore,
  brierSkillScore,
  computeCalibrationMetrics,
} from "../../wiggle/utils/signals/scoringRules";
describe("Brier Scoring & Calibration Metrics", () => {
  it("computes exact Brier score for binary outcomes", () => {
    expect(brierScore(1.0, 1)).toBe(0);
    expect(brierScore(0.0, 0)).toBe(0);
    expect(brierScore(0.8, 1)).toBeCloseTo(0.04, 5);
    expect(brierScore(0.8, 0)).toBeCloseTo(0.64, 5);
  });
  it("calculates positive Brier Skill Score against 0.25 naive prior", () => {
    const goodForecasterBrier = 0.1;
    const bss = brierSkillScore(goodForecasterBrier);
    expect(bss).toBeCloseTo(0.6, 4); // 1 - (0.10 / 0.25) = 0.60
  });
  it("computes Expected Calibration Error and buckets", () => {
    const predictions = [0.1, 0.15, 0.5, 0.55, 0.85, 0.9];
    const outcomes = [0, 0, 1, 0, 1, 1];
    const result = computeCalibrationMetrics(predictions, outcomes, 5);
    expect(result.bins.length).toBe(5);
    expect(result.ece).toBeGreaterThanOrEqual(0);
    expect(result.ece).toBeLessThanOrEqual(1);
    expect(result.meanBrier).toBeGreaterThan(0);
  });
});
