import { act, renderHook, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useQuickCalls from "../../wiggle/components/signals/useQuickCalls";
import { QUICK_CALL_KEY } from "../../wiggle/utils/signals/quickCallRules";
import {
  fetchQuickCallTotals,
  fetchAccountQuickCalls,
  saveAccountQuickCalls,
  deleteAccountQuickCall,
} from "../../wiggle/utils/signals/quickCallService";
vi.mock("../../wiggle/utils/signals/quickCallService", () => ({
  fetchQuickCallTotals: vi.fn(),
  fetchAccountQuickCalls: vi.fn(),
  saveAccountQuickCalls: vi.fn(),
  deleteAccountQuickCall: vi.fn(),
}));
const signal = {
  id: "one",
  title: "A live signal",
  status: "active",
  closesAt: "2099-01-01T00:00:00Z",
};
const guest = {
  signalId: "one",
  title: signal.title,
  direction: "overhyped",
  ownerId: null,
  preview: false,
  savedAt: "2026-12-07T00:00:00Z",
};
beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  fetchQuickCallTotals.mockResolvedValue({});
  fetchAccountQuickCalls.mockResolvedValue([]);
  saveAccountQuickCalls.mockResolvedValue(undefined);
});
afterEach(cleanup);
describe("Guest-to-profile quick calls", () => {
  it("records a guest pick immediately without requiring sign-in", async () => {
    const { result } = renderHook(() =>
      useQuickCalls({ user: null, signals: [signal], preview: false }),
    );
    await waitFor(() => expect(result.current.ready).toBe(true));
    await act(() => result.current.pick(signal, "overhyped"));
    expect(result.current.calls[0]?.direction).toBe("overhyped");
    expect(JSON.parse(localStorage.getItem(QUICK_CALL_KEY) || "[]")[0]?.direction).toBe(
      "overhyped",
    );
    expect(saveAccountQuickCalls).not.toHaveBeenCalled();
  });
  it("transfers on sign-in with insert-only behavior and keeps an existing account choice", async () => {
    localStorage.setItem(QUICK_CALL_KEY, JSON.stringify([guest]));
    const existing = { ...guest, direction: "underestimated", synced: true };
    fetchAccountQuickCalls.mockResolvedValue([existing]);
    const { result, rerender } = renderHook(
      ({ user }) => useQuickCalls({ user, signals: [signal], preview: false }),
      { initialProps: { user: null } },
    );
    await waitFor(() => expect(result.current.calls).toHaveLength(1));
    rerender({ user: { id: "reader" } });
    await waitFor(() => expect(result.current.calls[0]?.synced).toBe(true));
    expect(saveAccountQuickCalls).toHaveBeenCalledWith([guest], "reader", true);
    expect(result.current.calls[0]?.direction).toBe("underestimated");
    expect(JSON.parse(localStorage.getItem(QUICK_CALL_KEY) || "[]")).toEqual([]);
  });
  it("keeps local picks when the profile write fails", async () => {
    localStorage.setItem(QUICK_CALL_KEY, JSON.stringify([guest]));
    saveAccountQuickCalls.mockRejectedValue(new Error("offline"));
    const { result } = renderHook(() =>
      useQuickCalls({ user: { id: "reader" }, signals: [signal], preview: false }),
    );
    await waitFor(() => expect(result.current.notice).toContain("Profile saving is unavailable"));
    expect(result.current.calls[0]?.direction).toBe("overhyped");
    expect(JSON.parse(localStorage.getItem(QUICK_CALL_KEY) || "[]")).toEqual([guest]);
  });
  it("never submits practice picks to a signed-in profile", async () => {
    localStorage.setItem(QUICK_CALL_KEY, JSON.stringify([{ ...guest, preview: true }]));
    const { result } = renderHook(() =>
      useQuickCalls({ user: { id: "reader" }, signals: [signal], preview: true }),
    );
    await waitFor(() => expect(fetchAccountQuickCalls).toHaveBeenCalled());
    expect(saveAccountQuickCalls).not.toHaveBeenCalled();
    expect(result.current.calls[0]?.preview).toBe(true);
  });
  it("does not expose profile picks after sign-out", async () => {
    fetchAccountQuickCalls.mockResolvedValue([{ ...guest, synced: true }]);
    const { result, rerender } = renderHook(
      ({ user }) => useQuickCalls({ user, signals: [signal], preview: false }),
      { initialProps: { user: { id: "reader" } } },
    );
    await waitFor(() => expect(result.current.calls).toHaveLength(1));
    await act(async () => {
      rerender({ user: null });
    });
    expect(result.current.calls).toEqual([]);
  });

  it("undoes a guest pick when the same side is tapped again", async () => {
    const { result } = renderHook(() =>
      useQuickCalls({ user: null, signals: [signal], preview: false }),
    );
    await waitFor(() => expect(result.current.ready).toBe(true));
    await act(() => result.current.pick(signal, "overhyped"));
    await act(() => result.current.pick(signal, "overhyped"));
    expect(result.current.calls).toEqual([]);
    expect(JSON.parse(localStorage.getItem(QUICK_CALL_KEY) || "[]")).toEqual([]);
  });
  it("removes a saved profile pick when tapped again", async () => {
    fetchAccountQuickCalls
      .mockResolvedValueOnce([{ ...guest, synced: true }])
      .mockResolvedValue([]);
    const { result } = renderHook(() =>
      useQuickCalls({ user: { id: "reader" }, signals: [signal], preview: false }),
    );
    await waitFor(() => expect(result.current.calls).toHaveLength(1));
    await act(() => result.current.pick(signal, "overhyped"));
    expect(deleteAccountQuickCall).toHaveBeenCalledWith("one", "reader");
    expect(result.current.calls).toEqual([]);
  });
});
