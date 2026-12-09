import { createFileRoute, redirect } from "@tanstack/react-router";

// Old bookmarks now lead to the only content section.
export const Route = createFileRoute("/wire")({
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/", search, replace: true });
  },
});
