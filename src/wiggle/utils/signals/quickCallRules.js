export const QUICK_CALL_KEY = "wr_signals_quick_calls_v1";
export const callLabels = {
  underestimated: "Likely",
  overhyped: "Unlikely",
};

export function isQuickCall(value) {
  return (
    value &&
    typeof value.signalId === "string" &&
    value.signalId.length > 0 &&
    value.signalId.length <= 200 &&
    Object.hasOwn(callLabels, value.direction) &&
    typeof value.title === "string" &&
    value.title.length <= 1000 &&
    typeof value.preview === "boolean" &&
    (value.ownerId === null || typeof value.ownerId === "string") &&
    typeof value.savedAt === "string" &&
    Number.isFinite(Date.parse(value.savedAt))
  );
}
export function readQuickCalls(storage) {
  try {
    const data = JSON.parse(storage.getItem(QUICK_CALL_KEY) || "[]");
    return Array.isArray(data) ? data.filter(isQuickCall).slice(-200) : [];
  } catch {
    return [];
  }
}
export function writeQuickCall(calls, call) {
  if (!isQuickCall(call)) throw new Error("Choose Likely or Unlikely.");
  return [
    ...calls.filter((c) => !(c.signalId === call.signalId && c.ownerId === call.ownerId)),
    call,
  ].slice(-200);
}
export function isCallOpen(signal, preview, now = Date.now()) {
  return preview || (signal.status === "active" && Date.parse(signal.closesAt) > now);
}
export function transferableCalls(calls, signals, userId, now = Date.now()) {
  return calls.filter(
    (c) =>
      !c.preview &&
      (c.ownerId === null || c.ownerId === userId) &&
      signals.some((s) => s.id === c.signalId && isCallOpen(s, false, now)),
  );
}
export function crowdSplit(totals, direction) {
  const overhyped = Number(totals?.overhyped || 0),
    underestimated = Number(totals?.underestimated || 0);
  const total = overhyped + underestimated;
  if (!Number.isFinite(total) || total <= 0 || overhyped < 0 || underestimated < 0) return null;
  return {
    total,
    overhyped: Math.round((overhyped / total) * 100),
    underestimated: Math.round((underestimated / total) * 100),
    agreement: Math.round(((direction === "overhyped" ? overhyped : underestimated) / total) * 100),
  };
}
