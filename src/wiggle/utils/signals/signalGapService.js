// =========================================================================
// WIGGLE SIGNALS: SIGNAL GAP & DIVERGENCE ANALYSIS ENGINE
// Computes multi-layer epistemic gap between observable data, crowd forecasts, and media
// =========================================================================
/**
 * Computes transparent, explainable divergence score (0–100).
 *
 * Explains how much the crowd forecast contradicts news media framing,
 * weighted by confidence and discounted when calibration reliability is low.
 */
export function calculateExplainableDivergenceScore(
  crowdDirection,
  crowdConfidence, // 0-100
  newsDirection,
  newsIntensity, // 0-100
  objectiveDirection,
  reliability,
) {
  let baseDisagreement = 0;
  if (newsIntensity > 0) {
    // 1. Crowd vs News Framing Comparison
    if (
      (crowdDirection === "up" && newsDirection === "down") ||
      (crowdDirection === "down" && newsDirection === "up")
    ) {
      // Direct contradiction between community forecast and media narrative
      baseDisagreement = 1.0;
    } else if (crowdDirection !== "flat" && newsDirection === "flat") {
      // Crowd sees strong directional move while news coverage is neutral/unclear
      baseDisagreement = 0.55;
    } else if (crowdDirection === "flat" && newsDirection !== "flat") {
      // Media reports sensational move while community consensus expects stability
      baseDisagreement = 0.5;
    } else {
      // Directionally aligned: crowd and news agree on direction
      baseDisagreement = 0.15;
    }
  } else {
    // 2. Fallback when no linked article exists: Compare Crowd vs Objective historical trend
    if (
      (crowdDirection === "up" && objectiveDirection === "down") ||
      (crowdDirection === "down" && objectiveDirection === "up")
    ) {
      // Crowd expects sharp reversal against current price action
      baseDisagreement = 0.85;
    } else if (crowdDirection !== objectiveDirection) {
      baseDisagreement = 0.4;
    } else {
      // Crowd expects trend continuation
      baseDisagreement = 0.1;
    }
  }
  // Scale by confidence levels (average confidence between crowd and news)
  const cConf = Math.max(0.1, crowdConfidence / 100);
  const nConf = newsIntensity > 0 ? Math.max(0.1, newsIntensity / 100) : cConf;
  const confidenceMultiplier = (cConf + nConf) / 2;
  // Calibration reliability discount factor
  const reliabilityMultiplier = reliability === "high" ? 1.0 : reliability === "medium" ? 0.8 : 0.6;
  const rawScore = baseDisagreement * confidenceMultiplier * reliabilityMultiplier * 100;
  return Math.max(5, Math.min(95, Math.round(rawScore)));
}
/**
 * Computes a real SignalGapBreakdown for an ObservableSignal.
 *
 * HARD RULE: Never fabricate or generate synthetic data.
 * If there are no community forecasts (forecasterCount === 0), returns undefined.
 */
export function computeSignalGap(signal, community, linkedArticle, domainCalibration) {
  // 1. Check data sufficiency: Requires real community forecasts and current value
  if (
    !community ||
    !community.forecasterCount ||
    community.forecasterCount < 1 ||
    community.p50 == null ||
    signal.currentValue == null ||
    signal.currentValue <= 0
  ) {
    return undefined;
  }
  const currentValue = signal.currentValue;
  // 2. Objective Signal: Compare with historical snapshot (~24h lookback)
  let recentChangePct = 0;
  if (signal.snapshots && signal.snapshots.length > 1) {
    const nowTime = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    let targetSnap = signal.snapshots[0];
    for (const snap of signal.snapshots) {
      const snapAge = nowTime - new Date(snap.capturedAt).getTime();
      if (snapAge <= oneDayMs) {
        targetSnap = snap;
        break;
      }
    }
    if (targetSnap && targetSnap.value > 0) {
      recentChangePct = Number(
        (((currentValue - targetSnap.value) / targetSnap.value) * 100).toFixed(2),
      );
    }
  } else if (signal.change24hPct != null) {
    recentChangePct = Number(signal.change24hPct.toFixed(2));
  }
  const objectiveDirection =
    recentChangePct > 0.25 ? "up" : recentChangePct < -0.25 ? "down" : "flat";
  // 3. Crowd Forecast: Delta, direction, and distribution confidence
  const deltaFromCurrent = Number(
    (((community.p50 - currentValue) / currentValue) * 100).toFixed(2),
  );
  const crowdDirection = deltaFromCurrent > 0.5 ? "up" : deltaFromCurrent < -0.5 ? "down" : "flat";
  const p10 = community.p10 ?? community.p50;
  const p90 = community.p90 ?? community.p50;
  const spreadRatio = Math.abs(p90 - p10) / Math.max(Math.abs(currentValue), 1e-6);
  // Tighter P90-P10 band indicates higher community consensus confidence
  const confidence = Math.round(Math.max(0, Math.min(1, 1 - spreadRatio)) * 100);
  // 4. News Attention: Implied framing from linked article
  let newsDirection = "flat";
  let newsIntensity = 0;
  let headlineSample = undefined;
  if (linkedArticle && linkedArticle.headline) {
    headlineSample = linkedArticle.headline;
    if (linkedArticle.impliedDirection === "yes") newsDirection = "up";
    else if (linkedArticle.impliedDirection === "no") newsDirection = "down";
    else newsDirection = "flat";
    newsIntensity = linkedArticle.impliedConfidence != null ? linkedArticle.impliedConfidence : 50;
  }
  // 5. Calibration: Track record reliability
  const avgBrier = domainCalibration?.avgScore ?? 0.15;
  const sampleSize = domainCalibration?.sampleSize ?? community.forecasterCount;
  let reliability = "low";
  if (sampleSize >= 5 && avgBrier <= 0.1) {
    reliability = "high";
  } else if (sampleSize >= 2 && avgBrier <= 0.2) {
    reliability = "medium";
  } else {
    reliability = "low";
  }
  // 6. Score: Explainable divergence computation
  const score = calculateExplainableDivergenceScore(
    crowdDirection,
    confidence,
    newsDirection,
    newsIntensity,
    objectiveDirection,
    reliability,
  );
  return {
    score,
    newsAttention: {
      direction: newsDirection,
      intensity: newsIntensity,
      headlineSample,
    },
    crowdForecast: {
      direction: crowdDirection,
      p50: community.p50,
      deltaFromCurrent,
      confidence,
    },
    objectiveSignal: {
      direction: objectiveDirection,
      recentChangePct,
      currentValue,
    },
    calibration: {
      reliability,
      avgBrier,
      sampleSize,
    },
  };
}
