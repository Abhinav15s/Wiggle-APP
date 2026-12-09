import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { pageHead } from "@/lib/page-head";
const SignalsPage = lazy(() => import("../wiggle/pages/SignalsPage.jsx"));
export const Route = createFileRoute("/signals")({
  head: () =>
    pageHead(
      "Signal Explorer — Wiggle Room",
      "Explore evidence dossiers, public attention, and forecasting signals on Wiggle Room.",
    ),
  component: () => (
    <Suspense fallback={null}>
      <SignalsPage />
    </Suspense>
  ),
});
