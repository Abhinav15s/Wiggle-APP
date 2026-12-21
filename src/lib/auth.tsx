import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type AuthMode = "login" | "signup";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  modalMode: AuthMode | null;
  openAuth: (mode: AuthMode) => void;
  closeAuth: () => void;
  signOut: () => Promise<void>;
}

const DISMISS_KEY = "wr_auth_prompt_dismissed_v1";
const PROMPT_DELAY_MS = 4500;

const AuthContext = createContext<AuthContextValue | null>(null);

function toAuthUser(session: Session | null): AuthUser | null {
  const u = session?.user;
  if (!u) return null;
  const email = u.email || "";
  const metaName =
    typeof u.user_metadata?.["name"] === "string" ? u.user_metadata["name"].trim() : "";
  return {
    id: u.id,
    email,
    name: metaName || email.split("@")[0] || "Reader",
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState<AuthMode | null>(null);

  useEffect(() => {
    let alive = true;

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!alive) return;
        setUser(toAuthUser(data.session));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      const nextUser = toAuthUser(session);
      setUser(nextUser);
      if (nextUser) setModalMode(null);
    });

    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Gentle dismissible sign-in prompt for unauthenticated visitors after initial browse
  useEffect(() => {
    if (loading || user) return;
    if (typeof window === "undefined") return;
    try {
      if (window.sessionStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      return;
    }

    const timer = window.setTimeout(() => {
      setModalMode((current) => current ?? "login");
    }, PROMPT_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [loading, user]);

  const openAuth = useCallback((mode: AuthMode) => {
    setModalMode(mode);
  }, []);

  const closeAuth = useCallback(() => {
    setModalMode(null);
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(DISMISS_KEY, "1");
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, modalMode, openAuth, closeAuth, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
