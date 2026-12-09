export * from "./sourceService";
import { supabase } from "../../supabaseClient";
import { CURATED_SIGNALS } from "./signalsSeedData";
import {
  computeFactOrderImpact,
  getLocalSignalForecasts,
  saveLocalSignalForecast,
  saveLocalSubmittedEvidence,
} from "./sourceService";
import { captureSignalSnapshots } from "./snapshotService";
import { computeSignalGap } from "./signalGapService";
const requireReader = async () => {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email_confirmed_at)
    throw new Error("Please sign in with a verified email to save your calibration.");
  return data.user;
};
export async function fetchObservableSignals(userId) {
  const { data, error } = await supabase
    .from("signals")
    .select("*,signal_snapshots(id,value,source_api,captured_at)")
    .eq("status", "active")
    .order("created_at", { ascending: false });
  if (error) throw error;
  if (!data?.length) return [];
  const ids = data.map((s) => s.id);
  const [a, f, e] = await Promise.all([
    supabase.from("signal_community_aggregates").select("*").in("signal_id", ids),
    userId
      ? supabase.from("signal_forecasts").select("*").eq("user_id", userId).in("signal_id", ids)
      : Promise.resolve({ data: [] }),
    supabase.from("signal_evidence").select("*").in("signal_id", ids),
  ]);
  const local = getLocalSignalForecasts();
  const signals = data.map((row) => {
    const seed = CURATED_SIGNALS.find((s) => s.id === row.id || s.slug === row.slug) || {};
    const agg = a.data?.find((x) => x.signal_id === row.id);
    const fc = f.data?.find((x) => x.signal_id === row.id);
    const evidence = e.data?.filter((x) => x.signal_id === row.id) || [];
    const snapshots = (row.signal_snapshots || []).map((s) => ({
      id: s.id,
      signalId: row.id,
      value: Number(s.value),
      sourceApi: s.source_api,
      capturedAt: s.captured_at,
    }));
    return {
      ...seed,
      ...row.metadata,
      id: row.id,
      title: row.title,
      slug: row.slug,
      description: row.description || seed.description,
      domain: row.domain,
      observableSource: row.observable_source,
      observableTicker: row.observable_ticker,
      observableUnit: row.observable_unit,
      forecastHorizonDays: row.forecast_horizon_days,
      currentValue: row.current_value == null ? undefined : Number(row.current_value),
      currentValueUpdatedAt: row.current_value_updated_at,
      createdAt: row.created_at,
      closesAt: row.closes_at,
      resolvesAt: row.resolves_at,
      status: row.status,
      sourceClaim: row.source_claim || seed.sourceClaim,
      resolutionAuthority: row.resolution_authority || seed.resolutionAuthority,
      checkableMilestone: row.checkable_milestone || seed.checkableMilestone,
      communityP10: agg?.community_p10,
      communityP50: agg?.community_p50,
      communityP90: agg?.community_p90,
      forecasterCount: Number(agg?.forecaster_count || 0),
      evidenceCount: evidence.length,
      topEvidence: evidence.length ? evidence.map(mapEvidence) : seed.topEvidence || [],
      topForecasters: [],
      userForecast: fc
        ? {
            id: fc.id,
            signalId: fc.signal_id,
            userId: fc.user_id,
            p10: Number(fc.p10),
            p50: Number(fc.p50),
            p90: Number(fc.p90),
            rationale: fc.rationale,
            updatedAt: fc.updated_at,
          }
        : userId && local[row.id]?.userId === userId
          ? local[row.id]
          : undefined,
      snapshots: snapshots.length ? snapshots : [],
      signalGap: computeSignalGap(
        { currentValue: Number(row.current_value), domain: row.domain, snapshots },
        agg
          ? {
              p10: agg.community_p10,
              p50: agg.community_p50,
              p90: agg.community_p90,
              forecasterCount: Number(agg.forecaster_count),
            }
          : undefined,
      ),
    };
  });
  return captureSignalSnapshots(signals);
}
function mapEvidence(row) {
  return {
    ...row.metadata,
    id: row.id,
    signalId: row.signal_id,
    userId: row.user_id,
    sourceUrl: row.source_url,
    claim: row.claim,
    excerpt: row.excerpt,
    stance: row.stance,
    category: row.category,
    evidenceType: row.evidence_type,
    upvotes: row.upvotes || 0,
    createdAt: row.created_at,
    ratingsCount: row.ratings_count,
    verifiabilityAvg: row.ratings_count >= 3 ? row.verifiability_avg : undefined,
    relevanceAvg: row.ratings_count >= 3 ? row.relevance_avg : undefined,
  };
}
export async function submitSignalForecast(
  signalId,
  p10,
  p50,
  p90,
  rationale = "",
  user,
  callDirection,
) {
  const reader = await requireReader();
  if (![p10, p50, p90].every(Number.isFinite) || p10 > p50 || p50 > p90)
    throw new Error("Your lower, target, and upper values must be in order.");
  const { data, error } = await supabase
    .from("signal_forecasts")
    .upsert(
      {
        signal_id: signalId,
        user_id: reader.id,
        p10,
        p50,
        p90,
        rationale: rationale?.trim() || "",
        call_direction: callDirection || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "signal_id,user_id" },
    )
    .select()
    .single();
  if (error) throw error;
  const forecast = {
    id: data.id,
    signalId,
    userId: reader.id,
    userName: user?.name,
    p10,
    p50,
    p90,
    rationale,
    callDirection,
    updatedAt: data.updated_at,
  };
  saveLocalSignalForecast(forecast);
  return forecast;
}
export async function submitQuickVote(signal, direction, user) {
  const cur = signal.currentValue || 100;
  const higher = direction === "YES" || direction === "HIGHER";
  let p10, p50, p90;
  if (signal.domain === "attention") {
    p50 = higher
      ? Math.min(100, Math.round((cur + Math.max(3, (100 - cur) * 0.15)) * 10) / 10)
      : Math.max(0, Math.round((cur - Math.max(3, cur * 0.15)) * 10) / 10);
    p10 = higher
      ? Math.max(0, Math.round(cur * 0.98 * 10) / 10)
      : Math.max(0, Math.round((cur - Math.max(6, cur * 0.35)) * 10) / 10);
    p90 = higher
      ? Math.min(100, Math.round((cur + Math.max(6, (100 - cur) * 0.35)) * 10) / 10)
      : Math.min(100, Math.round(cur * 1.02 * 10) / 10);
  } else {
    p10 = Math.round(cur * (higher ? 0.98 : 0.8) * 100) / 100;
    p50 = Math.round(cur * (higher ? 1.08 : 0.92) * 100) / 100;
    p90 = Math.round(cur * (higher ? 1.2 : 1.02) * 100) / 100;
  }
  return submitSignalForecast(
    signal.id,
    p10,
    p50,
    p90,
    `Quick Call: ${direction}`,
    user,
    direction,
  );
}
export async function rateSignalEvidence(evidenceId, verifiability, relevance, userStance) {
  const reader = await requireReader();
  const { error } = await supabase.from("signal_evidence_ratings").upsert(
    {
      evidence_id: evidenceId,
      user_id: reader.id,
      verifiability,
      relevance,
      user_stance: userStance || "neutral",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "evidence_id,user_id" },
  );
  if (error) throw error;
  const { data } = await supabase
    .from("signal_evidence")
    .select("ratings_count,verifiability_avg,relevance_avg")
    .eq("id", evidenceId)
    .single();
  return {
    ratingsCount: data?.ratings_count || 0,
    verifiabilityAvg: data?.ratings_count >= 3 ? data.verifiability_avg : undefined,
    relevanceAvg: data?.ratings_count >= 3 ? data.relevance_avg : undefined,
  };
}
export async function submitSignalEvidence(payload, sourceUrl, claim, evidenceType = "link", user) {
  const p =
    typeof payload === "string"
      ? { signalId: payload, sourceUrl, claim, evidenceType, user }
      : payload;
  const reader = await requireReader();
  const { data, error } = await supabase
    .from("signal_evidence")
    .insert({
      signal_id: p.signalId,
      user_id: reader.id,
      source_url: p.sourceUrl,
      claim: p.claim,
      excerpt: p.excerpt || "",
      stance: p.stance || "yes",
      category: p.category || "filing",
      evidence_type: p.evidenceType || "link",
    })
    .select()
    .single();
  if (error) throw error;
  const entry = {
    ...mapEvidence(data),
    userName: p.user?.name || "Independent Analyst",
    forecastImpact: computeFactOrderImpact(p.sourceUrl, p.claim, p.stance).impactPct,
  };
  saveLocalSubmittedEvidence(entry);
  return entry;
}
export async function fetchSignalEvidence(signalId) {
  const { data, error } = await supabase
    .from("signal_evidence")
    .select("*")
    .eq("signal_id", signalId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(mapEvidence);
}
export async function fetchLiveEvidenceWire(limit = 6) {
  const { data, error } = await supabase
    .from("signal_evidence")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data || []).map((row) => ({
    ...mapEvidence(row),
    ticker: CURATED_SIGNALS.find((s) => s.id === row.signal_id)?.observableTicker,
  }));
}
export async function fetchSignalsLeaderboard() {
  const { data, error } = await supabase
    .from("forecaster_scores")
    .select("*")
    .order("brier_score", { ascending: true })
    .limit(20);
  if (error) throw error;
  return (data || []).map((row, i) => ({
    userId: row.user_id,
    displayName: row.display_name || "Forecaster",
    avatarUrl: row.avatar_url,
    totalForecasts: row.total_forecasts,
    resolvedForecasts: row.resolved_forecasts,
    brierScore: Number(row.brier_score),
    relativeScore: Number(row.relative_score),
    tier: row.tier,
    rank: i + 1,
    calibrationBuckets: row.calibration_buckets || [],
  }));
}
