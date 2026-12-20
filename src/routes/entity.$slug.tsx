import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
// @ts-expect-error untyped JS seed fixture
import { CURATED_ENTITIES } from "../wiggle/utils/signals/entitiesSeedData";

const SignalsPage = lazy(() => import("../wiggle/pages/SignalsPage.jsx"));

type EntityMeta = {
  id: string;
  slug: string;
  name: string;
  arena: string;
  description: string | null;
  image_url: string | null;
};

type FallbackEntity = {
  id: string;
  slug: string;
  name: string;
  arena?: string;
  description?: string;
  imageUrl?: string;
};

async function loadEntityBySlug(slug: string): Promise<EntityMeta | null> {
  const metaEnv =
    typeof import.meta !== "undefined"
      ? (import.meta.env as Record<string, string | undefined> | undefined)
      : undefined;
  const procEnv =
    typeof process !== "undefined"
      ? (process.env as Record<string, string | undefined> | undefined)
      : undefined;
  const sbUrl =
    metaEnv?.["VITE_SUPABASE_URL"] || procEnv?.["VITE_SUPABASE_URL"] || procEnv?.["SUPABASE_URL"];
  const sbKey =
    metaEnv?.["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
    procEnv?.["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
    procEnv?.["SUPABASE_ANON_KEY"];

  if (sbUrl && sbKey) {
    try {
      const encoded = encodeURIComponent(slug);
      const res = await fetch(
        `${String(sbUrl).replace(/\/$/, "")}/rest/v1/entities?is_active=eq.true&or=(slug.eq.${encoded},id.eq.${encoded})&select=id,slug,name,arena,description,image_url&limit=1`,
        {
          headers: {
            apikey: String(sbKey),
            Authorization: `Bearer ${sbKey}`,
            Accept: "application/json",
          },
        },
      );
      if (res.ok) {
        const rows = (await res.json()) as EntityMeta[];
        if (Array.isArray(rows) && rows[0]) return rows[0];
      }
    } catch {
      // Fall back to local fixture
    }
  }

  const fallback = (CURATED_ENTITIES as FallbackEntity[]).find(
    (e: FallbackEntity) =>
      e.slug.toLowerCase() === slug.toLowerCase() || e.id.toLowerCase() === slug.toLowerCase(),
  );
  if (!fallback) return null;
  return {
    id: fallback.id,
    slug: fallback.slug,
    name: fallback.name,
    arena: fallback.arena || "tech",
    description: fallback.description || null,
    image_url: fallback.imageUrl || null,
  };
}

export const Route = createFileRoute("/entity/$slug")({
  loader: async ({ params }) => {
    const entity = await loadEntityBySlug(params.slug);
    return { entity };
  },
  head: ({ loaderData, params }) => {
    const entity = loaderData?.entity;
    const slug = entity?.slug || params.slug;
    const title = entity
      ? `${entity.name} — Mindshare & Attention | Wiggle Room`
      : `Entity Attention — Wiggle Room`;
    const description =
      entity?.description ||
      "Track live internet mindshare, category share, and 7-day attention momentum on Wiggle Room.";
    const canonicalUrl = `https://wiggleroom.app/entity/${encodeURIComponent(slug)}`;
    const image = entity?.image_url || "https://wiggleroom.app/icons/apple-touch-icon.png";

    return {
      links: [{ rel: "canonical", href: canonicalUrl }],
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: canonicalUrl },
        { property: "og:image", content: image },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: EntityRouteComponent,
});

function EntityRouteComponent() {
  const { slug } = Route.useParams();
  const data = Route.useLoaderData();
  const targetId = data?.entity?.id || slug;
  return (
    <Suspense fallback={null}>
      <SignalsPage initialSignalId={targetId} />
    </Suspense>
  );
}
