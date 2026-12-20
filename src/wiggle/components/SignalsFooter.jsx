import React from "react";
import {
  Accessibility,
  Activity,
  ArrowUp,
  BarChart3,
  Bookmark,
  FileText,
  Mail,
  Plus,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { smoothScrollToTop } from "../utils/useLenisScroll";
import WREmblem from "./WREmblem";

const VIEWS = [
  { id: "attention", label: "Mindshare", icon: BarChart3 },
  { id: "watchlist", label: "Watchlist", icon: Bookmark },
];

const METHOD = [
  { type: "methodology", label: "Scoring methodology", icon: Activity },
  { tab: "signals", label: "Attention telemetry", icon: Sparkles },
  { tab: "ai", label: "AI disclaimer", icon: ShieldCheck },
  { tab: "fairuse", label: "Fair use", icon: Scale },
];

const STANDARDS = [
  { tab: "privacy", label: "Privacy policy", icon: FileText },
  { tab: "terms", label: "Terms of service", icon: FileText },
  { tab: "accessibility", label: "Accessibility", icon: Accessibility },
  { href: "mailto:admin@wiggleroom.app", label: "Contact", icon: Mail },
];

const STEPS = [
  {
    title: "Explore the map",
    copy: "See how internet attention splits across Politics, Culture, Economics, Tech & AI, and Crypto.",
  },
  {
    title: "Spot the movers",
    copy: "Track 7-day Hive momentum and compare entities directly against their category peers.",
  },
  {
    title: "Build your watchlist",
    copy: "Bookmark topics and follow real-time shifts in mindshare.",
  },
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
  if (detail.type === "view") {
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
        <div className="site-footer-lede">
          <div className="site-footer-brand">
            <span className="site-footer-wordmark">
              <WREmblem className="h-8 w-8 shrink-0" />
              <span>Wiggle Room</span>
            </span>
            <p>
              Track what is capturing attention across the internet — live mindshare, category
              share, and 7-day momentum across tech, culture, politics, economics, and crypto.
            </p>
          </div>
          <ol className="site-footer-steps" aria-label="How Wiggle Room works">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="site-footer-step-index">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.copy}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="site-footer-columns">
          <nav aria-label="Signals sections">
            <h4>Signals</h4>
            <ul>
              {VIEWS.map(({ id, label, icon: Icon }) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => sendSignalsAction({ type: "view", view: id })}
                  >
                    <Icon className="size-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => sendSignalsAction({ type: "propose" })}>
                  <Plus className="size-3.5 shrink-0" />
                  <span>Propose a topic</span>
                </button>
              </li>
            </ul>
          </nav>

          <nav aria-label="Method and disclosures">
            <h4>Method</h4>
            <ul>
              {METHOD.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() =>
                      item.tab ? openLegalTab(item.tab) : sendSignalsAction({ type: item.type })
                    }
                  >
                    <item.icon className="size-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Standards and legal">
            <h4>Standards</h4>
            <ul>
              {STANDARDS.map((item) => (
                <li key={item.label}>
                  {item.href ? (
                    <a href={item.href}>
                      <item.icon className="size-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </a>
                  ) : (
                    <button type="button" onClick={() => openLegalTab(item.tab)}>
                      <item.icon className="size-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="site-footer-bar">
          <p className="site-footer-copy">
            © {new Date().getFullYear()} Wiggle Room<span aria-hidden="true"> · </span>
            <span className="site-footer-motto">
              Independent perspectives. Observable outcomes.
            </span>
          </p>
          <button type="button" className="site-footer-top" onClick={() => smoothScrollToTop()}>
            <span>Back to top</span>
            <ArrowUp className="size-3.5" />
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
