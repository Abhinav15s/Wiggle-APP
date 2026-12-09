// =========================================================================
// WIGGLE SIGNALS: PROPER SCORING RULES & FORECAST CALIBRATION ENGINE
// Reference: Metaculus scoring, Gneiting & Raftery (2007) Proper Scoring Rules,
// and scikit-learn mean_pinball_loss oracle.
// =========================================================================
/**
 * Computes pinball loss (quantile loss) for a single scalar forecast.
 * Matches scikit-learn's mean_pinball_loss exactly:
 *   L_alpha(y, q) = max(alpha * (y - q), (alpha - 1) * (y - q))
 *
 * @param yActual The true resolved value
 * @param qPred The predicted quantile value
 * @param alpha The target quantile level in (0, 1) (e.g. 0.1 for p10, 0.5 for median)
 */
export function pinballLoss(yActual, qPred, alpha) {
  if (alpha <= 0 || alpha >= 1) {
    throw new RangeError(`Quantile alpha must be in (0, 1), received: ${alpha}`);
  }
  const delta = yActual - qPred;
  return Math.max(alpha * delta, (alpha - 1) * delta);
}
/**
 * Computes mean pinball loss across an array of samples.
 * Direct equivalent of scikit-learn's mean_pinball_loss(y_true, y_pred, alpha=alpha).
 */
export function meanPinballLoss(yTrue, yPred, alpha) {
  if (yTrue.length === 0 || yTrue.length !== yPred.length) {
    throw new Error("Arrays yTrue and yPred must be non-empty and of identical length");
  }
  let sum = 0;
  for (let i = 0; i < yTrue.length; i++) {
    sum += pinballLoss(yTrue[i], yPred[i], alpha);
  }
  return sum / yTrue.length;
}
/**
 * Computes normalized pinball loss for multi-quantile continuous forecast [p10, p50, p90].
 * Normalizes by actual value scale to ensure scores are comparable across diverse assets
 * (e.g. Bitcoin at $60,000 vs Fed Funds rate at 4.25%).
 *
 * @param yActual The resolved scalar value
 * @param forecast Quantile predictions { p10, p50, p90 }
 * @param scale Optional custom scale divisor. Defaults to Math.max(Math.abs(yActual), 1e-6)
 */
export function multiQuantileScore(yActual, forecast, scale) {
  const p10Loss = pinballLoss(yActual, forecast.p10, 0.1);
  const p50Loss = pinballLoss(yActual, forecast.p50, 0.5);
  const p90Loss = pinballLoss(yActual, forecast.p90, 0.9);
  const rawLoss = (p10Loss + p50Loss + p90Loss) / 3;
  const divisor = scale != null && scale > 0 ? scale : Math.max(Math.abs(yActual), 1e-6);
  const normalizedLoss = rawLoss / divisor;
  // Transform normalized loss into an intuitive 0-100 skill score
  // normalizedLoss of 0 => 100 skill
  // normalizedLoss of 0.25 (25% relative error) => ~50 skill
  const calibrationSkill = Math.max(0, Math.min(100, Math.round(100 / (1 + 4 * normalizedLoss))));
  return {
    rawLoss,
    normalizedLoss,
    p10Loss,
    p50Loss,
    p90Loss,
    calibrationSkill,
  };
}
/**
 * Computes Brier Score for binary outcomes.
 *   BS = (p - y)^2 where y in {0, 1} and p in [0, 1].
 * Perfect score is 0; complete disagreement is 1.
 */
export function brierScore(probability, actualOutcome) {
  const p = Math.max(0, Math.min(1, probability));
  return Math.pow(p - actualOutcome, 2);
}
/**
 * Computes Mean Brier Score across a set of binary predictions.
 */
export function meanBrierScore(predictions, outcomes) {
  if (predictions.length === 0 || predictions.length !== outcomes.length) {
    throw new Error("Predictions and outcomes must be non-empty and matching in size");
  }
  let sum = 0;
  for (let i = 0; i < predictions.length; i++) {
    sum += brierScore(predictions[i], outcomes[i]);
  }
  return sum / predictions.length;
}
/**
 * Computes Brier Skill Score (BSS) relative to a reference/climatology forecast.
 * BSS = 1 - (BS_forecaster / BS_reference)
 * If BS_reference is omitted, defaults to 0.25 (uninformative 50/50 prior).
 *
 * A positive BSS means the forecaster outperforms random coin toss.
 * BSS of 1.0 means perfect accuracy.
 */
export function brierSkillScore(forecasterMeanBrier, referenceMeanBrier = 0.25) {
  if (referenceMeanBrier <= 0) return 0;
  return 1 - forecasterMeanBrier / referenceMeanBrier;
}
/**
 * Computes Expected Calibration Error (ECE) and returns calibration buckets.
 * Partitions predictions into discrete bins and measures average gap between
 * forecast confidence and observed empirical frequency.
 *
 * @param predictions Array of predicted probabilities [0, 1]
 * @param outcomes Array of true binary outcomes (0 or 1)
 * @param binCount Number of calibration bins (default: 5)
 */
export function computeCalibrationMetrics(predictions, outcomes, binCount = 5) {
  if (predictions.length === 0 || predictions.length !== outcomes.length) {
    throw new Error("Predictions and outcomes must be non-empty and of equal length");
  }
  const N = predictions.length;
  const binSize = 1.0 / binCount;
  const bins = [];
  let weightedEceSum = 0;
  for (let b = 0; b < binCount; b++) {
    const min = b * binSize;
    const max = (b + 1) * binSize;
    const range = `${Math.round(min * 100)}-${Math.round(max * 100)}%`;
    const indices = [];
    for (let i = 0; i < N; i++) {
      const p = predictions[i];
      if (b === binCount - 1 ? p >= min && p <= max : p >= min && p < max) {
        indices.push(i);
      }
    }
    if (indices.length === 0) {
      bins.push({
        range,
        min,
        max,
        predictedAvg: (min + max) / 2,
        actualFrequency: 0,
        count: 0,
      });
      continue;
    }
    let predSum = 0;
    let actualSum = 0;
    for (const idx of indices) {
      predSum += predictions[idx];
      actualSum += outcomes[idx];
    }
    const predictedAvg = predSum / indices.length;
    const actualFrequency = actualSum / indices.length;
    const count = indices.length;
    weightedEceSum += (count / N) * Math.abs(actualFrequency - predictedAvg);
    bins.push({
      range,
      min,
      max,
      predictedAvg: Math.round(predictedAvg * 1000) / 1000,
      actualFrequency: Math.round(actualFrequency * 1000) / 1000,
      count,
    });
  }
  const meanBrier = meanBrierScore(predictions, outcomes);
  return {
    ece: Math.round(weightedEceSum * 10000) / 10000,
    bins,
    meanBrier: Math.round(meanBrier * 10000) / 10000,
  };
}
