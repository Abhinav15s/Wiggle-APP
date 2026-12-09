import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/snapshot-signals")({
  server: {
    handlers: {
      GET: async () => {
        const { getSnapshots } = await import("@/server/quotes.server");
        return Response.json(await getSnapshots(), {
          headers: { "Cache-Control": "public, max-age=60" },
        });
      },
    },
  },
});
