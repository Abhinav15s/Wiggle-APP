import { createFileRoute } from "@tanstack/react-router";

function isAuthorizedCron(request: Request): boolean {
  const secret = typeof process !== "undefined" ? process.env?.["CRON_SECRET"] : undefined;
  if (!secret) return true;
  const auth = request.headers.get("authorization") || "";
  const headerSecret = request.headers.get("x-cron-secret") || "";
  return auth === `Bearer ${secret}` || headerSecret === secret;
}

async function runScheduledSnapshot(request: Request) {
  if (!isAuthorizedCron(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { getRegistryHiveUniverse, persistHiveSnapshots } = await import("@/server/hive.server");
    const universe = await getRegistryHiveUniverse(true);
    const { inserted, snapshotAt } = await persistHiveSnapshots(universe);
    return Response.json({ ok: true, inserted, snapshotAt });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Snapshot job failed";
    console.error("[api/internal/hive-snapshot-cron] Error:", err);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/internal/hive-snapshot-cron")({
  server: {
    handlers: {
      GET: ({ request }) => runScheduledSnapshot(request),
      POST: ({ request }) => runScheduledSnapshot(request),
    },
  },
});
