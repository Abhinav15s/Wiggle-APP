import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/bootstrap")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const force = url.searchParams.get("refresh") === "1";
        const { getBootstrapPayload } = await import("@/server/bootstrap.server");
        const payload = await getBootstrapPayload(force);
        return Response.json(payload, {
          headers: {
            "Cache-Control": force ? "no-store" : "public, max-age=60, stale-while-revalidate=300",
          },
        });
      },
    },
  },
});
