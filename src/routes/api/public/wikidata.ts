import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/wikidata")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const qid = url.searchParams.get("qid");
        const slug = url.searchParams.get("slug");
        const wikipedia = url.searchParams.get("wikipedia");

        const { fetchWikidataProfile } = await import("@/server/wikidata.server");
        const profile = await fetchWikidataProfile({ qid, slug, wikipedia });
        return Response.json(
          { profile },
          {
            headers: {
              "Cache-Control": "public, max-age=3600",
            },
          },
        );
      },
    },
  },
});
