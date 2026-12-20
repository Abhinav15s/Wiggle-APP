import { Outlet } from "@tanstack/react-router";
import React, { createContext, useContext, useEffect, useState, Suspense } from "react";
import Header from "./components/Header";
import SignalsFooter from "./components/SignalsFooter";
import CookieBanner from "./components/CookieBanner";
import { supabase } from "./supabaseClient";

const AuthForms = React.lazy(() => import("./components/AuthForms"));
const ProfileDialog = React.lazy(() => import("./components/ProfileDialog"));
const LegalModal = React.lazy(() => import("./components/LegalModal"));
const WorkspaceContext = createContext({});
export function useWorkspace() {
  return useContext(WorkspaceContext);
}

export default function WorkspaceLayout() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState(null);
  const [legalTab, setLegalTab] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSection, setActiveSection] = useState("leaderboard");
  const [watchlistCount, setWatchlistCount] = useState(0);
  useEffect(() => {
    let alive = true;
    const applySession = (session) => {
      if (!alive) return;
      setUser(
        session
          ? {
              id: session.user.id,
              name:
                session.user.user_metadata?.name ||
                session.user.email?.split("@")[0] ||
                "Signal Reader",
              email: session.user.email || "",
              avatar: session.user.user_metadata?.avatar_url || "",
            }
          : null,
      );
    };
    supabase.auth.getSession().then(({ data }) => applySession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => applySession(session));
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    const openLegal = (event) => setLegalTab(event.detail || "about");
    window.addEventListener("open-legal-modal", openLegal);
    return () => window.removeEventListener("open-legal-modal", openLegal);
  }, []);
  const handleOpenAuth = (mode = "login") => setAuthMode(mode);
  return (
    <WorkspaceContext.Provider
      value={{
        user,
        handleOpenAuth,
        searchQuery,
        setSearchQuery,
        activeSection,
        setActiveSection,
        watchlistCount,
        setWatchlistCount,
      }}
    >
      <div className="signals-experience min-h-screen bg-background text-foreground flex flex-col">
        <Header
          user={user}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeSection={activeSection}
          watchlistCount={watchlistCount}
          onAuthClick={() => handleOpenAuth("login")}
          onSignupClick={() => handleOpenAuth("signup")}
          onProfileClick={() => setProfileOpen(true)}
        />
        <CookieBanner onOpenLegal={setLegalTab} />
        <main className="signals-main flex-1 w-full min-w-0 px-4 sm:px-7 lg:px-12 max-w-[1500px] mx-auto">
          <Outlet />
        </main>
        <SignalsFooter />
        {authMode && (
          <Suspense fallback={null}>
            <AuthForms
              mode={authMode}
              onClose={() => setAuthMode(null)}
              onSwitch={setAuthMode}
              onSuccess={(name, email, id) => {
                setUser({ name, email, id });
                setAuthMode(null);
              }}
            />
          </Suspense>
        )}
        {profileOpen && user && (
          <Suspense fallback={null}>
            <ProfileDialog
              user={user}
              onClose={() => setProfileOpen(false)}
              onLogout={() => supabase.auth.signOut()}
            />
          </Suspense>
        )}
        {legalTab && (
          <Suspense fallback={null}>
            <LegalModal isOpen initialTab={legalTab} onClose={() => setLegalTab(null)} />
          </Suspense>
        )}
      </div>
    </WorkspaceContext.Provider>
  );
}
