import { createFileRoute, redirect } from "@tanstack/react-router";

// Old bookmarks now lead to the only content section.
export const Route = createFileRoute("/markets")({
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/", search, replace: true });
  },
});
