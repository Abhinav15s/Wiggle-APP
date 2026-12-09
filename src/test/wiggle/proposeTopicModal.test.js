import React, { StrictMode } from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProposeTopicModal } from "../../wiggle/components/signals/ProposeTopicModal";
import { ReportModal } from "../../wiggle/components/signals/ReportModal";

vi.mock("../../wiggle/utils/signals/signalsService", () => ({
  proposeAttentionTopic: vi.fn(),
  proposeSourcedClaim: vi.fn(),
  submitSection5Complaint: vi.fn(),
}));
vi.mock("../../wiggle/supabaseClient", () => ({ supabase: {} }));

afterEach(cleanup);

describe("Proposal modal lifecycle", () => {
  it("keeps hook order stable across repeated open and close transitions", () => {
    const onClose = vi.fn();
    const modal = (isOpen) =>
      React.createElement(
        StrictMode,
        null,
        React.createElement(ProposeTopicModal, { isOpen, onClose }),
      );
    const { rerender } = render(modal(false));

    for (let cycle = 0; cycle < 3; cycle++) {
      expect(() => rerender(modal(true))).not.toThrow();
      fireEvent.keyDown(window, { key: "Escape" });
      expect(onClose).toHaveBeenCalledTimes(cycle + 1);
      expect(() => rerender(modal(false))).not.toThrow();
      fireEvent.keyDown(window, { key: "Escape" });
      expect(onClose).toHaveBeenCalledTimes(cycle + 1);
    }
  });

  it("keeps report hooks stable when the dialog or its signal becomes available", () => {
    const onClose = vi.fn();
    const signal = { id: "test-signal", title: "Test prediction" };
    const modal = (isOpen, selectedSignal) =>
      React.createElement(
        StrictMode,
        null,
        React.createElement(ReportModal, { isOpen, signal: selectedSignal, onClose }),
      );
    const { rerender } = render(modal(false, null));
    expect(() => rerender(modal(true, null))).not.toThrow();
    expect(() => rerender(modal(true, signal))).not.toThrow();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(() => rerender(modal(false, signal))).not.toThrow();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(() => rerender(modal(true, signal))).not.toThrow();
  });
});
