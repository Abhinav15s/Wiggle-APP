import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const tables = [
      "saved_articles",
      "signal_forecasts",
      "signal_evidence_ratings",
      "forecaster_scores",
      "forecasting_predictions",
      "topic_follows",
      "user_engagement_events",
      "push_subscriptions",
      "signal_watchlists",
      "user_entitlements",
    ] as const;
    for (const table of tables) {
      const { error } = await supabaseAdmin.from(table).delete().eq("user_id", context.userId);
      if (error) throw new Error("Your personal records could not be deleted. Please try again.");
    }
    await supabaseAdmin
      .from("signal_evidence")
      .update({ user_id: null })
      .eq("user_id", context.userId);
    await supabaseAdmin
      .from("signal_complaints")
      .update({ user_id: null })
      .eq("user_id", context.userId);
    await supabaseAdmin
      .from("attention_topics")
      .update({ proposed_by: null })
      .eq("proposed_by", context.userId);
    await supabaseAdmin.from("user_profiles").delete().eq("id", context.userId);
    await supabaseAdmin
      .from("legacy_user_identities")
      .delete()
      .eq("mapped_user_id", context.userId);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(context.userId);
    if (error) throw new Error("Your account could not be deleted. Please try again.");
    return { deleted: true };
  });
