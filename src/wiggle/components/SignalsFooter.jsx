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
    <footer className="site-footer" aria-label="Site footer">
      <div className="site-footer-inner">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,320px)_1fr] gap-8 items-start">
          <div className="site-footer-brand">
            <span className="site-footer-wordmark">
              <WREmblem className="size-6 shrink-0" />
              <span>Wiggle Room</span>
            </span>
            <p>
              Public internet attention index tracking entity mindshare %, 7-day Hive score
              changes, and linked coverage drivers across Tech &amp; AI, Politics, Culture,
              Economics, and Crypto.
            </p>
          </div>

          <div className="site-footer-columns">
            <nav aria-label="Index navigation">
              <h4>Index</h4>
              <ul>
                {INDEX_LINKS.map(({ id, label }) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => sendSignalsAction({ type: "view", view: id })}
                    >
                      <span>{label}</span>
                    </button>
                  </li>
                ))}
                <li>
                  <button type="button" onClick={() => sendSignalsAction({ type: "propose" })}>
                    <Plus aria-hidden="true" className="size-3.5 shrink-0" />
                    <span>Suggest an entity</span>
                  </button>
                </li>
              </ul>
            </nav>

            <nav aria-label="Methodology and sources">
              <h4>Methodology &amp; Sources</h4>
              <ul>
                <li>
                  <a href="/methodology">
                    <span>Methodology</span>
                  </a>
                </li>
                <li>
                  <a href="/methodology#sources">
                    <span>Data sources &amp; pillars</span>
                  </a>
                </li>
                {DISCLOSURES.map((item) => (
                  <li key={item.tab}>
                    <button type="button" onClick={() => openLegalTab(item.tab)}>
                      <span>{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Legal and standards">
              <h4>Legal</h4>
              <ul>
                {LEGAL_LINKS.map((item) => (
                  <li key={item.label}>
                    {item.href ? (
                      <a href={item.href}>
                        <span>{item.label}</span>
                      </a>
                    ) : (
                      <button type="button" onClick={() => openLegalTab(item.tab)}>
                        <span>{item.label}</span>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        <div className="site-footer-bar">
          <p className="site-footer-copy">
            © {new Date().getFullYear()} Wiggle Room<span aria-hidden="true"> · </span>
            <span className="site-footer-motto">
              The attention index of the open internet.
            </span>
          </p>
          <button type="button" className="site-footer-top" onClick={() => smoothScrollToTop()}>
            <span>Back to top</span>
            <ArrowUp aria-hidden="true" className="size-3.5" />
          </button>
        </div>

        <p className="site-footer-disclaimer">
          Wiggle Room tracks public internet attention and mindshare trends for informational and
          research purposes. Nothing here is investment, legal, or medical advice.
        </p>
      </div>
    </footer>
  );
}

export default SignalsFooter;
