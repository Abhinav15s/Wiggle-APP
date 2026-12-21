import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/entity-dossier")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const slug = (url.searchParams.get("slug") || "").trim().slice(0, 120);
        const qid = url.searchParams.get("qid")?.trim().slice(0, 32) ?? null;
        const wikipedia = url.searchParams.get("wikipedia")?.trim().slice(0, 160) ?? null;
        const name = url.searchParams.get("name")?.trim().slice(0, 120) ?? null;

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
