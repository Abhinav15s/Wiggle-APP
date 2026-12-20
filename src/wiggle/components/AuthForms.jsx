import React, { useState } from "react";
import { Eye, EyeSlash } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { FEATURE_FORECASTING } from "@/lib/featureFlags";
import { supabase } from "../supabaseClient";
import WREmblem from "./WREmblem";
import EditorialDialog from "./EditorialDialog";
export default function AuthForms({ mode, onClose, onSwitch, onSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [recovery, setRecovery] = useState(false);
  const finish = async (data) => {
    if (data.session)
      onSuccess(
        data.session.user.user_metadata?.name || email.split("@")[0],
        data.session.user.email || email,
        data.session.user.id,
      );
  };
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (recovery) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + "/reset-password",
        });
        if (error) throw error;
        setMessage("Check your email for a secure password setup link.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name }, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) await finish(data);
        else setMessage("Check your email to verify your account, then sign in.");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await finish(data);
      }
    } catch (e) {
      setMessage(e.message || "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function social(provider) {
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin },
      });
      if (error) throw error;
    } catch (e) {
      setMessage(e.message || "Sign-in could not be completed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <EditorialDialog
      title={
        recovery
          ? "Reset your password"
          : mode === "login"
            ? "Welcome back."
            : FEATURE_FORECASTING
              ? "Make your own call."
              : "Track live mindshare."
      }
      description={
        recovery
          ? "We’ll send a secure link to your email."
          : mode === "login"
            ? FEATURE_FORECASTING
              ? "Your watchlist. Your predictions. Your perspective."
              : "Your watchlist. Your entities. Live mindshare."
            : FEATURE_FORECASTING
              ? "A point of view today. A track record tomorrow."
              : "Follow what the internet is paying attention to."
      }
      onClose={onClose}
      className="editorial-auth"
    >
      <div className="editorial-dialog-body">
        {!recovery && (
          <>
            <div className="editorial-tabs mb-6" aria-label="Account access">
              <Button
                variant="ghost"
                className={mode === "login" ? "is-active" : ""}
                onClick={() => onSwitch("login")}
              >
                Sign in
              </Button>
              <Button
                variant="ghost"
                className={mode === "signup" ? "is-active" : ""}
                onClick={() => onSwitch("signup")}
              >
                Create account
              </Button>
            </div>
            <div className="grid gap-3">
              <Button
                variant="outline"
                className="h-11 w-full"
                disabled={busy}
                onClick={() => social("google")}
              >
                <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                Continue with Google
              </Button>
            </div>
            <div className="editorial-divider">
              <span>or with email</span>
            </div>
          </>
        )}
        <form onSubmit={submit} className="space-y-5">
          {mode === "signup" && !recovery && (
            <label className="editorial-label">
              Your name
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                placeholder="Alex Morgan"
                className="editorial-input"
              />
            </label>
          )}
          <label className="editorial-label">
            Email address
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="you@example.com"
              className="editorial-input"
            />
          </label>
          {!recovery && (
            <label className="editorial-label">
              Password
              <div className="relative">
                <input
                  required
                  minLength={8}
                  type={visible ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  placeholder="At least 8 characters"
                  className="editorial-input pr-12"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  type="button"
                  className="absolute right-1 top-1 text-muted-foreground"
                  onClick={() => setVisible(!visible)}
                  aria-label={visible ? "Hide password" : "Show password"}
                >
                  {visible ? <EyeSlash /> : <Eye />}
                </Button>
              </div>
            </label>
          )}
          {message && (
            <p role="status" className="editorial-feedback">
              {message}
            </p>
          )}
          <Button className="w-full h-11" disabled={busy} type="submit">
            {busy
              ? "Connecting…"
              : recovery
                ? "Send reset link"
                : mode === "signup"
                  ? "Create account"
                  : "Sign in"}
          </Button>
        </form>
        <Button
          variant="link"
          className="mt-4 h-auto p-0 text-xs text-muted-foreground"
          onClick={() => {
            setRecovery(!recovery);
            setMessage("");
          }}
        >
          {recovery ? "Back to sign in" : "Forgot your password?"}
        </Button>
        <div className="editorial-auth-footer">
          <WREmblem className="size-5" />
          <span>Wiggle Room</span>
        </div>
      </div>
    </EditorialDialog>
  );
}
