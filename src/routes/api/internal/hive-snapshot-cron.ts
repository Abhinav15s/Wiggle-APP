import { createHash, timingSafeEqual } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";

function constantTimeEquals(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

export function isAuthorizedCron(request: Request): boolean {
  const rawSecret = typeof process !== "undefined" ? process.env?.["CRON_SECRET"] : undefined;
  const secret = rawSecret?.trim();
  if (!secret) return false;

  const auth = request.headers.get("authorization") || "";
  const headerSecret = request.headers.get("x-cron-secret") || "";
  return constantTimeEquals(auth, `Bearer ${secret}`) || constantTimeEquals(headerSecret, secret);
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
    console.error("[api/internal/hive-snapshot-cron] Error:", err);
    return Response.json({ ok: false, error: "Snapshot job failed" }, { status: 500 });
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
