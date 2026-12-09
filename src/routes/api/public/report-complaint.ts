import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/report-complaint")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { runPublicApi } = await import("@/server/public-api.server");
        return runPublicApi(request, "report-complaint");
      },
      OPTIONS: async ({ request }) => {
        const { runPublicApi } = await import("@/server/public-api.server");
        return runPublicApi(request, "report-complaint");
      },
    },
  },
});
