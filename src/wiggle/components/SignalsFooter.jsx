import React from "react";
import { ArrowUp, Plus } from "lucide-react";
import { smoothScrollToTop } from "../utils/useLenisScroll";
import WREmblem from "./WREmblem";

const INDEX_LINKS = [
  { id: "attention", label: "Leaderboard" },
  { id: "movers", label: "Movers" },
  { id: "watchlist", label: "Watchlist" },
];

const DISCLOSURES = [
  { tab: "signals", label: "Attention telemetry" },
  { tab: "ai", label: "AI disclaimer" },
  { tab: "fairuse", label: "Fair use" },
];

const LEGAL_LINKS = [
  { tab: "privacy", label: "Privacy policy" },
  { tab: "terms", label: "Terms of service" },
  { tab: "accessibility", label: "Accessibility" },
  { href: "mailto:admin@wiggleroom.app", label: "Contact" },
];

function sendSignalsAction(detail) {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  if (path !== "/" && path !== "/signals") {
    const param = detail.type === "view" ? `view=${detail.view}` : `action=${detail.type}`;
    window.location.assign(`/?${param}`);
    return;
  }
  window.dispatchEvent(new CustomEvent("wr-signals-action", { detail }));
  if (detail.type === "view" && detail.view !== "movers") {
    smoothScrollToTop();
  }
}

function openLegalTab(tab) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("open-legal-modal", { detail: tab }));
}

export function SignalsFooter() {
  return (
    <footer className="mt-20 border-t bg-background" aria-label="Site footer">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,320px)_1fr] gap-8 items-start">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2">
              <WREmblem className="size-6 shrink-0" />
              <span className="font-display text-2xl leading-none text-foreground">
                Wiggle Room
              </span>
            </span>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Public internet attention index tracking entity mindshare %, 7-day Hive score
              changes, and linked coverage drivers across Tech &amp; AI, Politics, Culture,
              Economics, and Crypto.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
            <nav aria-label="Index navigation">
              <h4 className="eyebrow text-foreground pb-2 border-b">Index</h4>
              <ul className="mt-3 space-y-2">
                {INDEX_LINKS.map(({ id, label }) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => sendSignalsAction({ type: "view", view: id })}
                      className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline cursor-pointer"
                    >
                      {label}
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => sendSignalsAction({ type: "propose" })}
                    className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground underline-offset-4 hover:underline cursor-pointer"
                  >
                    <Plus aria-hidden="true" className="size-3.5 shrink-0" />
                    <span>Suggest an entity</span>
                  </button>
                </li>
              </ul>
            </nav>

            <nav aria-label="Methodology and sources">
              <h4 className="eyebrow text-foreground pb-2 border-b">Methodology &amp; Sources</h4>
              <ul className="mt-3 space-y-2">
                <li>
                  <a
                    href="/methodology"
                    className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
                  >
                    Methodology
                  </a>
                </li>
                <li>
                  <a
                    href="/methodology#sources"
                    className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
                  >
                    Data sources &amp; pillars
                  </a>
                </li>
                {DISCLOSURES.map((item) => (
                  <li key={item.tab}>
                    <button
                      type="button"
                      onClick={() => openLegalTab(item.tab)}
                      className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline cursor-pointer"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Legal and standards">
              <h4 className="eyebrow text-foreground pb-2 border-b">Legal</h4>
              <ul className="mt-3 space-y-2">
                {LEGAL_LINKS.map((item) => (
                  <li key={item.label}>
                    {item.href ? (
                      <a
                        href={item.href}
                        className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
                      >
                        {item.label}
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openLegalTab(item.tab)}
                        className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline cursor-pointer"
                      >
                        {item.label}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-6 border-t text-xs text-muted-foreground">
          <div className="space-y-1">
            <p>
              © {new Date().getFullYear()} Wiggle Room · The attention index of the open internet.
            </p>
            <p>
              Wiggle Room tracks public internet attention and mindshare trends for informational
              and research purposes. Nothing here is investment, legal, or medical advice.
            </p>
          </div>
          <button
            type="button"
            onClick={() => smoothScrollToTop()}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-md border bg-card px-3 py-1.5 text-xs text-foreground hover:bg-accent transition-colors cursor-pointer shrink-0"
          >
            <span>Back to top</span>
            <ArrowUp aria-hidden="true" className="size-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}

export default SignalsFooter;
