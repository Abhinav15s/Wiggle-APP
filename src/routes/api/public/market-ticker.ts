import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/market-ticker")({
  server: {
    handlers: {
      GET: async () => {
        const { marketTicker } = await import("@/server/quotes.server");
        return Response.json(await marketTicker(), {
          headers: { "Cache-Control": "public, max-age=60" },
        });
      },
    },
  },
});
