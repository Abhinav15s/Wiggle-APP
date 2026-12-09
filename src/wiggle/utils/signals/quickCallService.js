import { supabase } from "../../supabaseClient";
import { callLabels } from "./quickCallRules";

export async function fetchQuickCallTotals() {
  const { data, error } = await supabase.rpc("signal_directional_totals");
  if (error) throw error;
  return Object.fromEntries((data || []).map((row) => [row.signal_id, row]));
}
export async function fetchAccountQuickCalls(userId) {
  const { data, error } = await supabase
    .from("signal_directional_calls")
    .select("signal_id,direction,created_at,updated_at,signals(title,status)")
    .eq("user_id", userId);
  if (error) throw error;
  return (data || []).map((row) => ({
    signalId: row.signal_id,
    direction: row.direction,
    title: row.signals?.title || "Published signal",
    savedAt: row.updated_at,
    status: row.signals?.status,
    synced: true,
  }));
}
export async function saveAccountQuickCalls(calls, userId, preserveExisting = false) {
  if (!calls.length) return;
  if (calls.some((c) => !Object.hasOwn(callLabels, c.direction))) throw new Error("Invalid call.");
  const { error } = await supabase.from("signal_directional_calls").upsert(
    calls.map((c) => ({ signal_id: c.signalId, user_id: userId, direction: c.direction })),
    { onConflict: "signal_id,user_id", ignoreDuplicates: preserveExisting },
  );
  if (error) throw error;
}
export async function deleteAccountQuickCall(signalId, userId) {
  const { error } = await supabase
    .from("signal_directional_calls")
    .delete()
    .eq("signal_id", signalId)
    .eq("user_id", userId);
  if (error) throw error;
}
export async function fetchAccountWatchlist(userId) {
  const { data, error } = await supabase
    .from("signal_watchlists")
    .select("signal_id")
    .eq("user_id", userId);
  if (error) throw error;
  return (data || []).map((row) => row.signal_id);
}
export async function syncAccountWatchlist(signalIds, userId) {
  if (!signalIds?.length) return;
  const { error } = await supabase.from("signal_watchlists").upsert(
    signalIds.map((signalId) => ({ signal_id: signalId, user_id: userId })),
    { onConflict: "signal_id,user_id", ignoreDuplicates: true },
  );
  if (error) throw error;
}
export async function saveAccountWatchlistItem(signalId, userId) {
  const { error } = await supabase
    .from("signal_watchlists")
    .upsert({ signal_id: signalId, user_id: userId }, { onConflict: "signal_id,user_id" });
  if (error) throw error;
}
export async function deleteAccountWatchlistItem(signalId, userId) {
  const { error } = await supabase
    .from("signal_watchlists")
    .delete()
    .eq("signal_id", signalId)
    .eq("user_id", userId);
  if (error) throw error;
}
