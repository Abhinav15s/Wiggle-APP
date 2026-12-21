import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/wikidata")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const qid = url.searchParams.get("qid")?.trim().slice(0, 32) ?? null;
        const slug = url.searchParams.get("slug")?.trim().slice(0, 120) ?? null;
        const wikipedia = url.searchParams.get("wikipedia")?.trim().slice(0, 160) ?? null;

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
