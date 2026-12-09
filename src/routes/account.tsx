import { createFileRoute, redirect } from "@tanstack/react-router";

// Old bookmarks now lead to the only content section.
export const Route = createFileRoute("/account")({
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/", search, replace: true });
  },
});
