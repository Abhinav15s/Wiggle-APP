import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/sports-ticker")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { runPublicApi } = await import("@/server/public-api.server");
        return runPublicApi(request, "sports-ticker");
      },
      OPTIONS: async ({ request }) => {
        const { runPublicApi } = await import("@/server/public-api.server");
        return runPublicApi(request, "sports-ticker");
      },
    },
  },
});
