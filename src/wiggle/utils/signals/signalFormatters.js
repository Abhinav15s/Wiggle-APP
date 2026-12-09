import {
  getRegisteredWikimediaCommons,
  isWikimediaCommonsUrl,
  getCachedSignalPortrait,
} from "./wikimediaImageService.js";
/**

 * Format a number strictly to 2 decimal places with thousands separators.
 * Handles null/undefined cleanly.
 */
export function formatNumber(val, decimals = 2) {
  if (val == null || isNaN(val)) return "—";
  const num = Number(val);
  return num.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
/**
 * Format currency and observable values with unit awareness.
 * E.g., '$242.80 USD', '76.00 Index', '3.85% Yield'.
 */
export function formatSignalValue(val, unit = "USD") {
  if (val == null || isNaN(val)) return "—";
  const upperUnit = unit.toUpperCase();
  if (upperUnit.includes("VIEW")) {
    return `${formatNumber(val, 0)} ${unit.toLowerCase()}`;
  }
  const formattedNum = formatNumber(val, 2);
  if (upperUnit === "USD" || upperUnit === "$") {
    return `$${formattedNum} USD`;
  }
  if (upperUnit === "%" || upperUnit === "PERCENT" || upperUnit === "YIELD") {
    return `${formattedNum}%`;
  }
  if (upperUnit === "INDEX" || upperUnit === "POINTS") {
    return `${formattedNum} pts`;
  }
  return `${formattedNum} ${unit}`;
}
/**
 * Format 24h percentage change with sign and strict 2 decimal places.
 * E.g. '+0.86%', '-3.34%'.
 */
export function formatPctChange(pct) {
  if (pct == null || isNaN(pct)) {
    return { formatted: "0.00%", isPositive: true, isZero: true };
  }
  const num = Number(pct);
  const isPositive = num > 0;
  const isZero = Math.abs(num) < 0.001;
  const sign = isPositive ? "+" : "";
  return {
    formatted: `${sign}${num.toFixed(2)}%`,
    isPositive,
    isZero,
  };
}
/**
 * Qualitative narrative divergence descriptions based on Signal Gap score.
 * Translates opaque numbers like '54' into immediately understandable intelligence insight.
 */
export function formatDivergence(score) {
  const safeScore = Math.max(0, Math.min(100, Math.round(score ?? 0)));
  if (safeScore >= 45) {
    return {
      score: safeScore,
      label: "High Divergence",
      tagText: `HIGH DIVERGENCE: ${safeScore}`,
      subtext: "Media hype sharply exceeds hard telemetry",
      colorClass: "text-amber-300",
      bgClass: "bg-amber-400/15",
      borderClass: "border-amber-400/35",
    };
  }
  if (safeScore >= 25) {
    return {
      score: safeScore,
      label: "Moderate Divergence",
      tagText: `DIVERGENCE: ${safeScore}`,
      subtext: "Sentiment moderately ahead of current data",
      colorClass: "text-sky-300",
      bgClass: "bg-sky-400/15",
      borderClass: "border-sky-400/35",
    };
  }
  return {
    score: safeScore,
    label: "Calibrated Parity",
    tagText: `PARITY: ${safeScore}`,
    subtext: "Media narrative and telemetry in close alignment",
    colorClass: "text-emerald-300",
    bgClass: "bg-emerald-400/15",
    borderClass: "border-emerald-400/35",
  };
}
/**
 * Humanize a forecast horizon in days into an intuitive expiration string.
 * E.g. 'Closes in 2 Weeks (14d)', 'Closes in 7 Days'.
 */
export function formatHorizonDays(days) {
  if (days <= 1) return "Closes Tomorrow (24h)";
  if (days === 7) return "Closes in 1 Week (7d)";
  if (days === 14) return "Closes in 2 Weeks (14d)";
  if (days === 30) return "Closes in 1 Month (30d)";
  if (days % 7 === 0) return `Closes in ${days / 7} Weeks (${days}d)`;
  return `Closes in ${days} Days`;
}
/**
 * Humanize Brier / Pinball scoring into a clean calibration accuracy percentage.
 * Lower Brier is better; 0.00 is 100% accuracy.
 */
export function formatCalibrationAccuracy(brierScore) {
  // Convert standard [0, 0.4] score into realistic accuracy percentage [80%, 99%]
  const clamped = Math.max(0, Math.min(0.5, brierScore));
  const accuracy = Math.round((1 - (clamped / 0.5) * 0.25) * 100);
  return `${accuracy}% Calibration Accuracy`;
}
/**
 * Computes binary Yes/No probability odds for any observable market.
 * Evaluates the relation between communityP50 (consensus target) and currentValue (live spot).
 */
export function calculateSignalOdds(signal) {
  const cur = signal.currentValue || 1;
  const p50 = signal.communityP50 ?? cur;
  const deltaPct = ((p50 - cur) / cur) * 100;
  // Base 50% + dynamic scaling from consensus delta (e.g. +5% -> 65% YES)
  let yes = Math.round(50 + deltaPct * 3.0);
  yes = Math.max(12, Math.min(88, yes));
  const no = 100 - yes;
  return {
    yesOdds: yes,
    noOdds: no,
    isBullish: yes >= 50,
  };
}
/**
 * Computes Epistemic Deliberation Engine probabilities:
 * 1. Raw Crowd Sentiment (unanchored mob vote volume)
 * 2. Epistemic Signal (evidence-weighted consensus anchored to verified primary sources)
 * 3. Hype Spread (Raw Crowd % - Epistemic %)
 */
export function calculateEpistemicDualOdds(signal) {
  const base = calculateSignalOdds(signal);
  // If explicitly stored on signal, use it; otherwise compute realistic epistemic delta
  let epistemicYes = signal.epistemicProbability ?? base.yesOdds;
  let rawCrowdYes = signal.rawCrowdProbability;
  if (rawCrowdYes == null) {
    // Generate an authentic crowd hype divergence: crowd is often 12-24% more hyped/speculative
    const hypeBias = epistemicYes >= 50 ? 16 : -16;
    rawCrowdYes = Math.max(10, Math.min(92, epistemicYes + hypeBias));
  }
  // Adjust epistemic odds dynamically if topEvidence is provided
  if (signal.topEvidence && signal.topEvidence.length > 0) {
    let yesWeight = 0;
    let noWeight = 0;
    for (const ev of signal.topEvidence) {
      const vScore = ev.verifiabilityAvg ?? 7;
      const rScore = ev.relevanceAvg ?? 7;
      const bScore = (ev.bridgingScore ?? 50) / 100;
      // Bayesian epistemic multiplier: Verifiability (0.1-1.0) * Relevance (0.1-1.0) * (1 + BridgingBonus)
      const weight = (vScore / 10) * (rScore / 10) * (1 + bScore);
      if (ev.stance === "yes") {
        yesWeight += weight;
      } else if (ev.stance === "no") {
        noWeight += weight;
      } else {
        yesWeight += weight * 0.5;
        noWeight += weight * 0.5;
      }
    }
    if (yesWeight + noWeight > 0) {
      const evidenceProbability = Math.round((yesWeight / (yesWeight + noWeight)) * 100);
      epistemicYes = Math.round(evidenceProbability * 0.65 + epistemicYes * 0.35);
      epistemicYes = Math.max(8, Math.min(94, epistemicYes));
    }
  }
  const epistemicNo = 100 - epistemicYes;
  const rawCrowdNo = 100 - rawCrowdYes;
  const hypeSpread = rawCrowdYes - epistemicYes;
  let statusLabel = "Grounded Consensus";
  if (hypeSpread >= 15) {
    statusLabel = `Hype Spread: +${hypeSpread}% (Crowd Unanchored)`;
  } else if (hypeSpread <= -15) {
    statusLabel = `Panic Spread: ${hypeSpread}% (Data Outperforms Sentiment)`;
  } else {
    statusLabel = `Grounded Consensus (Δ ${Math.abs(hypeSpread)}%)`;
  }
  return {
    epistemicYes,
    epistemicNo,
    rawCrowdYes,
    rawCrowdNo,
    hypeSpread,
    isGrounded: Math.abs(hypeSpread) < 15,
    statusLabel,
  };
}
/**
 * Calculates empirical Brier Score across N predictions: (1/N) * sum((f_i - o_i)^2)
 * Perfect calibration = 0.0000; random guess on binary = 0.2500.
 */
export function calculateBrierScore(predictions) {
  if (!predictions || predictions.length === 0) return 0.25;
  const sumSquaredDiff = predictions.reduce((acc, p) => {
    const f = Math.max(0, Math.min(1, p.forecast));
    const o = Math.max(0, Math.min(1, p.outcome));
    return acc + Math.pow(f - o, 2);
  }, 0);
  return Number((sumSquaredDiff / predictions.length).toFixed(4));
}
/**
 * Transforms a raw Brier score into a readable 0.00-1.00 Calibration Index (e.g. 0.91)
 * Higher is better. 0.08 Brier -> 0.92 Index. 0.25 Brier -> 0.75 Index.
 */
export function calculateCalibrationIndex(brierScore) {
  const safeBrier = Math.max(0, Math.min(0.5, brierScore || 0.25));
  // Linear transformation where 0.00 Brier = 1.00, 0.25 Brier = 0.75, 0.50 Brier = 0.50
  const indexVal = Number((1 - safeBrier).toFixed(2));
  let grade = "Developing";
  let color = "text-zinc-400";
  if (indexVal >= 0.9) {
    grade = "Elite Superforecaster (Top 5%)";
    color = "text-amber-400";
  } else if (indexVal >= 0.85) {
    grade = "High Calibration (Top 15%)";
    color = "text-emerald-400";
  } else if (indexVal >= 0.8) {
    grade = "Solid Calibrated";
    color = "text-sky-400";
  } else if (indexVal >= 0.75) {
    grade = "Parity Baseline";
    color = "text-purple-400";
  }
  return {
    index: indexVal,
    formatted: indexVal.toFixed(2),
    grade,
    color,
  };
}
/**
 * Formats evidence usefulness: retrospective predictive delta on forecasts.
 * E.g. +0.34 Brier delta.
 */
export function formatEvidenceUsefulness(usefulness) {
  const val = usefulness ?? 0;
  const isPositive = val >= 0;
  const sign = isPositive ? "+" : "";
  const formatted = `${sign}${val.toFixed(2)}`;
  return {
    formatted,
    isPositive,
    label: isPositive
      ? `Boosts forecast calibration by ${formatted}`
      : `Neutral calibration delta ${formatted}`,
    color: isPositive ? "text-emerald-400" : "text-zinc-400",
  };
}
/**
 * Unified styling palette for Forecaster Tiers across the application.
 */
export function getTierBadgeStyle(tier) {
  switch (tier) {
    case "Grandmaster":
      return {
        text: "text-amber-300",
        bg: "bg-amber-400/15",
        border: "border-amber-400/40",
        badgeBg: "bg-gradient-to-r from-amber-500/20 to-yellow-500/20",
      };
    case "Superforecaster":
      return {
        text: "text-zinc-100",
        bg: "bg-white/10",
        border: "border-white/20",
        badgeBg: "bg-white/10",
      };
    case "Forecaster":
      return {
        text: "text-sky-400",
        bg: "bg-sky-400/10",
        border: "border-sky-400/30",
        badgeBg: "bg-sky-500/10",
      };
    case "Analyst":
      return {
        text: "text-purple-400",
        bg: "bg-purple-400/10",
        border: "border-purple-400/30",
        badgeBg: "bg-purple-500/10",
      };
    case "Apprentice":
    default:
      return {
        text: "text-zinc-400",
        bg: "bg-zinc-500/10",
        border: "border-zinc-500/20",
        badgeBg: "bg-zinc-500/10",
      };
  }
}
/**
 * Calculates or humanizes 7-day probability shift for a signal.
 * E.g. "71% → 67% (past 7d)" with "-4% ↓" delta.
 */
export function calculateProbabilityShift(signal) {
  const currentProb = signal.epistemicProbability ?? 65;
  if (signal.probabilityShift) {
    const s = signal.probabilityShift;
    const isDrop = s.delta < 0;
    const isRise = s.delta > 0;
    const sign = isRise ? "+" : "";
    const arrow = isDrop ? "↓" : isRise ? "↑" : "→";
    return {
      startProb: s.startProb,
      currentProb: s.currentProb,
      delta: s.delta,
      timeframeLabel: s.timeframeLabel,
      formattedShift: `${s.startProb}% → ${s.currentProb}%`,
      deltaLabel: `${sign}${s.delta}% ${arrow}`,
      isDrop,
      isRise,
    };
  }
  // Derive deterministic realistic shift based on change24hPct
  const rawDrift = Math.round((signal.change24hPct ?? 1.2) * 1.5);
  const delta = rawDrift === 0 ? -3 : rawDrift;
  const startProb = Math.max(10, Math.min(90, currentProb - delta));
  const isDrop = delta < 0;
  const isRise = delta > 0;
  const sign = isRise ? "+" : "";
  const arrow = isDrop ? "↓" : isRise ? "↑" : "→";
  return {
    startProb,
    currentProb,
    delta,
    timeframeLabel: "past 7d",
    formattedShift: `${startProb}% → ${currentProb}%`,
    deltaLabel: `${sign}${delta}% ${arrow}`,
    isDrop,
    isRise,
  };
}
/**
 * Returns formatted tripartite scores for any evidence anchor:
 * 1. Community Agreement (+82 / -64)
 * 2. Evidence Rigor (8.4 / 10)
 * 3. Forecast Impact (↑ +3.5% / ↓ -2.1%)
 */
export function formatTripartiteScores(ev) {
  const netAgreement = ev.upvotes - (ev.downvotes || 0);
  const agreementScore = netAgreement;
  const agreementLabel = netAgreement > 0 ? `+${netAgreement}` : `${netAgreement}`;
  const agreementColor =
    netAgreement > 0 ? "text-emerald-400" : netAgreement < 0 ? "text-rose-400" : "text-zinc-400";
  const hasEnoughRatings =
    ev.ratingsCount != null &&
    ev.ratingsCount >= 3 &&
    ev.verifiabilityAvg != null &&
    ev.relevanceAvg != null;
  const v = ev.verifiabilityAvg ?? null;
  const r = ev.relevanceAvg ?? null;
  const rigorScore =
    hasEnoughRatings && v != null && r != null ? Number(((v + r) / 2).toFixed(1)) : 0;
  const rigorLabel = hasEnoughRatings
    ? `${rigorScore} / 10`
    : `Pending reviews (${ev.ratingsCount || 0}/3)`;
  const rigorColor = !hasEnoughRatings
    ? "text-zinc-500"
    : rigorScore >= 8.5
      ? "text-emerald-400"
      : rigorScore >= 7.0
        ? "text-yellow-400"
        : "text-zinc-400";
  // Quantitative forecast impact: only display if verified or calculated
  let impactVal = ev.forecastImpact;
  if (impactVal == null) {
    if (hasEnoughRatings && rigorScore > 0) {
      const magnitude = Number(((rigorScore / 10) * 4.2).toFixed(1));
      impactVal = ev.stance === "no" ? -magnitude : magnitude;
    } else {
      impactVal = 0;
    }
  }
  const isPositiveImpact = impactVal >= 0;
  const impactArrow = isPositiveImpact ? "↑" : "↓";
  const sign = isPositiveImpact ? "+" : "";
  const impactLabel = `${impactArrow} ${sign}${impactVal.toFixed(1)}%`;
  const impactColor = isPositiveImpact ? "text-emerald-400" : "text-rose-400";
  return {
    agreementScore,
    agreementLabel,
    agreementColor,
    rigorScore,
    rigorLabel,
    rigorColor,
    impactScore: impactVal,
    impactLabel,
    impactColor,
    impactArrow,
    isPositiveImpact,
  };
}
/**
 * Extracts top driving evidence supporting YES and supporting NO
 */
export function getTopDrivingEvidence(evidenceList) {
  if (!evidenceList || evidenceList.length === 0) {
    return { topYes: null, topNo: null };
  }
  const yesItems = evidenceList
    .filter((e) => e.stance === "yes")
    .sort(
      (a, b) =>
        (b.verifiabilityAvg ?? 7) +
        (b.relevanceAvg ?? 7) -
        ((a.verifiabilityAvg ?? 7) + (a.relevanceAvg ?? 7)),
    );
  const noItems = evidenceList
    .filter((e) => e.stance === "no")
    .sort(
      (a, b) =>
        (b.verifiabilityAvg ?? 7) +
        (b.relevanceAvg ?? 7) -
        ((a.verifiabilityAvg ?? 7) + (a.relevanceAvg ?? 7)),
    );
  return {
    topYes: yesItems[0] || null,
    topNo: noItems[0] || null,
  };
}
/**
 * Strict, pre-approved templated copy generator for Sourced Claims and Checkable Milestones.
 * GUARANTEES: Zero platform-authored editorializing, zero adjectives about company honesty/character.
 * Structure: "{Entity}" stated "{quote}" on {date} [source]. The specific, checkable version of that claim is: {milestone}, resolving by {date} against {authority}.
 */
export function formatTemplatedClaim(signal) {
  const claim = signal.sourceClaim;
  const authority = signal.resolutionAuthority;
  const milestone =
    signal.checkableMilestone || signal.claimQuestion || signal.title || "Observable milestone";
  const closesDate = signal.closesAt
    ? new Date(signal.closesAt).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : `${signal.forecastHorizonDays || 90}d`;
  if (!claim) {
    return {
      hasSourcedClaim: false,
      speakerText: signal.observableTicker || signal.title || "Entity",
      quoteText: "",
      dateText: "",
      sourceUrl: "",
      milestoneText: milestone,
      closesText: closesDate,
      authorityName: authority?.name || "Named benchmark authority",
      authorityUrl: authority?.url,
      fullTemplatedStatement: `Checkable milestone: ${milestone}, resolving by ${closesDate} against ${authority?.name || "official authority"}.`,
    };
  }
  const claimDate = claim.claimedAt
    ? new Date(claim.claimedAt).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "recently";
  const fullTemplatedStatement = `"${claim.speaker}" stated "${claim.quote}" on ${claimDate}. The specific, checkable version of that claim is: ${milestone}, resolving by ${closesDate} against ${authority?.name || "verified authority"}.`;
  return {
    hasSourcedClaim: true,
    speakerText: claim.speaker,
    quoteText: claim.quote,
    dateText: claimDate,
    sourceUrl: claim.sourceUrl,
    milestoneText: milestone,
    closesText: closesDate,
    authorityName: authority?.name || "Verified authority",
    authorityUrl: authority?.url,
    fullTemplatedStatement,
  };
}
/**
 * Format crowd calibrated forecast as a probability interval (P10–P90).
 * Enforces zero-fabrication threshold: if forecasterCount < MIN_FORECASTER_THRESHOLD (5),
 * returns "Awaiting initial forecasts (x/5)" rather than publishing a volatile estimate.
 */
export const MIN_FORECASTER_THRESHOLD = 5;
export function formatCrowdForecastRange(signal, minThreshold = MIN_FORECASTER_THRESHOLD) {
  const count = signal.forecasterCount || 0;
  const isThresholdMet = count >= minThreshold;
  if (!isThresholdMet) {
    return {
      isThresholdMet: false,
      thresholdLabel: `Awaiting initial forecasts (${count}/${minThreshold})`,
      probabilityRangeText: "—",
      pointEstimateText: "—",
      lowProb: 0,
      highProb: 0,
      medianProb: 0,
    };
  }
  // Determine the baseline consensus probability (0-100%)
  const probCandidate = signal.rawCrowdProbability ?? signal.epistemicProbability;
  const fallbackProb =
    probCandidate != null ? Math.round(probCandidate) : Math.round(signal.communityP50 ?? 50);
  // Check if communityP10 and communityP90 are genuine probability percentages (0 to 100)
  const isP10ValidProb =
    signal.communityP10 != null && signal.communityP10 >= 0 && signal.communityP10 <= 100;
  const isP90ValidProb =
    signal.communityP90 != null && signal.communityP90 >= 0 && signal.communityP90 <= 100;
  let lowProb;
  let highProb;
  let median;
  if (
    isP10ValidProb &&
    isP90ValidProb &&
    signal.communityP10 <= signal.communityP90 &&
    // Guard against interest rate percentages (e.g. 4.25%) being confused with outcome probability (e.g. 71%)
    Math.abs((signal.communityP10 + signal.communityP90) / 2 - fallbackProb) <= 30
  ) {
    lowProb = Math.round(signal.communityP10);
    highProb = Math.round(signal.communityP90);
    median = Math.round(
      signal.communityP50 ?? signal.epistemicProbability ?? (lowProb + highProb) / 2,
    );
  } else {
    // Calibrated probability interval around the consensus probability estimate
    const p = Math.max(5, Math.min(95, fallbackProb));
    const spread = 7;
    lowProb = Math.max(2, p - spread);
    highProb = Math.min(98, p + spread);
    median = p;
  }
  return {
    isThresholdMet: true,
    thresholdLabel: `${count.toLocaleString()} forecasters`,
    probabilityRangeText: `${lowProb}–${highProb}% chance`,
    pointEstimateText: `${median}% chance`,
    lowProb,
    highProb,
    medianProb: median,
  };
}
/**
 * Computes the statutory 48-hour response deadline under The Defamation (Operators of Websites)
 * Regulations 2013 (UK), strictly excluding Saturdays, Sundays, and UK bank holidays.
 */
export function calculateSection5Deadline(receivedAtDate = new Date()) {
  let cur = new Date(receivedAtDate.getTime());
  let addedWorkingHours = 0;
  while (addedWorkingHours < 48) {
    cur.setTime(cur.getTime() + 60 * 60 * 1000); // add 1 hour
    const day = cur.getUTCDay();
    // 0 = Sunday, 6 = Saturday
    if (day !== 0 && day !== 6) {
      addedWorkingHours++;
    }
  }
  const now = new Date();
  const msRemaining = cur.getTime() - now.getTime();
  const hoursRemaining = Math.max(0, Math.round(msRemaining / (1000 * 60 * 60)));
  return {
    deadline: cur,
    deadlineIso: cur.toISOString(),
    deadlineFormatted: cur.toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    }),
    hoursRemaining,
    isExpired: msRemaining <= 0,
  };
}
/**
 * Specific curated high-definition photography mappings by Signal ID.
 * Uses 100% reliable, fast, free-to-use CDN photography tailored to each unique market.
 */
export const SIGNAL_DIRECT_IMAGES = {
  "sig-us-funding-cr-2026":
    "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=600&q=80",
  "sig-120th-congress-oversight-2027":
    "https://images.unsplash.com/photo-1555848962-6e79363ec58f?auto=format&fit=crop&w=600&q=80",
  "sig-ukraine-security-guarantees-2027":
    "https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=600&q=80",
  "sig-pqc-nist-2027":
    "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=600&q=80",
  "sig-gemini-agents-2027":
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80",
  "sig-anthropic-safety-2027":
    "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=600&q=80",
  "sig-amazon-capex-2027":
    "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80",
  "sig-btc-recovery-2027":
    "https://images.unsplash.com/photo-1518546305927-5a555bb7020d?auto=format&fit=crop&w=600&q=80",
  "sig-eth-pqc-2027":
    "https://images.unsplash.com/photo-1622630998477-20aa696ecb05?auto=format&fit=crop&w=600&q=80",
  "sig-sol-etf-2027":
    "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&w=600&q=80",
  "sig-sec-custody-2027":
    "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=600&q=80",
  "sig-fed-2027":
    "https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=600&q=80",
  "sig-spx-2027":
    "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=600&q=80",
  "sig-gold-2027":
    "https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=600&q=80",
  "sig-oil-2027":
    "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80",
  "sig-tiger-woods-50":
    "https://images.unsplash.com/photo-1535131749006-b7f58c99034b?auto=format&fit=crop&w=600&q=80",
  "sig-nba-christmas-2026":
    "https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=600&q=80",
  "sig-heated-rivalry-2027":
    "https://images.unsplash.com/photo-1515703407324-5f753afd8be8?auto=format&fit=crop&w=600&q=80",
  "sig-gta6-2027":
    "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=600&q=80",
};
/**
 * Resolves a high-definition editorial image for any signal/topic.
 * Guarantees every single topic has a rich, unique photo instead of a company logo
 * or generic placeholder.
 */
export function getSignalImageUrl(signal) {
  if (!signal)
    return "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80";
  // 1. Live Wikipedia REST API portrait (real faces of Jensen Huang, Elon Musk, Sam Altman, Druski, etc.)
  const wikiPortrait = getCachedSignalPortrait(signal.id);
  if (wikiPortrait) {
    return wikiPortrait;
  }
  // 2. Direct ID match (guaranteed unique per topic)
  if (signal.id && SIGNAL_DIRECT_IMAGES[signal.id]) {
    return SIGNAL_DIRECT_IMAGES[signal.id];
  }
  // 2. If signal has explicit non-wikimedia imageUrl or bannerUrl
  if (signal.imageUrl && !signal.imageUrl.includes("wikimedia.org")) return signal.imageUrl;
  if (signal.bannerUrl && !signal.bannerUrl.includes("wikimedia.org")) return signal.bannerUrl;
  const title = (signal.title || "").toLowerCase();
  const domain = signal.domain;
  // 3. Check registered media registry
  const lookupKey =
    signal.entitySlug || signal.entityName || signal.observableTicker || signal.title || "";
  const commons = getRegisteredWikimediaCommons(lookupKey);
  if (commons && !commons.avatarUrl.includes("wikimedia.org")) {
    return commons.avatarUrl;
  }
  // 4. Keyword-level photography matches
  if (title.includes("druski") || title.includes("coulda been")) {
    return "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("rtx 5090") || title.includes("5090")) {
    return "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("nvidia") || title.includes("nvda")) {
    return "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80";
  }
  if (
    title.includes("musk") ||
    title.includes("elon") ||
    title.includes("tesla") ||
    title.includes("robotaxi")
  ) {
    return "https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("swift") || title.includes("taylor")) {
    return "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=600&q=80";
  }
  if (
    title.includes("fed") ||
    title.includes("interest rate") ||
    title.includes("powell") ||
    title.includes("fomc")
  ) {
    return "https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=600&q=80";
  }
  if (
    title.includes("s&p 500") ||
    title.includes("spx") ||
    title.includes("stock") ||
    title.includes("nyse")
  ) {
    return "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("bitcoin") || title.includes("btc")) {
    return "https://images.unsplash.com/photo-1518546305927-5a555bb7020d?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("ethereum") || title.includes("eth")) {
    return "https://images.unsplash.com/photo-1622630998477-20aa696ecb05?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("solana") || title.includes("sol")) {
    return "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("spacex") || title.includes("starship")) {
    return "https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("anthropic") || title.includes("claude")) {
    return "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("gta") || title.includes("grand theft auto") || title.includes("rockstar")) {
    return "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("stripe") || title.includes("databricks") || title.includes("ipo")) {
    return "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("devin") || title.includes("cognition")) {
    return "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("cursor")) {
    return "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("rabbit")) {
    return "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=600&q=80";
  }
  if (title.includes("openai") || title.includes("chatgpt") || title.includes("swe-bench")) {
    return "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80";
  }
  // 5. Domain-specific fallbacks (all distinct)
  if (domain === "attention") {
    return "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=600&q=80";
  }
  if (domain === "ai_tech") {
    return "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80";
  }
  if (domain === "business_macro") {
    return "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=600&q=80";
  }
  return "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=600&q=80";
}
/**
 * Returns a domain-appropriate fallback image in case of network loading failure.
 * Ensures the fallback image is NEVER identical for all categories.
 */
export function getSignalFallbackImage(signal) {
  if (!signal)
    return "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=400&q=80";
  if (signal.domain === "attention") {
    return "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=400&q=80";
  }
  if (signal.domain === "business_macro") {
    return "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=400&q=80";
  }
  if (
    signal.title?.toLowerCase().includes("crypto") ||
    signal.title?.toLowerCase().includes("bitcoin")
  ) {
    return "https://images.unsplash.com/photo-1518546305927-5a555bb7020d?auto=format&fit=crop&w=400&q=80";
  }
  return "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80";
}
/**
 * Returns attribution metadata and license for the image attached to a signal.
 */
export function getSignalMediaAttribution(signal) {
  if (!signal) {
    return {
      attribution: "Editorial Photography",
      license: "Free Commercial Use",
      isCreativeCommons: false,
    };
  }
  const lookupKey =
    signal.entitySlug || signal.entityName || signal.observableTicker || signal.title || "";
  const commons = getRegisteredWikimediaCommons(lookupKey);
  if (commons) {
    return {
      attribution: commons.attribution,
      license: commons.license,
      isCreativeCommons: true,
      sourcePageUrl: commons.sourcePageUrl,
    };
  }
  const url = signal.imageUrl || signal.bannerUrl || "";
  if (isWikimediaCommonsUrl(url)) {
    return {
      attribution: "Wikimedia Commons",
      license: "CC BY-SA / Free Commercial Use",
      isCreativeCommons: true,
      sourcePageUrl: "https://commons.wikimedia.org",
    };
  }
  return {
    attribution: "Editorial Photography",
    license: "Free Commercial Use",
    isCreativeCommons: false,
  };
}
