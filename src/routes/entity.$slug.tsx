import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/entity/$slug")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/entities/$slug", params: { slug: params.slug }, replace: true });
  },
});
