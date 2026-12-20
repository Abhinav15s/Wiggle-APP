// =========================================================================
// WIGGLE ROOM: TOPIC PROPOSAL & VERIFICATION PIPELINE
// Server-side endpoint for proposing and auto-verifying Attention Share attention topics
// =========================================================================

import { fetchAttentionIndex, ATTENTION_CONFIG } from "./_lib/attention.js";

export const PROPOSAL_CONFIG = {
  MAX_PROPOSALS_PER_DAY: 5,
  BLOCKED_TERMS: [
    "meme",
    "inu",
    "pepe",
    "shib",
    "doge",
    "rugpull",
    "ponzi",
    "scam",
    "presidential campaign",
    "vote for",
    "super pac",
    "re-elect",
    "fundraiser",
    "buy now",
    "ico",
    "airdrop",
    "crypto scam",
    "terrorist",
    "propaganda",
  ],
};

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

/**
 * Checks if a Wikidata entity represents a human (P31 = Q5)
 */
async function checkIsHuman(wikibaseItem) {
  if (!wikibaseItem) return false;
  try {
    const url = `https://www.wikidata.org/wiki/Special:EntityData/${encodeURIComponent(wikibaseItem)}.json`;
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": ATTENTION_CONFIG.USER_AGENT },
    });
    if (!res.ok) return false;
    const json = await res.json();
    const entity = json.entities?.[wikibaseItem];
    if (!entity || !entity.claims) return false;

    const p31Claims = entity.claims.P31;
    if (Array.isArray(p31Claims)) {
      return p31Claims.some((c) => c.mainsnak?.datavalue?.value?.id === "Q5");
    }
    return false;
  } catch (err) {
    console.warn(`[ProposeTopic] Wikidata check error for ${wikibaseItem}:`, err.message);
    return false;
  }
}

/**
 * Main proposal handler
 */
export default async function handler(req, res, supabase) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  const userId = req.userId;
  const rawTopic = (req.body?.topic || req.body?.input || "").trim();
  if (!rawTopic || rawTopic.length < 2) {
    return res
      .status(400)
      .json({ error: "Please enter a valid topic name (at least 2 characters)." });
  }

  // Validate UUID format before querying Postgres to prevent 22P02 error
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    userId,
  );

  // 2. Rate-limiting check: max 5 proposals per user per 24 hours
  if (isUUID) {
    try {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count, error: countErr } = await supabase
        .from("attention_topics")
        .select("id", { count: "exact", head: true })
        .eq("proposed_by", userId)
        .gte("created_at", oneDayAgo);

      if (!countErr && count != null && count >= PROPOSAL_CONFIG.MAX_PROPOSALS_PER_DAY) {
        return res.status(429).json({
          error: `Daily proposal limit reached (${PROPOSAL_CONFIG.MAX_PROPOSALS_PER_DAY} proposals per 24 hours). Please try again tomorrow.`,
        });
      }
    } catch (err) {
      console.warn("[ProposeTopic] Rate limit check bypass on DB note:", err.message);
    }
  }

  // 3. Step A: Resolve input to canonical Wikipedia title via REST summary endpoint
  let summary = null;
  try {
    const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(rawTopic)}`;
    const sumRes = await fetch(summaryUrl, {
      headers: {
        Accept: "application/json",
        "User-Agent": ATTENTION_CONFIG.USER_AGENT,
      },
    });

    if (sumRes.status === 404) {
      return res.status(200).json({
        status: "rejected",
        reason: `No established Wikipedia article found for "${rawTopic}". Topics must correspond to an existing, verifiable Wikipedia subject.`,
        verification: { input: rawTopic, resolved: false, checkedAt: new Date().toISOString() },
      });
    }

    if (!sumRes.ok) {
      return res.status(502).json({
        error: `Wikipedia verification service returned status ${sumRes.status}. Please try again shortly.`,
      });
    }

    summary = await sumRes.json();
  } catch (err) {
    return res.status(500).json({
      error: `Failed to connect to Wikipedia summary service: ${err.message}`,
    });
  }

  if (summary.type === "disambiguation") {
    return res.status(200).json({
      status: "rejected",
      reason: `"${rawTopic}" is a disambiguation page on Wikipedia. Please specify the exact subject title (e.g. "Cryptocurrency" instead of "Crypto").`,
      verification: {
        input: rawTopic,
        isDisambiguation: true,
        checkedAt: new Date().toISOString(),
      },
    });
  }

  const canonicalTitle = summary.titles?.canonical || summary.title;
  const displayName = summary.titles?.display
    ? summary.titles.display.replace(/<[^>]+>/g, "")
    : canonicalTitle.replace(/_/g, " ");
  const wikibaseItem = summary.wikibase_item || null;
  const description = summary.description || "";
  const topicSlug = slugify(canonicalTitle);

  // 4. Step B: Dedupe check against existing attention topics or seed topics
  const SEED_CANONICAL_ARTICLES = {
    cryptocurrency: { slug: "crypto-hive-7d", name: "Cryptocurrency" },
    prediction_market: { slug: "pm-hive-14d", name: "Prediction Markets" },
    chatgpt: { slug: "chatgpt-hive-14d", name: "ChatGPT" },
    elon_musk: { slug: "elon-musk-hive-7d", name: "Elon Musk" },
    climate_change: { slug: "climate-hive-14d", name: "Climate Change" },
    taylor_swift: { slug: "taylor-swift-hive-7d", name: "Taylor Swift" },
    artificial_intelligence: { slug: "ai-hive-14d", name: "Artificial Intelligence" },
  };

  const seedMatch = SEED_CANONICAL_ARTICLES[canonicalTitle.toLowerCase()];
  if (seedMatch) {
    return res.status(200).json({
      status: "duplicate",
      slug: seedMatch.slug,
      displayName: seedMatch.name,
      existingStatus: "listed",
      message: `Topic already exists in Wiggle Room as "${seedMatch.name}".`,
    });
  }

  try {
    const { data: existingTopic } = await supabase
      .from("attention_topics")
      .select("id, slug, display_name, status")
      .or(`wiki_article.eq."${canonicalTitle.replace(/"/g, '\\"')}",slug.eq."${topicSlug}"`)
      .maybeSingle();

    if (existingTopic) {
      return res.status(200).json({
        status: "duplicate",
        slug: existingTopic.slug,
        displayName: existingTopic.display_name,
        existingStatus: existingTopic.status,
        message: `Topic already exists in Wiggle Room as "${existingTopic.display_name}".`,
      });
    }
  } catch (e) {
    // If table not yet migrated, continue
  }

  // 5. Step C: Durability check via fetchAttentionIndex
  const attention = await fetchAttentionIndex(canonicalTitle);

  if (!attention) {
    return res.status(200).json({
      status: "rejected",
      reason: `Unable to retrieve verified readership metrics from Wikimedia for "${canonicalTitle}". The subject may be too new or lacking sufficient telemetry.`,
      verification: {
        canonicalArticle: canonicalTitle,
        dataAvailable: false,
        checkedAt: new Date().toISOString(),
      },
    });
  }

  if (attention.observedDays < ATTENTION_CONFIG.MIN_OBSERVED_DAYS) {
    return res.status(200).json({
      status: "rejected",
      reason: `Article has only ${attention.observedDays} days of recorded readership on Wikipedia (minimum ${ATTENTION_CONFIG.MIN_OBSERVED_DAYS} days required for durable topic tracking).`,
      verification: {
        canonicalArticle: canonicalTitle,
        observedDays: attention.observedDays,
        minObservedDaysRequired: ATTENTION_CONFIG.MIN_OBSERVED_DAYS,
        checkedAt: new Date().toISOString(),
      },
    });
  }

  if (attention.avgDailyViews < ATTENTION_CONFIG.MIN_AVG_DAILY_VIEWS) {
    return res.status(200).json({
      status: "rejected",
      reason: `Average readership is ${attention.avgDailyViews.toLocaleString()} views/day (minimum ${ATTENTION_CONFIG.MIN_AVG_DAILY_VIEWS.toLocaleString()} views/day required for broad public attention).`,
      verification: {
        canonicalArticle: canonicalTitle,
        avgDailyViews: attention.avgDailyViews,
        minAvgDailyViewsRequired: ATTENTION_CONFIG.MIN_AVG_DAILY_VIEWS,
        checkedAt: new Date().toISOString(),
      },
    });
  }

  // 6. Step D: Exclusions & Review Routing
  let requiresReview = false;
  let reviewReason = null;
  let isHuman = false;

  // Check 1: Living person / public figure via Wikidata
  if (wikibaseItem) {
    isHuman = await checkIsHuman(wikibaseItem);
    if (isHuman) {
      requiresReview = true;
      reviewReason =
        "Living person / public figure topics require manual editorial review prior to opening public forecasting.";
    }
  }

  // Check 2: Blocked terms (scams, memecoins, partisan slogans)
  const fullTextToInspect = `${canonicalTitle} ${displayName} ${description}`.toLowerCase();
  for (const term of PROPOSAL_CONFIG.BLOCKED_TERMS) {
    if (fullTextToInspect.includes(term)) {
      requiresReview = true;
      reviewReason = `Topic matched protected filter list ("${term}") and has been queued for editorial review.`;
      break;
    }
  }

  // Check 3: Explicit partisan political campaigns
  if (
    description.toLowerCase().includes("presidential campaign") ||
    description.toLowerCase().includes("candidate in the")
  ) {
    requiresReview = true;
    reviewReason =
      "Political campaign topics require editorial review prior to opening forecasting.";
  }

  const finalStatus = requiresReview ? "review" : "listed";
  const now = new Date().toISOString();

  const verificationPayload = {
    canonicalArticle: canonicalTitle,
    observedDays: attention.observedDays,
    avgDailyViews: attention.avgDailyViews,
    latest7dMean: attention.latest7dMean,
    peak90dMean: attention.peak90dMean,
    isHuman,
    wikidataId: wikibaseItem,
    durabilityPassed: true,
    checkedAt: now,
  };

  // 7. Step E: Insert into attention_topics
  let createdTopic = null;
  try {
    const { data: inserted, error: insertErr } = await supabase
      .from("attention_topics")
      .insert({
        slug: topicSlug,
        wiki_article: canonicalTitle,
        display_name: displayName,
        proposed_by: userId,
        status: finalStatus,
        status_reason:
          reviewReason || "Automatically verified and listed via Wikimedia durability check.",
        verification: verificationPayload,
        created_at: now,
        listed_at: finalStatus === "listed" ? now : null,
      })
      .select()
      .single();

    if (insertErr) {
      return res
        .status(500)
        .json({ status: "error", error: "Your proposal could not be saved. Please try again." });
      // Fallback object if table is not yet migrated in Supabase
      createdTopic = {
        id: `topic-${topicSlug}`,
        slug: topicSlug,
        wiki_article: canonicalTitle,
        display_name: displayName,
        status: finalStatus,
        status_reason: reviewReason,
        verification: verificationPayload,
      };
    } else {
      createdTopic = inserted;
    }
  } catch (err) {
    return res.status(500).json({ status: "error", error: "Your proposal could not be saved." });
    createdTopic = {
      id: `topic-${topicSlug}`,
      slug: topicSlug,
      wiki_article: canonicalTitle,
      display_name: displayName,
      status: finalStatus,
      status_reason: reviewReason,
      verification: verificationPayload,
    };
  }

  // 8. If listed: Backfill 90 days of real snapshots and create 7d and 14d signals
  const createdSignals = [];

  if (finalStatus === "listed") {
    const closes7d = new Date(Date.now() + 7 * 86400000).toISOString();
    const closes14d = new Date(Date.now() + 14 * 86400000).toISOString();

    const signal7d = {
      title: `Where will public attention for ${displayName} sit on the Hive Index?`,
      slug: `${topicSlug}-hive-7d`,
      description: `Public attention and hive attention benchmark for ${displayName} tracked on the 0–100 Hive Index.`,
      domain: "attention",
      observable_source: "wikipedia_pageviews",
      observable_ticker: canonicalTitle,
      observable_unit: "Index",
      forecast_horizon_days: 7,
      current_value: attention.index,
      current_value_updated_at: now,
      status: "active",
      created_at: now,
      closes_at: closes7d,
      resolves_at: closes7d,
      topic_id: createdTopic.id,
    };

    const signal14d = {
      title: `Where will public attention for ${displayName} sit on the Hive Index?`,
      slug: `${topicSlug}-hive-14d`,
      description: `Public attention and hive attention benchmark for ${displayName} tracked on the 0–100 Hive Index.`,
      domain: "attention",
      observable_source: "wikipedia_pageviews",
      observable_ticker: canonicalTitle,
      observable_unit: "Index",
      forecast_horizon_days: 14,
      current_value: attention.index,
      current_value_updated_at: now,
      status: "active",
      created_at: now,
      closes_at: closes14d,
      resolves_at: closes14d,
      topic_id: createdTopic.id,
    };

    // Insert signals
    try {
      const { data: upsertedSignals, error: signalErr } = await supabase
        .from("signals")
        .upsert([signal7d, signal14d], { onConflict: "slug" })
        .select("id, slug");

      if (!signalErr && upsertedSignals && upsertedSignals.length > 0) {
        createdSignals.push(...upsertedSignals);

        // Backfill 90 days of authentic daily snapshots into signal_snapshots
        if (Array.isArray(attention.dailyHistory) && attention.dailyHistory.length > 0) {
          const snapshotRows = [];
          for (const sig of upsertedSignals) {
            for (const pt of attention.dailyHistory) {
              snapshotRows.push({
                signal_id: sig.id,
                value: pt.index,
                source_api: "wikipedia_pageviews",
                captured_at: pt.date,
              });
            }
          }
          await supabase.from("signal_snapshots").insert(snapshotRows);
        }
      } else {
        return res.status(500).json({
          status: "error",
          error: "The topic was saved, but its signals could not be created.",
        });
      }
    } catch (e) {
      console.warn("[ProposeTopic] Signal and snapshot insert note:", e.message);
      createdSignals.push(signal7d, signal14d);
    }
  }

  return res.status(200).json({
    status: finalStatus,
    topic: createdTopic,
    signals: createdSignals,
    attentionIndex: attention.index,
    reason: reviewReason || "Automatically listed and ready for forecasting.",
    verification: verificationPayload,
  });
}
