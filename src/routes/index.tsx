import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { pageHead } from "@/lib/page-head";
const SignalsPage = lazy(() => import("../wiggle/pages/SignalsPage.jsx"));
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Wiggle Room — What the internet is paying attention to",
      "Track real-time internet mindshare, 7-day attention momentum, and coverage drivers across Tech & AI, Politics, Economics, Culture, and Crypto.",
    ),
  component: () => (
    <Suspense fallback={null}>
      <SignalsPage />
    </Suspense>
  ),
});
