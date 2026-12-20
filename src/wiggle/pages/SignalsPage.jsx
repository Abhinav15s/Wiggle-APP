import React from "react";
import SignalsView from "../components/SignalsView";
import { useWorkspace } from "../WorkspaceLayout";

function readInitialSignalFromLocation() {
  if (typeof window === "undefined") return undefined;
  const entityMatch = window.location.pathname.match(/^\/entity\/([^/?#]+)/);
  if (entityMatch?.[1]) {
    try {
      return decodeURIComponent(entityMatch[1]);
    } catch {
      return entityMatch[1];
    }
  }
  return new URLSearchParams(window.location.search).get("signal") || undefined;
}

export default function SignalsPage({ initialSignalId }) {
  const { user, handleOpenAuth } = useWorkspace() ?? {};
  const resolvedInitialId = initialSignalId || readInitialSignalFromLocation();
  return (
    <SignalsView
      user={user}
      onOpenAuth={handleOpenAuth}
      initialSignalId={resolvedInitialId}
    />
  );
}
