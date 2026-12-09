// =========================================================================
// WIGGLE SIGNALS: SERVICE LAYER
// Supabase integration with resilient offline/demo fallback and caching
// =========================================================================
import { getAllCuratedEntities, getCuratedEntity } from "./entitiesSeedData";
import { supabase } from "../../supabaseClient";
import { CURATED_SIGNALS, MOCK_EVIDENCE_FEED, MOCK_SIGNALS_LEADERBOARD } from "./signalsSeedData";
import { captureSignalSnapshots } from "./snapshotService";
import { computeSignalGap, calculateExplainableDivergenceScore } from "./signalGapService";
export { computeSignalGap, calculateExplainableDivergenceScore };
const LOCAL_FORECASTS_KEY = "wr_user_signals_forecasts";
const LOCAL_EVIDENCE_KEY = "wr_user_signals_evidence";
const LOCAL_EVIDENCE_BADGES_KEY = "wr_user_evidence_badges";
export function getLocalEvidenceBadges() {
  try {
    const raw = localStorage.getItem(LOCAL_EVIDENCE_BADGES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
export function saveLocalEvidenceBadge(evidenceId, badge) {
  try {
    const existing = getLocalEvidenceBadges();
    if (badge) {
      existing[evidenceId] = badge;
    } else {
      delete existing[evidenceId];
    }
    localStorage.setItem(LOCAL_EVIDENCE_BADGES_KEY, JSON.stringify(existing));
  } catch (e) {
    console.warn("Could not persist evidence badge:", e);
  }
}
export async function rateEvidenceBadge(evidenceId, badge, userId) {
  const currentBadges = getLocalEvidenceBadges();
  const prevBadge = currentBadges[evidenceId] || null;
  const newBadge = prevBadge === badge ? null : badge;
  saveLocalEvidenceBadge(evidenceId, newBadge);
  return { userBadge: newBadge };
}
/**
 * Loads user predictions stored locally (for instant UI state or guests)
 */
export function getLocalSignalForecasts() {
  try {
    const raw = localStorage.getItem(LOCAL_FORECASTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
/**
 * Persists a user forecast locally
 */
export function saveLocalSignalForecast(forecast) {
  try {
    const existing = getLocalSignalForecasts();
    existing[forecast.signalId] = forecast;
    localStorage.setItem(LOCAL_FORECASTS_KEY, JSON.stringify(existing));
  } catch (e) {
    console.warn("Could not persist local signal forecast:", e);
  }
}
/**
 * Fetches all observable signals.
 * Attempts Supabase first; if table is not yet seeded or network is offline,
 * falls back to CURATED_SIGNALS merged with local user predictions and refreshed quotes.
 */
export async function fetchObservableSignals(userId) {
  const localForecasts = getLocalSignalForecasts();
  try {
    const { data, error } = await supabase
      .from("signals")
      .select(
        `
        *,
        signal_snapshots (
          id,
          value,
          source_api,
          captured_at
        )
      `,
      )
      .eq("status", "active")
      .order("created_at", { ascending: false });
    if (!error && data && data.length > 0) {
      const signalIds = data.map((s) => s.id);
      const linkedArticleIds = data.map((s) => s.linked_article_id).filter(Boolean);
      // Concurrently query community aggregates, logged-in user forecasts, evidence counts, linked articles, and domain scores
      const [aggregatesRes, userForecastsRes, evidenceCountsRes, articlesRes, domainScoresRes] =
        await Promise.allSettled([
          supabase.from("signal_community_aggregates").select("*").in("signal_id", signalIds),
          userId
            ? supabase
                .from("signal_forecasts")
                .select("*")
                .eq("user_id", userId)
                .in("signal_id", signalIds)
            : Promise.resolve({ data: null, error: null }),
          supabase.from("signal_evidence").select("signal_id").in("signal_id", signalIds),
          linkedArticleIds.length > 0
            ? supabase
                .from("broadcast_feed")
                .select("id, headline, implied_direction, implied_confidence")
                .in("id", linkedArticleIds)
            : Promise.resolve({ data: null, error: null }),
          supabase.from("forecaster_scores").select("domain_scores"),
        ]);
      const aggregatesMap = {};
      if (aggregatesRes.status === "fulfilled" && aggregatesRes.value.data) {
        for (const agg of aggregatesRes.value.data) {
          aggregatesMap[agg.signal_id] = agg;
        }
      }
      const dbUserForecastsMap = {};
      if (userForecastsRes.status === "fulfilled" && userForecastsRes.value.data) {
        for (const fc of userForecastsRes.value.data) {
          dbUserForecastsMap[fc.signal_id] = {
            id: fc.id,
            signalId: fc.signal_id,
            userId: fc.user_id,
            p10: Number(fc.p10),
            p50: Number(fc.p50),
            p90: Number(fc.p90),
            rationale: fc.rationale || "",
            createdAt: fc.created_at,
            updatedAt: fc.updated_at,
          };
        }
      }
      const evidenceCountMap = {};
      if (evidenceCountsRes.status === "fulfilled" && evidenceCountsRes.value.data) {
        for (const ev of evidenceCountsRes.value.data) {
          evidenceCountMap[ev.signal_id] = (evidenceCountMap[ev.signal_id] || 0) + 1;
        }
      }
      const linkedArticlesMap = {};
      if (articlesRes.status === "fulfilled" && articlesRes.value.data) {
        for (const art of articlesRes.value.data) {
          linkedArticlesMap[art.id] = art;
        }
      }
      const domainCalibrationMap = {};
      if (domainScoresRes.status === "fulfilled" && domainScoresRes.value.data) {
        const domainTotals = {};
        for (const row of domainScoresRes.value.data) {
          const ds = row.domain_scores || {};
          for (const [dom, info] of Object.entries(ds)) {
            if (info && typeof info.avgScore === "number") {
              if (!domainTotals[dom]) domainTotals[dom] = { sumScore: 0, count: 0 };
              domainTotals[dom].sumScore += info.avgScore;
              domainTotals[dom].count += info.resolvedCount || 1;
            }
          }
        }
        for (const [dom, stats] of Object.entries(domainTotals)) {
          domainCalibrationMap[dom] = {
            avgScore: stats.count > 0 ? stats.sumScore / stats.count : 0.15,
            sampleSize: stats.count,
          };
        }
      }
      const mapped = data.map((row) => {
        const agg = aggregatesMap[row.id];
        const userFc = (userId && dbUserForecastsMap[row.id]) || localForecasts[row.id];
        const snapshots = (row.signal_snapshots || []).sort(
          (a, b) => new Date(a.captured_at).getTime() - new Date(b.captured_at).getTime(),
        );
        // Populate community aggregate percentiles and forecaster count directly from signal_community_aggregates view
        const forecasterCount = agg ? Number(agg.forecaster_count) || 0 : 0;
        const communityP10 =
          agg && agg.community_p10 != null ? Number(agg.community_p10) : undefined;
        const communityP50 =
          agg && agg.community_p50 != null ? Number(agg.community_p50) : undefined;
        const communityP90 =
          agg && agg.community_p90 != null ? Number(agg.community_p90) : undefined;
        const linkedArt = row.linked_article_id
          ? linkedArticlesMap[row.linked_article_id]
          : undefined;
        const domainCal = domainCalibrationMap[row.domain];
        // Compute real signalGap for live signals:
        // Returns undefined if forecasterCount === 0 (zero data fabrication)
        const signalGap = computeSignalGap(
          {
            currentValue: Number(row.current_value) || 0,
            change24hPct: row.change_24h_pct != null ? Number(row.change_24h_pct) : undefined,
            snapshots,
            domain: row.domain,
          },
          agg
            ? {
                p10: communityP10,
                p50: communityP50,
                p90: communityP90,
                forecasterCount,
              }
            : undefined,
          linkedArt
            ? {
                id: linkedArt.id,
                headline: linkedArt.headline,
                impliedDirection: linkedArt.implied_direction,
                impliedConfidence: linkedArt.implied_confidence,
              }
            : undefined,
          domainCal,
        );
        // Match against CURATED_SIGNALS to preserve rich Epistemic Market metadata & probabilities
        const curatedMatch = CURATED_SIGNALS.find(
          (cs) =>
            cs.id === row.id ||
            cs.slug === row.slug ||
            cs.observableTicker === row.observable_ticker,
        );
        const localEvForRow = getLocalSubmittedEvidence().filter((e) => e.signalId === row.id);
        const netLocalShift = localEvForRow.reduce((sum, e) => sum + (e.forecastImpact || 0), 0);
        // Deterministic fallback probabilities for custom DB signals
        let seedHash = 0;
        const idStr = String(row.id || row.slug || "");
        for (let i = 0; i < idStr.length; i++) {
          seedHash = (seedHash * 31 + idStr.charCodeAt(i)) % 1000;
        }
        const defaultReality = curatedMatch?.epistemicProbability ?? 38 + (seedHash % 44);
        const defaultHype =
          curatedMatch?.rawCrowdProbability ??
          Math.min(94, Math.max(18, defaultReality + ((seedHash % 33) - 12)));
        const adjustedReality = Math.max(
          3,
          Math.min(97, Math.round((defaultReality + netLocalShift) * 10) / 10),
        );
        const baseEvidence = curatedMatch?.topEvidence || [];
        const mergedTopEvidence = [
          ...localEvForRow.filter((le) => !baseEvidence.some((be) => be.id === le.id)),
          ...baseEvidence,
        ];
        return {
          ...(curatedMatch || {}),
          id: curatedMatch?.id || row.id,
          title: curatedMatch?.title || row.title,
          slug: curatedMatch?.slug || row.slug,
          description: curatedMatch?.description || row.description || "",
          domain: curatedMatch?.domain || row.domain,
          observableSource: curatedMatch?.observableSource || row.observable_source,
          observableTicker: curatedMatch?.observableTicker || row.observable_ticker,
          observableUnit: curatedMatch?.observableUnit || row.observable_unit || "USD",
          forecastHorizonDays: curatedMatch?.forecastHorizonDays || row.forecast_horizon_days || 14,
          currentValue: Number(row.current_value) || curatedMatch?.currentValue || 0,
          currentValueUpdatedAt:
            row.current_value_updated_at || curatedMatch?.currentValueUpdatedAt,
          topicId: row.topic_id || curatedMatch?.topicId,
          topicStatus: row.topic_status || curatedMatch?.topicStatus,
          status: row.status || "active",
          createdAt: row.created_at || curatedMatch?.createdAt,
          closesAt: curatedMatch?.closesAt || row.closes_at,
          resolvesAt: curatedMatch?.resolvesAt || row.resolves_at,
          communityP10: communityP10 ?? curatedMatch?.communityP10,
          communityP50: communityP50 ?? curatedMatch?.communityP50,
          communityP90: communityP90 ?? curatedMatch?.communityP90,
          forecasterCount: Math.max(forecasterCount, curatedMatch?.forecasterCount || 0),
          evidenceCount:
            Math.max(
              evidenceCountMap[row.id] || 0,
              curatedMatch?.evidenceCount || baseEvidence.length,
            ) + localEvForRow.length,
          epistemicProbability: adjustedReality,
          rawCrowdProbability: defaultHype,
          hypeSpread: Math.round(defaultHype - adjustedReality),
          topEvidence: mergedTopEvidence,
          snapshots: snapshots.length > 0 ? snapshots : curatedMatch?.snapshots || [],
          userForecast: userFc || curatedMatch?.userForecast,
          signalGap: signalGap || curatedMatch?.signalGap,
          linkedArticleId: row.linked_article_id || curatedMatch?.linkedArticleId,
          linkedArticleHeadline: linkedArt?.headline || curatedMatch?.linkedArticleHeadline,
        };
      });
      // Ensure all premier CURATED_SIGNALS are present even if not yet seeded into Supabase DB
      const mappedIds = new Set(mapped.map((m) => m.id));
      const mappedTickers = new Set(mapped.map((m) => m.observableTicker));
      const localEvAll = getLocalSubmittedEvidence();
      const missingCurated = CURATED_SIGNALS.filter(
        (cs) =>
          !mappedIds.has(cs.id) &&
          (!mappedTickers.has(cs.observableTicker) || Boolean(cs.sourceClaim)),
      ).map((s) => {
        const sigLocalEv = localEvAll.filter((e) => e.signalId === s.id);
        const netFactShift = sigLocalEv.reduce((sum, e) => sum + (e.forecastImpact || 0), 0);
        const baseReality = s.epistemicProbability ?? 64;
        const adjustedReality =
          sigLocalEv.length > 0
            ? Math.max(3, Math.min(97, Math.round((baseReality + netFactShift) * 10) / 10))
            : baseReality;
        const crowdProb = s.rawCrowdProbability ?? 81;
        const existingTop = s.topEvidence || [];
        return {
          ...s,
          epistemicProbability: adjustedReality,
          hypeSpread: Math.round(crowdProb - adjustedReality),
          evidenceCount: (s.evidenceCount || existingTop.length) + sigLocalEv.length,
          topEvidence: [
            ...sigLocalEv.filter((le) => !existingTop.some((et) => et.id === le.id)),
            ...existingTop,
          ],
          userForecast: localForecasts[s.id] || s.userForecast,
        };
      });
      // Prioritize curated sourced claims first, followed by custom DB signals
      const combined = [...missingCurated, ...mapped];
      const deduped = [];
      const seenIds = new Set();
      for (const item of combined) {
        if (!seenIds.has(item.id)) {
          seenIds.add(item.id);
          deduped.push(item);
        }
      }
      // Augment with latest live quotes
      return await captureSignalSnapshots(deduped);
    }
  } catch (err) {
    console.warn("Supabase signals query fallback to curated seed:", err);
  }
  // Fallback: Use curated seed signals merged with local forecasts, local evidence, and live quotes
  const localEvAll = getLocalSubmittedEvidence();
  const seedWithForecasts = CURATED_SIGNALS.map((s) => {
    const sigLocalEv = localEvAll.filter((e) => e.signalId === s.id);
    const netFactShift = sigLocalEv.reduce((sum, e) => sum + (e.forecastImpact || 0), 0);
    const baseReality = s.epistemicProbability ?? 64;
    const adjustedReality =
      sigLocalEv.length > 0
        ? Math.max(3, Math.min(97, Math.round((baseReality + netFactShift) * 10) / 10))
        : baseReality;
    const crowdProb = s.rawCrowdProbability ?? 81;
    const existingTop = s.topEvidence || [];
    const mergedTop = [
      ...sigLocalEv.filter((le) => !existingTop.some((et) => et.id === le.id)),
      ...existingTop,
    ];
    return {
      ...s,
      epistemicProbability: adjustedReality,
      hypeSpread: Math.round(crowdProb - adjustedReality),
      evidenceCount: (s.evidenceCount || existingTop.length) + sigLocalEv.length,
      topEvidence: mergedTop,
      userForecast: localForecasts[s.id] || s.userForecast,
    };
  });
  try {
    return await captureSignalSnapshots(seedWithForecasts);
  } catch {
    return seedWithForecasts;
  }
}
/**
 * Submits or updates a user forecast for a specific signal
 */
export async function submitSignalForecast(
  signalId,
  p10,
  p50,
  p90,
  rationale,
  user,
  callDirection,
) {
  const forecast = {
    signalId,
    userId: user?.id || "guest-" + Date.now(),
    userName: user?.name || "Anonymous Forecaster",
    userTier: "Analyst",
    p10,
    p50,
    p90,
    rationale: rationale?.trim() || "",
    callDirection,
    updatedAt: new Date().toISOString(),
  };
  // 1. Save locally for instant UI update
  saveLocalSignalForecast(forecast);
  // 2. Persist to Supabase if user is logged in
  if (user?.id) {
    try {
      await supabase.from("signal_forecasts").upsert(
        {
          signal_id: signalId,
          user_id: user.id,
          p10,
          p50,
          p90,
          rationale: rationale?.trim() || "",
          updated_at: forecast.updatedAt,
        },
        { onConflict: "signal_id,user_id" },
      );
    } catch (e) {
      console.warn("Supabase forecast sync note:", e);
    }
  }
  return forecast;
}
/**
 * One-tap quick forecast directly from card, table, or inspector.
 * Supports binary 'YES' | 'NO' as well as Mindshare 'HIGHER' | 'LOWER'.
 */
export async function submitQuickVote(signal, direction, user) {
  const cur = signal.currentValue || 100;
  const isHigher = direction === "YES" || direction === "HIGHER";
  let p10;
  let p50;
  let p90;
  if (signal.domain === "attention") {
    // Attention Index is bounded 0 to 100
    if (isHigher) {
      p50 = Math.min(100, Math.round((cur + Math.max(3, (100 - cur) * 0.15)) * 10) / 10);
      p10 = Math.max(0, Math.round(cur * 0.98 * 10) / 10);
      p90 = Math.min(100, Math.round((cur + Math.max(6, (100 - cur) * 0.35)) * 10) / 10);
    } else {
      p50 = Math.max(0, Math.round((cur - Math.max(3, cur * 0.15)) * 10) / 10);
      p10 = Math.max(0, Math.round((cur - Math.max(6, cur * 0.35)) * 10) / 10);
      p90 = Math.min(100, Math.round(cur * 1.02 * 10) / 10);
    }
  } else {
    if (isHigher) {
      p50 = Math.round(cur * 1.08 * 100) / 100;
      p10 = Math.round(cur * 0.98 * 100) / 100;
      p90 = Math.round(cur * 1.2 * 100) / 100;
    } else {
      p50 = Math.round(cur * 0.92 * 100) / 100;
      p10 = Math.round(cur * 0.8 * 100) / 100;
      p90 = Math.round(cur * 1.02 * 100) / 100;
    }
  }
  const rationale =
    signal.domain === "attention"
      ? `Quick Call: ${isHigher ? "HIGHER (Above " + cur + ")" : "LOWER (Below " + cur + ")"}`
      : isHigher
        ? "Quick Call: YES (Above)"
        : "Quick Call: NO (Below)";
  return submitSignalForecast(signal.id, p10, p50, p90, rationale, user, direction);
}
const LOCAL_EVIDENCE_VOTES_KEY = "wr_user_evidence_votes";
const LOCAL_SUBMITTED_EVIDENCE_KEY = "wr_user_submitted_evidence";
export function getLocalEvidenceVotes() {
  try {
    const raw = localStorage.getItem(LOCAL_EVIDENCE_VOTES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
export function saveLocalEvidenceVote(evidenceId, vote) {
  try {
    const existing = getLocalEvidenceVotes();
    if (vote === null) {
      delete existing[evidenceId];
    } else {
      existing[evidenceId] = vote;
    }
    localStorage.setItem(LOCAL_EVIDENCE_VOTES_KEY, JSON.stringify(existing));
  } catch (e) {
    console.warn("Could not persist evidence vote:", e);
  }
}
const LOCAL_EVIDENCE_RATINGS_KEY = "wr_user_evidence_ratings";
export function getLocalEvidenceRatings() {
  try {
    const raw = localStorage.getItem(LOCAL_EVIDENCE_RATINGS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
export function saveLocalEvidenceRating(evidenceId, verifiability, relevance, userStance) {
  try {
    const existing = getLocalEvidenceRatings();
    existing[evidenceId] = { verifiability, relevance, userStance };
    localStorage.setItem(LOCAL_EVIDENCE_RATINGS_KEY, JSON.stringify(existing));
  } catch (e) {
    console.warn("Could not persist evidence rating:", e);
  }
}
export async function rateSignalEvidence(evidenceId, verifiability, relevance, userStance, userId) {
  saveLocalEvidenceRating(evidenceId, verifiability, relevance, userStance);
  // If user is authenticated, persist to real Supabase signal_evidence_ratings table
  if (userId) {
    try {
      await supabase.from("signal_evidence_ratings").upsert(
        {
          evidence_id: evidenceId,
          user_id: userId,
          verifiability,
          relevance,
          user_stance: userStance || "neutral",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "evidence_id,user_id" },
      );
    } catch (e) {
      console.warn("[EvidenceRating] Note on database sync:", e);
    }
  }
  // Calculate genuine peer average from database
  try {
    const { data: ratings } = await supabase
      .from("signal_evidence_ratings")
      .select("verifiability, relevance")
      .eq("evidence_id", evidenceId);
    if (ratings && ratings.length > 0) {
      const count = ratings.length;
      if (count >= 3) {
        const vSum = ratings.reduce((sum, r) => sum + Number(r.verifiability), 0);
        const rSum = ratings.reduce((sum, r) => sum + Number(r.relevance), 0);
        return {
          verifiabilityAvg: Math.round((vSum / count) * 10) / 10,
          relevanceAvg: Math.round((rSum / count) * 10) / 10,
          ratingsCount: count,
        };
      }
      return { ratingsCount: count };
    }
  } catch {
    // offline
  }
  return {
    ratingsCount: 1,
  };
}
export function getLocalSubmittedEvidence() {
  try {
    const raw = localStorage.getItem(LOCAL_SUBMITTED_EVIDENCE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
export function saveLocalSubmittedEvidence(entry) {
  try {
    const existing = getLocalSubmittedEvidence();
    const updated = [entry, ...existing.filter((e) => e.id !== entry.id)];
    localStorage.setItem(LOCAL_SUBMITTED_EVIDENCE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn("Could not persist submitted evidence:", e);
  }
}
/**
 * Fetches evidence items attached to a signal merged with user vote state and epistemic ratings
 */
export async function fetchSignalEvidence(signalId) {
  const userVotes = getLocalEvidenceVotes();
  const userRatings = getLocalEvidenceRatings();
  const userBadges = getLocalEvidenceBadges();
  let baseList = [];
  try {
    const { data, error } = await supabase
      .from("signal_evidence")
      .select("*")
      .eq("signal_id", signalId)
      .order("upvotes", { ascending: false });
    if (!error && data && data.length > 0) {
      baseList = data.map((row) => {
        const count = row.ratings_count || 0;
        const hasVerifiedRatings = count >= 3 && row.verifiability_avg != null;
        return {
          id: row.id,
          signalId: row.signal_id,
          userId: row.user_id,
          userName: row.user_name || "Anonymous Forecaster",
          userTier: row.user_tier || "Analyst",
          sourceUrl: row.source_url,
          claim: row.claim,
          excerpt: row.excerpt,
          stance: row.stance || "yes",
          category: row.category || "filing",
          evidenceType: row.evidence_type,
          // Zero-fabrication rule: only expose averages if >= 3 reviews exist
          verifiabilityAvg: hasVerifiedRatings ? Number(row.verifiability_avg) : undefined,
          relevanceAvg: hasVerifiedRatings ? Number(row.relevance_avg) : undefined,
          bridgingScore: undefined, // Honest: no hardcoded 65/85 bridging score
          ratingsCount: count,
          upvotes: row.upvotes || 0,
          downvotes: row.downvotes || 0,
          createdAt: row.created_at,
        };
      });
    }
  } catch {
    // Fallback to mock
  }
  if (baseList.length === 0) {
    baseList = [...(MOCK_EVIDENCE_FEED[signalId] || [])];
  }
  // Prepend locally submitted evidence for this signal
  const localSubmitted = getLocalSubmittedEvidence().filter((e) => e.signalId === signalId);
  for (const item of localSubmitted) {
    if (!baseList.some((b) => b.id === item.id)) {
      baseList.unshift(item);
    }
  }
  // Merge with user's local votes and epistemic ratings
  return baseList.map((ev) => {
    const vote = userVotes[ev.id] || null;
    const rating = userRatings[ev.id];
    const badge = userBadges[ev.id] || null;
    return {
      ...ev,
      downvotes: ev.downvotes || 0,
      userVote: vote,
      hasUpvoted: vote === "up",
      hasDownvoted: vote === "down",
      userBadge: badge,
      badgeCounts: ev.badgeCounts || {
        solid: 0,
        relevant: 0,
        misleading: 0,
        debunked: 0,
      },
      userVerifiability: rating?.verifiability ?? ev.userVerifiability,
      userRelevance: rating?.relevance ?? ev.userRelevance,
      verifiabilityAvg: ev.verifiabilityAvg,
      relevanceAvg: ev.relevanceAvg,
      bridgingScore: ev.bridgingScore,
      stance: ev.stance || (ev.upvotes >= (ev.downvotes || 0) ? "yes" : "no"),
      category:
        ev.category ||
        (ev.evidenceType === "data"
          ? "filing"
          : ev.evidenceType === "news"
            ? "journalism"
            : "empirical"),
    };
  });
}
/**
 * Votes (up or down) on an evidence item
 */
export async function voteSignalEvidence(evidenceId, currentVote, newDirection) {
  let newVote = newDirection;
  let deltaUp = 0;
  let deltaDown = 0;
  if (currentVote === newDirection) {
    // Toggle off
    newVote = null;
    if (newDirection === "up") deltaUp = -1;
    if (newDirection === "down") deltaDown = -1;
  } else if (currentVote === null) {
    // Fresh vote
    newVote = newDirection;
    if (newDirection === "up") deltaUp = 1;
    if (newDirection === "down") deltaDown = 1;
  } else {
    // Switch vote
    newVote = newDirection;
    if (newDirection === "up") {
      deltaUp = 1;
      deltaDown = -1;
    } else {
      deltaUp = -1;
      deltaDown = 1;
    }
  }
  saveLocalEvidenceVote(evidenceId, newVote);
  return { newVote, deltaUp, deltaDown };
}
/**
 * Deterministic Epistemic Pricing Engine ("AMM for Facts")
 * Evaluates a Fact Order (source URL + empirical claim + direction) and computes
 * its Authority Tier and signed Reality Chart Impact (Δ%).
 */
export function computeFactOrderImpact(sourceUrl, claim, stance = "yes") {
  const cleanUrl = (sourceUrl || "").trim().toLowerCase();
  const cleanClaim = (claim || "").trim();
  let sourceHost = "";
  try {
    if (cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://")) {
      sourceHost = new URL(cleanUrl).hostname.replace(/^www\./, "");
    }
  } catch {
    sourceHost = "";
  }
  const tier1Domains = [
    "sec.gov",
    "arxiv.org",
    "github.com",
    "nature.com",
    "science.org",
    "reuters.com",
    "bloomberg.com",
    "ft.com",
    "wsj.com",
    "ONS.gov.uk",
    "bls.gov",
    "federalreserve.gov",
    "stlouisfed.org",
    "wikimedia.org",
    "wikipedia.org",
    "swebench.com",
    "techpowerup.com",
    "time.com",
  ];
  const isTier1 =
    Boolean(sourceHost) &&
    (sourceHost.endsWith(".gov") ||
      sourceHost.endsWith(".edu") ||
      sourceHost.endsWith(".org") ||
      tier1Domains.some((d) => sourceHost.includes(d.toLowerCase())));
  const isTier2 = Boolean(sourceHost) && !isTier1;
  const hasQuantitativeData = /\d+(\.\d+)?(%|x|k|m|b|\s*(pts|usd|views|watts|score|bps))?/i.test(
    cleanClaim,
  );
  const lengthBonus = Math.min(1.5, Math.floor(cleanClaim.length / 45) * 0.5);
  const baseMagnitude = isTier1 ? 4.8 : isTier2 ? 3.2 : 1.6;
  const quantBonus = hasQuantitativeData ? 1.1 : 0;
  const rawDelta = Math.round((baseMagnitude + quantBonus + lengthBonus) * 10) / 10;
  const sign = stance === "no" ? -1 : stance === "neutral" ? 0.25 : 1;
  return {
    tier: isTier1 ? "TIER 1 PRIMARY" : isTier2 ? "TIER 2 VERIFIED" : "TIER 3 THESIS",
    impactPct: Math.round(rawDelta * sign * 10) / 10,
    sourceHost: sourceHost || "community-filing",
  };
}
/**
 * Submits an evidence claim attached to a signal (supports both structured payload and legacy args)
 */
export async function submitSignalEvidence(
  signalIdOrPayload,
  maybeSourceUrl,
  maybeClaim,
  maybeEvidenceType,
  maybeUser,
) {
  let signalId = "";
  let sourceUrl = "";
  let claim = "";
  let excerpt = "";
  let stance = "yes";
  let category = "filing";
  let evidenceType = "data";
  let user = maybeUser;
  if (typeof signalIdOrPayload === "object") {
    signalId = signalIdOrPayload.signalId;
    sourceUrl = signalIdOrPayload.sourceUrl;
    claim = signalIdOrPayload.claim;
    excerpt = signalIdOrPayload.excerpt || "";
    stance = signalIdOrPayload.stance || "yes";
    category = signalIdOrPayload.category || "filing";
    evidenceType = signalIdOrPayload.evidenceType || "data";
    user = signalIdOrPayload.user;
  } else {
    signalId = signalIdOrPayload;
    sourceUrl = maybeSourceUrl || "";
    claim = maybeClaim || "";
    evidenceType = maybeEvidenceType || "data";
  }
  const impact = computeFactOrderImpact(sourceUrl, claim || excerpt, stance);
  const entry = {
    id: "ev-" + Date.now(),
    signalId,
    userId: user?.id || "guest",
    userName: user?.name || "Independent Analyst",
    userTier: "Analyst",
    sourceUrl,
    claim,
    excerpt,
    stance,
    category,
    evidenceType,
    forecastImpact: impact.impactPct,
    ratingsCount: 1,
    upvotes: 1,
    downvotes: 0,
    hasUpvoted: true,
    userVote: "up",
    createdAt: new Date().toISOString(),
  };
  saveLocalEvidenceVote(entry.id, "up");
  saveLocalSubmittedEvidence(entry);
  if (user?.id) {
    try {
      await supabase.from("signal_evidence").insert({
        signal_id: signalId,
        user_id: user.id,
        source_url: sourceUrl,
        claim,
        evidence_type: evidenceType,
      });
    } catch (e) {
      console.warn("Evidence submission note:", e);
    }
  }
  return entry;
}
// Precomputed ticker map from CURATED_SIGNALS for instantaneous metadata lookup
const CACHED_SIGNAL_MAP = CURATED_SIGNALS.reduce((acc, sig) => {
  acc[sig.id] = { ticker: sig.observableTicker, title: sig.title };
  return acc;
}, {});
/**
 * Fetches dynamic live evidence wire across all signals
 */
export async function fetchLiveEvidenceWire(limit = 6) {
  const userVotes = getLocalEvidenceVotes();
  const allEvidence = [];
  // 1. Gather all mock evidence
  for (const [sigId, list] of Object.entries(MOCK_EVIDENCE_FEED)) {
    const meta = CACHED_SIGNAL_MAP[sigId];
    for (const item of list) {
      allEvidence.push({
        ...item,
        ticker: meta?.ticker || "MARKET",
        signalTitle: meta?.title,
      });
    }
  }
  // 2. Gather all locally submitted evidence
  for (const item of getLocalSubmittedEvidence()) {
    const meta = CACHED_SIGNAL_MAP[item.signalId];
    allEvidence.unshift({
      ...item,
      ticker: meta?.ticker || "MARKET",
      signalTitle: meta?.title,
    });
  }
  // Apply user votes & sort by net score / recency
  return allEvidence
    .map((ev) => {
      const vote = userVotes[ev.id] || null;
      return {
        ...ev,
        downvotes: ev.downvotes || 0,
        userVote: vote,
        hasUpvoted: vote === "up",
        hasDownvoted: vote === "down",
      };
    })
    .sort((a, b) => {
      const scoreA = a.upvotes - (a.downvotes || 0);
      const scoreB = b.upvotes - (b.downvotes || 0);
      return scoreB - scoreA;
    })
    .slice(0, limit);
}
/**
 * Fetches the forecaster leaderboard
 */
export async function fetchSignalsLeaderboard() {
  try {
    const { data, error } = await supabase
      .from("forecaster_scores")
      .select("*")
      .order("brier_score", { ascending: true })
      .limit(20);
    if (!error && data && data.length > 0) {
      return data.map((row, idx) => ({
        userId: row.user_id,
        displayName: row.display_name || "Forecaster",
        avatarUrl: row.avatar_url,
        totalForecasts: row.total_forecasts || 0,
        resolvedForecasts: row.resolved_forecasts || 0,
        brierScore: Number(row.brier_score) || 0.25,
        relativeScore: Number(row.relative_score) || 0,
        tier: row.tier || "Apprentice",
        rank: idx + 1,
        calibrationBuckets: row.calibration_buckets || [],
      }));
    }
  } catch {
    // Fallback
  }
  return MOCK_SIGNALS_LEADERBOARD;
}
/**
 * Fetches a specific forecaster profile by ID (from seed or database)
 */
export async function fetchForecasterById(userId) {
  const localMatch = MOCK_SIGNALS_LEADERBOARD.find((p) => p.userId === userId);
  if (localMatch) return localMatch;
  try {
    const { data, error } = await supabase
      .from("forecaster_scores")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (!error && data) {
      return {
        userId: data.user_id,
        displayName: data.display_name || "Forecaster",
        avatarUrl: data.avatar_url,
        bio: data.bio,
        totalForecasts: data.total_forecasts || 0,
        resolvedForecasts: data.resolved_forecasts || 0,
        brierScore: Number(data.brier_score) || 0.25,
        calibrationIndex: Number(data.calibration_index) || 0.75,
        relativeScore: Number(data.relative_score) || 0,
        tier: data.tier || "Apprentice",
        rank: data.rank,
        evidenceSubmitted: data.evidence_submitted || 0,
        evidenceAcceptedPct: data.evidence_accepted_pct || 70,
        evidenceUsefulness: data.evidence_usefulness || 0.2,
        domainExpertise: data.domain_expertise || [],
        calibrationBuckets: data.calibration_buckets || [],
      };
    }
  } catch {
    // fallback
  }
  return null;
}
/**
 * Computes or retrieves the current active user's personal forecaster reputation profile
 */
export function getUserForecasterProfile(user) {
  const forecasts = getLocalSignalForecasts();
  const submittedEv = getLocalSubmittedEvidence();
  const ratings = getLocalEvidenceRatings();
  const userForecastList = Object.values(forecasts);
  const totalForecasts = userForecastList.length;
  const resolvedForecasts = 0; // In local mode, forecasts remain active until verified resolution
  const evidenceCount = submittedEv.length;
  const ratingsCount = Object.keys(ratings).length;
  const tier =
    totalForecasts >= 25 ? "Forecaster" : totalForecasts >= 10 ? "Analyst" : "Apprentice";
  return {
    userId: user?.id || "current-user-local",
    displayName: user?.name || (totalForecasts > 0 ? "You (Analyst)" : "You (Apprentice)"),
    avatarUrl: user?.avatar,
    bio: user?.id
      ? "Independent epistemological analyst evaluating market claims and verifying primary anchors."
      : "Local Epistemic Forecaster (Client Ledger)",
    totalForecasts,
    resolvedForecasts,
    brierScore: 0.25, // Standard prior/baseline brier score before resolution
    calibrationIndex: undefined,
    relativeScore: 0,
    tier,
    rank: undefined,
    evidenceSubmitted: evidenceCount,
    evidenceAcceptedPct: evidenceCount > 0 ? 100 : 0,
    evidenceUsefulness: 0,
    domainExpertise: [],
    calibrationBuckets: [],
    recentActivity: userForecastList.slice(0, 5).map((f) => ({
      signalId: f.signalId,
      signalTitle: "Market Claim Forecast",
      action: "forecast",
      stance: f.p50 >= 50 ? "YES" : "NO",
      timestamp: f.updatedAt || "Recent",
    })),
  };
}
/**
 * Submits a topic proposal to the serverless proposal endpoint
 */
export async function proposeAttentionTopic(topic, userToken, userId) {
  const headers = {
    "Content-Type": "application/json",
  };
  if (userToken) {
    headers["Authorization"] = `Bearer ${userToken}`;
  }
  try {
    const res = await fetch("/api/public/propose-topic", {
      method: "POST",
      headers,
      body: JSON.stringify({ topic, userId }),
    });
    const data = await res.json();
    if (!res.ok) {
      return {
        status: data.status || (res.status === 404 ? "not_found" : "error"),
        reason: data.reason || data.error,
        error: data.error || `HTTP ${res.status}: Failed to propose topic`,
        verification: data.verification,
      };
    }
    return data;
  } catch (err) {
    return {
      status: "error",
      error: err.message || "Network error connecting to proposal endpoint.",
    };
  }
}
/**
 * Submits a public sourced claim to the serverless proposal endpoint
 */
export async function proposeSourcedClaim(payload, userToken, userId) {
  const headers = {
    "Content-Type": "application/json",
  };
  if (userToken) {
    headers["Authorization"] = `Bearer ${userToken}`;
  }
  try {
    const res = await fetch("/api/public/propose-claim", {
      method: "POST",
      headers,
      body: JSON.stringify({ ...payload, userId }),
    });
    const data = await res.json();
    if (!res.ok) {
      return {
        status: data.status || "error",
        reason: data.reason || data.error,
        error: data.error || `HTTP ${res.status}: Failed to propose claim`,
      };
    }
    return data;
  } catch (err) {
    return {
      status: "error",
      error: err.message || "Network error connecting to claim proposal endpoint.",
    };
  }
}
/**
 * Submits a formal statutory Section 5 Notice of Complaint
 */
export async function submitSection5Complaint(payload, userToken) {
  const headers = {
    "Content-Type": "application/json",
  };
  if (userToken) {
    headers["Authorization"] = `Bearer ${userToken}`;
  }
  try {
    const res = await fetch("/api/public/report-complaint", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      return {
        success: false,
        complaintId: "",
        receivedAt: new Date().toISOString(),
        deadline48h: "",
        deadlineFormatted: "",
        hoursRemaining: 0,
        message: data.error || `HTTP ${res.status}: Failed to submit notice`,
        error: data.error,
      };
    }
    return data;
  } catch (err) {
    return {
      success: false,
      complaintId: "",
      receivedAt: new Date().toISOString(),
      deadline48h: "",
      deadlineFormatted: "",
      hoursRemaining: 0,
      message: err.message || "Network error connecting to complaint endpoint.",
      error: err.message,
    };
  }
}
// =========================================================================
// ENTITY HUBS SERVICE (NVIDIA, DRUSKI, ETC.)
// =========================================================================
export async function fetchEntityProfile(slugOrId) {
  const entity = getCuratedEntity(slugOrId);
  if (!entity) return null;
  const allSignals = await fetchObservableSignals();
  const linked = allSignals.filter(
    (s) =>
      s.entitySlug?.toLowerCase() === entity.slug.toLowerCase() ||
      s.entityId === entity.id ||
      s.entityName?.toLowerCase() === entity.name.toLowerCase(),
  );
  return {
    ...entity,
    activeSignalsCount: linked.filter((s) => s.status === "active").length,
    resolvedSignalsCount: linked.filter((s) => s.status === "resolved").length,
  };
}
export async function fetchEntities() {
  const allSignals = await fetchObservableSignals();
  const baseEntities = getAllCuratedEntities();
  return baseEntities.map((ent) => {
    const linked = allSignals.filter(
      (s) =>
        s.entitySlug?.toLowerCase() === ent.slug.toLowerCase() ||
        s.entityId === ent.id ||
        s.entityName?.toLowerCase() === ent.name.toLowerCase(),
    );
    return {
      ...ent,
      activeSignalsCount: linked.filter((s) => s.status === "active").length,
      resolvedSignalsCount: linked.filter((s) => s.status === "resolved").length,
    };
  });
}
export async function fetchSignalsByEntity(slugOrId) {
  const allSignals = await fetchObservableSignals();
  const norm = slugOrId.toLowerCase().trim();
  return allSignals.filter(
    (s) =>
      s.entitySlug?.toLowerCase() === norm ||
      s.entityId?.toLowerCase() === norm ||
      s.entityName?.toLowerCase() === norm,
  );
}
