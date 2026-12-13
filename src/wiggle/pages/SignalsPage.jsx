import React from "react";
import SignalsView from "../components/SignalsView";
import { useWorkspace } from "../WorkspaceLayout";
export default function SignalsPage() {
  const { user, handleOpenAuth } = useWorkspace() ?? {};
  return (
    <SignalsView
      user={user}
      onOpenAuth={handleOpenAuth}
      initialSignalId={new URLSearchParams(window.location.search).get("signal") || undefined}
    />
  );
}
