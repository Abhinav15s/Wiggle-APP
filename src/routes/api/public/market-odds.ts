import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/market-odds")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { runPublicApi } = await import("@/server/public-api.server");
        return runPublicApi(request, "market-odds");
      },
      OPTIONS: async ({ request }) => {
        const { runPublicApi } = await import("@/server/public-api.server");
        return runPublicApi(request, "market-odds");
      },
    },
  },
});
