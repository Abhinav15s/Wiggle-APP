import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("../../wiggle/utils/useLenisScroll", () => ({ smoothScrollToTop: vi.fn() }));
import ProfileDialog from "../../wiggle/components/ProfileDialog";
afterEach(cleanup);
describe("Profile panel", () => {
  it("shows the reader, hides forecasting track record by default, and opens watchlist", () => {
    const onClose = vi.fn();
    const seen = [];
    window.addEventListener("wr-signals-action", (e) => seen.push(e.detail));
    render(
      React.createElement(ProfileDialog, {
        user: { name: "Ada Lovelace", email: "ada@example.com" },
        onClose,
        onLogout: vi.fn(),
      }),
    );
    expect(screen.getByText("AL")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Track record" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Watchlist" }));
    expect(seen).toContainEqual({ type: "view", view: "watchlist" });
    expect(onClose).toHaveBeenCalled();
  });
  it("signs out", () => {
    const onLogout = vi.fn();
    render(
      React.createElement(ProfileDialog, {
        user: { name: "Ada", email: "a@b.c" },
        onClose: vi.fn(),
        onLogout,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onLogout).toHaveBeenCalled();
  });
});
