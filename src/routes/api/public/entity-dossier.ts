import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/entity-dossier")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const slug = url.searchParams.get("slug") || "";
        const qid = url.searchParams.get("qid");
        const wikipedia = url.searchParams.get("wikipedia");
        const name = url.searchParams.get("name");

        if (!slug) {
          return Response.json(
            { wikidata: null, wikipedia: null, polymarket: null },
            { status: 400 },
          );
        }

        const { getEntityDossier } = await import("@/server/dossier.server");
        const dossier = await getEntityDossier({ slug, qid, wikipedia, name });
        return Response.json(dossier, {
          headers: {
            "Cache-Control": "public, max-age=300, stale-while-revalidate=900",
          },
        });
      },
    },
  },
});
