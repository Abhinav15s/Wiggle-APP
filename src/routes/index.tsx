import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { pageHead } from "@/lib/page-head";
const SignalsPage = lazy(() => import("../wiggle/pages/SignalsPage.jsx"));
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Signals — Wiggle Room",
      "Discover predictions, examine the evidence, and record your own call on technology, markets, and culture.",
    ),
  component: () => (
    <Suspense fallback={null}>
      <SignalsPage />
    </Suspense>
  ),
});
