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
const ARENA_TO_DOMAIN = {
  politics: "politics",
  culture: "attention",
  tech: "ai_tech",
  macro: "business_macro",
  crypto: "crypto",
};

export async function fetchActiveEntities() {
  const { data, error } = await supabase
    .from("entities")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  if (!data?.length) return [];

  const ids = data.map((e) => e.id);
  const { data: evidenceRows } = await supabase
    .from("signal_evidence")
    .select("*")
    .in("signal_id", ids);

  return data.map((row) => {
    const seed = CURATED_SIGNALS.find((s) => s.id === row.id || s.slug === row.slug) || {};
    const evidence = (evidenceRows || []).filter((x) => x.signal_id === row.id);
    return {
      ...seed,
      id: row.id,
      slug: row.slug,
      name: row.name,
      entityName: row.name,
      title: row.name,
      type: row.type,
      arena: row.arena,
      domain: ARENA_TO_DOMAIN[row.arena] || seed.domain || "ai_tech",
      description: row.description || "",
      aliases: Array.isArray(row.aliases) ? row.aliases : [],
      wikipediaArticle: row.wikipedia_article || row.external_ids?.wikipedia_title || undefined,
      externalIds:
        row.external_ids && typeof row.external_ids === "object"
          ? row.external_ids
          : seed.externalIds || {},
      imageUrl: row.image_url || seed.imageUrl,
      tags: Array.isArray(row.tags) ? row.tags : [],
      isActive: row.is_active,
      createdAt: row.created_at,
      observableTicker: seed.observableTicker || row.name,
      topEvidence: evidence.length ? evidence.map(mapEvidence) : seed.topEvidence || [],
    };
  });
}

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
      forecasterCount: Number(agg?.forecaster_count || 0),
      evidenceCount: evidence.length,
      topEvidence: evidence.length ? evidence.map(mapEvidence) : seed.topEvidence || [],
      topForecasters: [],
      userForecast: fc
        ? {
            id: fc.id,
            signalId: fc.signal_id,
            userId: fc.user_id,
            callDirection: fc.call_direction,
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
              yesCount: Number(agg.yes_count || 0),
              noCount: Number(agg.no_count || 0),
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
export async function submitSignalForecast(signalId, callDirection, rationale = "", user) {
  const reader = await requireReader();
  const normalized = callDirection || "YES";
  const { data, error } = await supabase
    .from("signal_forecasts")
    .upsert(
      {
        signal_id: signalId,
        user_id: reader.id,
        call_direction: normalized,
        rationale: rationale?.trim() || "",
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
    callDirection: normalized,
    rationale: rationale?.trim() || "",
    updatedAt: data.updated_at,
  };
  saveLocalSignalForecast(forecast);
  return forecast;
}
export async function submitQuickVote(signal, direction, user) {
  return submitSignalForecast(signal.id, direction, `Quick Call: ${direction}`, user);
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
