import EditorialDialog from "./EditorialDialog";
import { Button } from "@/components/ui/button";
import React, { useState, useRef } from "react";
import { Shield, Scroll, Sparkle, Scales, Wheelchair, Pulse } from "@phosphor-icons/react";
const LegalModal = ({ isOpen, onClose, initialTab = "ai" }) => {
  const [activeTab, setActiveTab] = useState(initialTab);
  const navigation = useRef(null);
  const content = useRef(null);
  React.useEffect(() => {
    if (!isOpen) return;
    const selected = navigation.current?.querySelector('[aria-pressed="true"]');
    if (selected && navigation.current)
      navigation.current.scrollTo({
        left: selected.offsetLeft - navigation.current.offsetLeft - 12,
      });
    if (content.current) content.current.scrollTop = 0;
  }, [activeTab, isOpen]);
  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);
  if (!isOpen) return null;
  const tabs = [
    { id: "ai", label: "AI Disclaimer", icon: Sparkle },
    { id: "signals", label: "Forecasting & Telemetry", icon: Pulse },
    { id: "fairuse", label: "Fair Use", icon: Scales },
    { id: "privacy", label: "Privacy Policy", icon: Shield },
    { id: "terms", label: "Terms of Service", icon: Scroll },
    { id: "accessibility", label: "Accessibility", icon: Wheelchair },
  ];
  return (
    <EditorialDialog
      title="Privacy & disclosures"
      eyebrow="WIGGLE ROOM / THE FINE PRINT"
      onClose={onClose}
      className="editorial-legal"
    >
      <div className="editorial-legal-layout">
        {/* Sidebar Tabs */}
        <div
          ref={navigation}
          data-lenis-prevent="true"
          className="editorial-legal-nav"
          aria-label="Legal topics"
        >
          {tabs.map((tab) => (
            <Button
              variant="ghost"
              aria-pressed={activeTab === tab.id}
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 font-sans text-xs   text-left rounded-md transition-all whitespace-nowrap cursor-pointer
                  ${
                    activeTab === tab.id
                      ? "is-active"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/5 border border-transparent"
                  }`}
            >
              <tab.icon className="w-3.5 h-3.5 flex-shrink-0" weight="bold" />
              <span>{tab.label}</span>
            </Button>
          ))}
        </div>

        {/* Content Area */}
        <div ref={content} data-lenis-prevent="true" className="editorial-legal-content">
          {activeTab === "ai" && (
            <div className="space-y-4">
              <h3 className="editorial-section-title">AI Generation &amp; Accuracy Disclaimer</h3>
              <p>
                <strong className="text-foreground">Wiggle Room</strong> operates as an automated
                epistemic intelligence terminal. We utilize automated Artificial Intelligence
                pipelines (Large Language Models) to index public telemetry, structure claim
                evidence, and summarize primary sources.
              </p>
              <div className="bg-muted/5 border-l-2 border-primary rounded-r-lg p-4 font-medium italic text-muted-foreground">
                Because summaries and divergence commentaries are generated automatically via LLM
                pipelines, they may occasionally contain synthesis errors or misinterpretations of
                underlying source material.
              </div>
              <p>
                Our platform is designed for informational discovery and epistemic analysis, not as
                a substitute for primary source journalism or regulatory filings. Users should{" "}
                <strong className="text-foreground">
                  always click through to the original publisher or primary filing link provided
                </strong>{" "}
                for the complete, authoritative record.
              </p>
            </div>
          )}

          {activeTab === "signals" && (
            <div className="space-y-4">
              <h3 className="editorial-section-title">
                Epistemic Meta-Terminal &amp; UK Regulatory Disclosure
              </h3>
              <p>
                <strong className="text-foreground">Wiggle Room</strong> is a read-only epistemic
                &amp; attention meta-terminal that compares verified empirical evidence against
                public forecasting consensus and live attention velocity (Wikimedia pageviews,
                search trends, and open repositories).
              </p>
              <div className="bg-primary/10 border-l-2 border-primary rounded-r-lg p-4 font-sans text-xs text-primary/90 leading-relaxed">
                <strong>IMPORTANT UK FCA &amp; GAMBLING COMMISSION NOTICE:</strong> Wiggle Room is
                an independent data and research terminal. Wiggle Room is NOT a licensed betting
                intermediary under the UK Gambling Act 2005, nor an authorized financial services
                provider, exchange, or investment advisor under the UK Financial Conduct Authority
                (FCA). Users cannot wager, deposit, stake, or win real money, cryptocurrency, or
                anything of monetary value on forecast outcomes.
              </div>
              <h4 className="font-bold text-foreground text-sm sm:text-base mt-4 mb-2">
                Non-Monetary Calibration &amp; Simulated History
              </h4>
              <p>
                Personal calibration calls and reputation points (<code>rep</code>) are 100%
                free-to-play epistemic accuracy metrics with zero monetary value. Where historical
                intraday orderbook microstructure is interpolated for visual benchmarking alongside
                live Wikimedia and filing snapshots, it is provided strictly for analytical
                illustration and is not a financial instrument or tradable orderbook.
              </p>
            </div>
          )}

          {activeTab === "fairuse" && (
            <div className="space-y-4">
              <h3 className="editorial-section-title">
                Copyright, Attribution &amp; UK Fair Dealing
              </h3>
              <p>
                <strong className="text-foreground">Wiggle Room</strong> indexes factual event
                metadata and links readers directly to primary publishers and official regulatory
                filings.
              </p>
              <p>
                We do not claim ownership over underlying news facts or external reporting. All
                external trademarks and original articles remain the property of their respective
                publishers.
              </p>
              <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
                <li>
                  We do not hotlink copyrighted press agency photography; visual thumbnails use
                  licensed Unsplash editorial imagery, Creative Commons (Wikimedia Commons with
                  attribution), or nominative entity logos via Logo.dev.
                </li>
                <li>
                  We provide clear attribution and direct outbound links to drive readers to primary
                  source articles and official filings.
                </li>
                <li>
                  User-submitted evidence and comments are subject to our 48-hour
                  notice-and-takedown workflow under Section 5 of the UK Defamation Act 2013.
                </li>
              </ul>
            </div>
          )}

          {activeTab === "privacy" && (
            <div className="space-y-5">
              <h3>Privacy policy</h3>
              <p>How Wiggle Room handles your account, predictions, and visits to Signals.</p>
              <h4>Accounts &amp; submissions</h4>
              <p>
                Our authentication provider stores your account email, display name, and sign-in
                information. If you choose Google sign-in, Google processes the sign-in and shares
                the account information needed to authenticate you. Your browser stores the session
                information that keeps you signed in.
              </p>
              <p>
                Recorded forecasts and proposals are stored with the information you submit.
                Complaint notices include your legal name, email, the disputed words, and your
                explanation so the site operator can review the notice. Published predictions and
                evidence may be visible to other readers; complaint contact details are not part of
                the public catalogue.
              </p>
              <h4>Browser storage</h4>
              <p>
                Your watchlist and guest quick calls are saved in this browser. When you sign in,
                eligible quick calls on open published signals are saved to your profile without
                replacing calls already on your account. Source-preview practice picks stay in this
                browser and are not scored or included in crowd totals. Public crowd comparisons
                show only combined profile-call counts, not individual readers’ identities. The
                storage notice saves its dismissal locally; it does not send an analytics consent
                choice to Google Consent Mode. Clearing browser storage removes locally saved picks
                and preferences and may sign you out.
              </p>
              <h4>Visitor analytics</h4>
              <p>
                Wiggle Room does not use third-party advertising trackers or behavioral analytics
                cookies.
              </p>
              <div className="editorial-privacy-note space-y-3">
                <p>
                  We record clicks and other actions for every visitor, unless your browser sends a
                  Global Privacy Control signal.
                </p>
                <p>
                  We count basic visit statistics for every visitor, whatever you choose on our
                  cookie banner: pages visited, time on page, page speed and errors. This uses no
                  cookies and doesn’t identify you.
                </p>
              </div>
              <h4>Hosting &amp; necessary cookies</h4>
              <p>
                Our hosting provider sets one strictly necessary cookie. It makes sure every page
                you load comes from the same version of the site. It holds no information about you
                and expires within 7 days.
              </p>
              <h4>Fonts, sources &amp; external services</h4>
              <p>
                Google Fonts receives a network request, including your IP address and browser
                request information, when fonts load. Where a source image is served by Wikimedia or
                Unsplash, that image provider receives the information needed to deliver it. Cached
                source-image addresses may be stored in your browser. Opening an external evidence
                or source link takes you to that publisher, whose own privacy policy applies.
              </p>
              <h4>Your data rights</h4>
              <p>
                Depending on where you live, you may have rights to access, correct, export, or
                delete your personal data and to complain to your local data protection authority,
                including the UK Information Commissioner’s Office. The Signals screen does not
                currently provide self-service account export or deletion controls.
              </p>
              <p className="text-xs text-muted-foreground border-t border-border pt-5">
                Updated 7 December 2026
              </p>
            </div>
          )}

          {activeTab === "terms" && (
            <div className="space-y-4">
              <h3 className="editorial-section-title">Terms of Service</h3>
              <p>
                By accessing or using Wiggle Room, you agree to be bound by these Terms of Service.
              </p>
              <h4 className="font-bold text-foreground text-sm sm:text-base mt-4 mb-2">
                1. Acceptance of Terms
              </h4>
              <p>
                Wiggle Room is provided "as is" and "as available". We reserve the right to modify
                or discontinue the service at any time without notice.
              </p>
              <h4 className="font-bold text-foreground text-sm sm:text-base mt-4 mb-2">
                2. User Conduct
              </h4>
              <p>
                You agree not to misuse the service, including but not limited to attempting to
                breach security, reverse-engineer the AI pipelines, or utilize automated bots to
                scrape our synthesized data without permission.
              </p>
              <h4 className="font-bold text-foreground text-sm sm:text-base mt-4 mb-2">
                3. Limitation of Liability
              </h4>
              <p>
                In no event shall Wiggle Room or its operators be liable for any indirect,
                incidental, special, consequential, or punitive damages arising out of your use of
                the service or reliance on AI-generated summaries.
              </p>
              <h4 className="font-bold text-foreground text-sm sm:text-base mt-4 mb-2">
                4. Account Termination
              </h4>
              <p>
                We reserve the right to suspend or terminate accounts that violate these terms or
                abuse the platform resources.
              </p>
            </div>
          )}

          {activeTab === "accessibility" && (
            <div className="space-y-4">
              <h3 className="editorial-section-title">Accessibility Statement (WCAG 2.1 AA)</h3>
              <p>
                Wiggle Room is committed to ensuring digital accessibility for people with
                disabilities. We are continually improving the user experience for everyone and
                applying the relevant accessibility standards.
              </p>
              <h4 className="font-bold text-foreground text-sm sm:text-base mt-4 mb-2">
                Conformance Status
              </h4>
              <p>
                The Web Content Accessibility Guidelines (WCAG) defines requirements for designers
                and developers to improve accessibility for people with disabilities. Wiggle Room is
                conformant with <strong className="text-foreground">WCAG 2.1 level AA</strong>.
              </p>
              <h4 className="font-bold text-foreground text-sm sm:text-base mt-4 mb-2">
                Accessibility Features
              </h4>
              <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
                <li>
                  <strong className="text-foreground">Keyboard Navigation:</strong> All interactive
                  elements, including modals, menus, and articles, are navigable via keyboard (Tab,
                  Enter, Escape) with visible focus indicators.
                </li>
                <li>
                  <strong className="text-foreground">Semantic HTML:</strong> We use appropriate
                  structural tags and ARIA landmarks to ensure assistive technologies can parse the
                  content correctly.
                </li>
                <li>
                  <strong className="text-foreground">Color Contrast:</strong> Text elements are
                  designed to meet or exceed the 4.5:1 AA contrast ratio standard against dark
                  backgrounds.
                </li>
                <li>
                  <strong className="text-foreground">Image Alt Text:</strong> Signal thumbnails and
                  imagery include descriptive alt text for entities and subjects.
                </li>
              </ul>
              <h4 className="font-bold text-foreground text-sm sm:text-base mt-4 mb-2">Feedback</h4>
              <p>
                We welcome your feedback on the accessibility of Wiggle Room. If you encounter
                accessibility barriers, please{" "}
                <a href="mailto:admin@wiggleroom.app">contact our support team</a>.
              </p>
            </div>
          )}
        </div>
      </div>
    </EditorialDialog>
  );
};
export default LegalModal;
