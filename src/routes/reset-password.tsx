import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead(
      "Set Your Password — Wiggle Room",
      "Verify your email and securely set a new password for your Wiggle Room account.",
    ),
  component: ResetPassword,
});
function ResetPassword() {
  const [password, setPassword] = useState("");
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("Checking your secure link…");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setReady(Boolean(data.session));
      setMessage(data.session ? "" : "Open the password setup link from your email to continue.");
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setReady(Boolean(session));
      if (session) setMessage("");
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <section className="max-w-md mx-auto w-full py-12 sm:py-20 px-4">
      <p className="forecast-eyebrow text-primary mb-4">WIGGLE ROOM / ACCOUNT ACCESS</p>
      <h1 className="font-display text-3xl font-semibold mb-3">A fresh start.</h1>
      <p className="text-sm text-muted-foreground mb-8">
        Set a new password for your Wiggle Room account.
      </p>
      <form
        className="space-y-5 border-t border-border pt-6"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!ready) return;
          setBusy(true);
          const { error } = await supabase.auth.updateUser({ password });
          setMessage(
            error
              ? error.message
              : "Your password has been saved. You can now sign in with your new password.",
          );
          if (!error) {
            await supabase.auth.signOut();
            setReady(false);
          }
          setBusy(false);
        }}
      >
        <label className="editorial-label">
          New password
          <input
            required
            disabled={!ready}
            minLength={8}
            autoComplete="new-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="editorial-input"
          />
        </label>
        {message && (
          <p role="status" className="text-sm text-muted-foreground">
            {message}
          </p>
        )}
        <Button className="w-full h-11" type="submit" disabled={!ready || busy}>
          {busy ? "Saving…" : "Save new password"}
        </Button>
      </form>
    </section>
  );
}
