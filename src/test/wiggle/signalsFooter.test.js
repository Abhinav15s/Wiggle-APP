import React from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SignalsFooter from "../../wiggle/components/SignalsFooter";

// Disclosures the legal modal can actually open; a footer link outside this set
// would open nothing.
const LEGAL_TABS = ["ai", "signals", "fairuse", "privacy", "terms", "accessibility"];
const INDEX_VIEWS = ["attention", "movers", "watchlist"];

afterEach(cleanup);

function renderFooter() {
  const actions = [];
  const legal = [];
  window.addEventListener("wr-signals-action", (event) => actions.push(event.detail));
  window.addEventListener("open-legal-modal", (event) => legal.push(event.detail));
  const view = render(React.createElement(SignalsFooter));
  return { ...view, actions, legal };
}

function clickButton(view, label) {
  const button = view.getByRole("button", { name: label });
  fireEvent.click(button);
  return button;
}

describe("Signals footer", () => {
  it("sends each index link to the matching view", () => {
    const view = renderFooter();

    for (const [label, viewId] of [
      ["Leaderboard", "attention"],
      ["Movers", "movers"],
      ["Watchlist", "watchlist"],
    ]) {
      clickButton(view, label);
      expect(view.actions.at(-1)).toEqual({ type: "view", view: viewId });
    }
    expect(view.actions.map((action) => action.view)).toEqual(INDEX_VIEWS);
  });

  it("links to methodology and data sources and opens entity suggestion without scrolling", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const view = renderFooter();

    const methodology = view.getByRole("link", { name: "Methodology" });
    expect(methodology).toHaveAttribute("href", "/methodology");

    const sources = view.getByRole("link", { name: "Data sources & pillars" });
    expect(sources).toHaveAttribute("href", "/methodology#sources");

    clickButton(view, "Suggest an entity");
    expect(view.actions.at(-1)).toEqual({ type: "propose" });
    expect(scrollTo).not.toHaveBeenCalled();
    scrollTo.mockRestore();
  });

  it("provides a direct contact mailto link", () => {
    const view = renderFooter();
    const contact = view.getByRole("link", { name: "Contact" });
    expect(contact).toHaveAttribute("href", "mailto:admin@wiggleroom.app");
  });

  it("opens only disclosures the legal modal actually has", () => {
    const view = renderFooter();

    for (const label of [
      "Attention telemetry",
      "AI disclaimer",
      "Fair use",
      "Privacy policy",
      "Terms of service",
      "Accessibility",
    ]) {
      clickButton(view, label);
      expect(view.legal.at(-1)).toBeOneOf(LEGAL_TABS);
    }
    expect(view.legal).toHaveLength(6);
    expect(new Set(view.legal)).toEqual(new Set(LEGAL_TABS));
  });

  it("offers no retired or forecasting section as a link", () => {
    const view = renderFooter();

    for (const retired of [
      "Saved Stories Vault",
      "News Channels",
      "Personalized Stream",
      "Wire",
      "Markets",
      "Account settings",
      "Track record",
      "Propose a topic",
    ]) {
      expect(view.queryByText(retired)).toBeNull();
    }
  });

  it("states the standing disclaimer and current year", () => {
    const view = renderFooter();

    expect(view.getByText(/internet attention and mindshare trends/)).toBeInTheDocument();
    expect(view.getByText(/investment, legal, or medical advice/)).toBeInTheDocument();
    expect(
      view.getByText(new RegExp(`© ${new Date().getFullYear()} Wiggle Room`)),
    ).toBeInTheDocument();
  });
});
