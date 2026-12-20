import { createFileRoute, redirect } from "@tanstack/react-router";

// Retired Explorer route now redirects to the unified Mindshare leaderboard.
export const Route = createFileRoute("/signals")({
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/", search, replace: true });
  },
});
