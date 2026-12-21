import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/hive-index")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: {
          topics?: Array<{ id?: string; topic?: string; wiki?: string; arena?: string }>;
        } = {};
        try {
          body = (await request.json()) as typeof body;
        } catch {
          return Response.json({ error: "Invalid request body." }, { status: 400 });
        }
        const raw = Array.isArray(body.topics) ? body.topics.slice(0, 60) : [];
        const entries = raw
          .filter((item) => typeof item?.id === "string" && typeof item?.topic === "string")
          .map((item) => ({
            id: item.id!.trim(),
            topic: item.topic!.trim().slice(0, 80),
            ...(typeof item.wiki === "string" && item.wiki.trim()
              ? { wiki: item.wiki.trim().slice(0, 100) }
              : {}),
            ...(typeof item.arena === "string" && item.arena.trim()
              ? { arena: item.arena.trim().slice(0, 40) }
              : {}),
          }))
          .filter((item) => item.id && item.topic);

        const { getHiveBatch, toPublicHiveResult } = await import("@/server/hive.server");
        const rawResults = await getHiveBatch(entries);
        const results = Object.fromEntries(
          Object.entries(rawResults).map(([id, value]) => [id, toPublicHiveResult(value)]),
        );
        const snapshotUpdatedAt =
          Object.values(results).find((item) => item.snapshotAt)?.snapshotAt || null;
        return Response.json(
          { results, snapshotUpdatedAt, updatedAt: new Date().toISOString() },
          { headers: { "Cache-Control": "public, max-age=300" } },
        );
      },
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const topic = url.searchParams.get("topic")?.trim().slice(0, 80);
        const wiki = url.searchParams.get("wiki")?.trim().slice(0, 120) || undefined;
        if (!topic) {
          return Response.json({ error: "Missing ?topic= parameter." }, { status: 400 });
        }
        const { computeTopicHive, toPublicHiveResult } = await import("@/server/hive.server");
        const result = await computeTopicHive(topic.slice(0, 80), wiki);
        return Response.json(toPublicHiveResult(result), {
          headers: { "Cache-Control": "public, max-age=300" },
        });
      },
    },
  },
});
