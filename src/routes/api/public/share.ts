import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/share")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const id = new URL(request.url).searchParams.get("id");
        if (!id || id.length > 200)
          return new Response(null, { status: 302, headers: { location: "/" } });
        const { publicClient } = await import("@/server/public-api.server");
        const { data } = await publicClient()
          .from("broadcast_feed")
          .select("headline,gist,image_url")
          .eq("id", id)
          .maybeSingle();
        const target = `/wire?story=${encodeURIComponent(id)}`;
        if (!data) return new Response(null, { status: 302, headers: { location: target } });
        const escape = (s: unknown) =>
          String(s ?? "").replace(
            /[&<>"']/g,
            (c) =>
              ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
          );
        const title = escape(`${data.headline} | Wiggle Room`);
        const description = escape(Array.isArray(data.gist) ? data.gist.join(" ") : data.gist);
        const image =
          typeof data.image_url === "string" && data.image_url.startsWith("https://")
            ? `<meta property="og:image" content="${escape(data.image_url)}"><meta name="twitter:image" content="${escape(data.image_url)}">`
            : "";
        return new Response(
          `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><meta name="description" content="${description}"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:type" content="article"><meta name="twitter:card" content="summary_large_image">${image}<meta http-equiv="refresh" content="0;url=${escape(target)}"></head><body><a href="${escape(target)}">Read on Wiggle Room</a></body></html>`,
          {
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "Cache-Control": "public, max-age=300",
            },
          },
        );
      },
    },
  },
});
