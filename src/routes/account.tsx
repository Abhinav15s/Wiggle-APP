import { createFileRoute, Link } from "@tanstack/react-router";
import { Bookmark, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useWatchlist } from "@/lib/watchlist";
import { PageHeading } from "@/components/entity-bits";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Account — Wiggle Room" },
      { name: "description", content: "Manage your Wiggle Room profile and preferences." },
    ],
  }),
  component: AccountPage,
});

function getInitials(name: string, email: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
  }
  const base = parts[0] || email.split("@")[0] || "WR";
  return base.slice(0, 2).toUpperCase();
}

function AccountPage() {
  const { user, isMockAuth, openAuth, signOut } = useAuth();
  const { slugs } = useWatchlist();

  if (!user) {
    return (
      <>
        <PageHeading
          eyebrow="Account"
          title="Sign in to Wiggle Room"
          intro="Save watchlists, manage preferences, and follow entities across every arena."
        />
        <div className="mx-auto max-w-xl px-4 py-14 text-center">
          <p className="text-sm text-muted-foreground">You aren&apos;t signed in right now.</p>
          <div className="mt-5 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => openAuth("login")}
              className="cursor-pointer rounded-md border bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => openAuth("signup")}
              className="cursor-pointer rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Sign up
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeading
        eyebrow="Account"
        title="Account & settings"
        intro="Your profile, saved watchlist summary, and notification preferences."
      />
      <div className="mx-auto max-w-3xl space-y-6 px-4 pt-6 sm:px-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border bg-card p-5">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-base font-semibold tracking-wide text-primary-foreground">
              {getInitials(user.name, user.email)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-semibold text-foreground">{user.name}</h2>
                {isMockAuth && (
                  <span className="eyebrow rounded-xs bg-signal/10 px-1.5 py-0.5 text-[10px] text-signal">
                    Demo session
                  </span>
                )}
              </div>
              <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md border bg-background px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            Sign out
          </button>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border bg-card p-5">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Watchlist</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {slugs.length === 0
                ? "You aren't following any entities yet."
                : `Following ${slugs.length} ${slugs.length === 1 ? "entity" : "entities"}.`}
            </p>
          </div>
          <Link
            to="/watchlist"
            className="inline-flex items-center gap-2 rounded-md border bg-background px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent"
          >
            <Bookmark className="size-3.5" aria-hidden="true" />
            Open watchlist
          </Link>
        </section>

        <section className="rounded-md border bg-card p-5">
          <h3 className="text-sm font-semibold text-foreground">Notifications &amp; digest</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Weekly attention summaries and sharp-mover alerts will be configurable here once live
            accounts are enabled.
          </p>
        </section>
      </div>
    </>
  );
}
