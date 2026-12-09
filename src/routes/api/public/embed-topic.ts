import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/embed-topic")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { runPublicApi } = await import("@/server/public-api.server");
        return runPublicApi(request, "embed-topic");
      },
      OPTIONS: async ({ request }) => {
        const { runPublicApi } = await import("@/server/public-api.server");
        return runPublicApi(request, "embed-topic");
      },
    },
  },
});
