import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

export function AuthModal() {
  const { modalMode, isMockAuth, openAuth, closeAuth, mockSignIn } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: "error" | "info" } | null>(null);

  useEffect(() => {
    setMessage(null);
    setRecovery(false);
  }, [modalMode]);

  useEffect(() => {
    if (!modalMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAuth();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalMode, closeAuth]);

  if (!modalMode) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (isMockAuth) {
        if (recovery) {
          setMessage({
            text: "Demo mode: password reset isn't needed — just log in with any password.",
            tone: "info",
          });
        } else {
          mockSignIn(email, modalMode === "signup" ? name : undefined);
        }
        return;
      }

      if (recovery) {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage({
          text: "Check your email for a password reset link.",
          tone: "info",
        });
      } else if (modalMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: name.trim() ? { name: name.trim() } : {},
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        if (data.session) {
          closeAuth();
        } else {
          setMessage({
            text: "Check your inbox to verify your email, then log in.",
            tone: "info",
          });
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        closeAuth();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not complete request.";
      setMessage({ text: msg, tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setBusy(true);
    setMessage(null);
    try {
      if (isMockAuth) {
        mockSignIn("demo@wiggleroom.app", "Demo Reader");
        return;
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
      if (error) throw error;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google sign-in could not be started.";
      setMessage({ text: msg, tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-primary/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuth();
      }}
    >
      <div className="relative w-full max-w-md rounded-md border bg-card p-6 shadow-xl sm:p-7">
        <button
          type="button"
          onClick={closeAuth}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 rounded-sm p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-4" aria-hidden="true" />
        </button>

        <span className="eyebrow text-signal">Wiggle Room</span>
        <h2 id="auth-modal-title" className="mt-1 font-display text-3xl leading-tight">
          {recovery
            ? "Reset your password"
            : modalMode === "signup"
              ? "Create an account"
              : "Log in to Wiggle Room"}
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {recovery
            ? "Enter your email and we'll send a reset link."
            : "Save your watchlist across devices and track live Hive attention."}
        </p>

        {!recovery && (
          <div className="mt-5 grid grid-cols-2 rounded-md border bg-background p-1 text-sm">
            <button
              type="button"
              onClick={() => openAuth("login")}
              className={cn(
                "rounded-sm py-1.5 font-medium transition-colors",
                modalMode === "login"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => openAuth("signup")}
              className={cn(
                "rounded-sm py-1.5 font-medium transition-colors",
                modalMode === "signup"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Sign up
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {modalMode === "signup" && !recovery && (
            <div>
              <label htmlFor="auth-name" className="eyebrow mb-1.5 block text-muted-foreground">
                Name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="eyebrow mb-1.5 block text-muted-foreground">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
            />
          </div>

          {!recovery && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="auth-password" className="eyebrow text-muted-foreground">
                  Password
                </label>
                {modalMode === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      setRecovery(true);
                      setMessage(null);
                    }}
                    className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={modalMode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-md border bg-background px-3 py-2 pr-10 text-sm outline-none focus:border-foreground"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          )}

          {message && (
            <p
              role="status"
              className={cn(
                "rounded-md border px-3 py-2 text-xs",
                message.tone === "error"
                  ? "border-down/40 bg-down/10 text-down"
                  : "border-signal/40 bg-signal/10 text-foreground",
              )}
            >
              {message.text}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {busy
              ? "Please wait…"
              : recovery
                ? "Send reset link"
                : modalMode === "signup"
                  ? "Create account"
                  : "Log in"}
          </button>
        </form>

        {!recovery && (
          <>
            <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              <span>or</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="w-full rounded-md border bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-60"
            >
              Continue with Google
            </button>
          </>
        )}

        <div className="mt-4 flex items-center justify-between border-t pt-4 text-xs text-muted-foreground">
          {recovery ? (
            <button
              type="button"
              onClick={() => {
                setRecovery(false);
                setMessage(null);
              }}
              className="underline underline-offset-4 hover:text-foreground"
            >
              Back to log in
            </button>
          ) : (
            <span>No account required to browse</span>
          )}
          <button
            type="button"
            onClick={closeAuth}
            className="font-medium text-foreground underline underline-offset-4 hover:text-signal"
          >
            Continue without signing in
          </button>
        </div>
      </div>
    </div>
  );
}
