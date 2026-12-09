import { describe, it, expect } from "vitest";
import {
  pinballLoss,
  meanPinballLoss,
  multiQuantileScore,
  brierScore,
  brierSkillScore,
  computeCalibrationMetrics,
} from "../../wiggle/utils/signals/scoringRules";
describe("Pinball Loss (Quantile Loss) Oracle", () => {
  it("yields zero loss when prediction exactly matches actual outcome", () => {
    expect(pinballLoss(100, 100, 0.5)).toBe(0);
    expect(pinballLoss(50, 50, 0.1)).toBe(0);
    expect(pinballLoss(75, 75, 0.9)).toBe(0);
  });
  it("computes symmetric median absolute error for alpha = 0.5", () => {
    // Underprediction: y = 10, q = 6 => alpha * (y - q) = 0.5 * 4 = 2.0
    expect(pinballLoss(10, 6, 0.5)).toBeCloseTo(2.0, 5);
    // Overprediction: y = 6, q = 10 => (1 - alpha) * (q - y) = 0.5 * 4 = 2.0
    expect(pinballLoss(6, 10, 0.5)).toBeCloseTo(2.0, 5);
  });
  it("penalizes asymmetric underprediction heavily for high quantiles (alpha = 0.9)", () => {
    // Underprediction: y = 10, q = 5, alpha = 0.9 => 0.9 * 5 = 4.5
    expect(pinballLoss(10, 5, 0.9)).toBeCloseTo(4.5, 5);
    // Overprediction: y = 5, q = 10, alpha = 0.9 => (1 - 0.9) * 5 = 0.5
    expect(pinballLoss(5, 10, 0.9)).toBeCloseTo(0.5, 5);
  });
  it("penalizes asymmetric overprediction heavily for low quantiles (alpha = 0.1)", () => {
    // Underprediction: y = 10, q = 5, alpha = 0.1 => 0.1 * 5 = 0.5
    expect(pinballLoss(10, 5, 0.1)).toBeCloseTo(0.5, 5);
    // Overprediction: y = 5, q = 10, alpha = 0.1 => (1 - 0.1) * 5 = 4.5
    expect(pinballLoss(5, 10, 0.1)).toBeCloseTo(4.5, 5);
  });
  it("computes mean pinball loss across vectors matching scikit-learn oracle", () => {
    const yTrue = [10, 20, 30, 40];
    const yPred = [12, 18, 35, 40];
    // Errors:
    // i=0: y=10, q=12 (over) => 0.5 * 2 = 1.0
    // i=1: y=20, q=18 (under) => 0.5 * 2 = 1.0
    // i=2: y=30, q=35 (over) => 0.5 * 5 = 2.5
    // i=3: y=40, q=40 (exact) => 0.0
    // Mean = (1 + 1 + 2.5 + 0) / 4 = 1.125
    expect(meanPinballLoss(yTrue, yPred, 0.5)).toBeCloseTo(1.125, 5);
  });
  it("throws RangeError when alpha is outside (0, 1)", () => {
    expect(() => pinballLoss(10, 5, 0)).toThrow(RangeError);
    expect(() => pinballLoss(10, 5, 1)).toThrow(RangeError);
    expect(() => pinballLoss(10, 5, 1.5)).toThrow(RangeError);
  });
});
describe("Multi-Quantile Normalized Loss & Calibration Skill", () => {
  it("correctly normalizes continuous quantile loss across asset scales", () => {
    const btcActual = 60000;
    const btcForecast = { p10: 55000, p50: 62000, p90: 70000 };
    const btcResult = multiQuantileScore(btcActual, btcForecast);
    expect(btcResult.rawLoss).toBeGreaterThan(0);
    expect(btcResult.normalizedLoss).toBeLessThan(1.0);
    expect(btcResult.calibrationSkill).toBeGreaterThan(0);
    expect(btcResult.calibrationSkill).toBeLessThanOrEqual(100);
  });
  it("awards near 100 skill when forecast is exceptionally calibrated", () => {
    const actual = 100;
    const accurateForecast = { p10: 98, p50: 100, p90: 102 };
    const result = multiQuantileScore(actual, accurateForecast);
    expect(result.calibrationSkill).toBeGreaterThan(90);
  });
});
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
