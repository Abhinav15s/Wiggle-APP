import { describe, expect, it } from "vitest";
import {
  QUICK_CALL_KEY,
  readQuickCalls,
  writeQuickCall,
  transferableCalls,
  crowdSplit,
  isCallOpen,
} from "../../wiggle/utils/signals/quickCallRules";
const call = {
  signalId: "one",
  title: "A signal",
  direction: "overhyped",
  ownerId: null,
  preview: false,
  savedAt: "2026-12-07T02:31:00Z",
};
const now = Date.parse("2026-12-07T02:31:00Z");
const signal = { id: "one", status: "active", closesAt: "2026-12-08T00:00:00Z" };
describe("One-tap call rules", () => {
  it("persists a guest Unlikely pick across a storage read", () => {
    localStorage.setItem(QUICK_CALL_KEY, JSON.stringify(writeQuickCall([], call)));
    expect(readQuickCalls(localStorage)).toEqual([call]);
  });
  it("replaces rather than duplicates a changed Likely pick", () => {
    expect(writeQuickCall([call], { ...call, direction: "underestimated" })).toEqual([
      { ...call, direction: "underestimated" },
    ]);
  });
  it("rejects directions other than Likely and Unlikely", () => {
    expect(() => writeQuickCall([], { ...call, direction: "YES" })).toThrow();
  });
  it("never migrates source-preview practice picks", () => {
    expect(transferableCalls([{ ...call, preview: true }], [signal], "reader", now)).toEqual([]);
  });
  it("migrates eligible guest picks after sign-in", () => {
    expect(transferableCalls([call], [signal], "reader", now)).toEqual([call]);
  });
  it("does not transfer another account’s unsaved picks", () => {
    expect(transferableCalls([{ ...call, ownerId: "other" }], [signal], "reader", now)).toEqual([]);
  });
  it("does not transfer calls after closing", () => {
    expect(
      transferableCalls([call], [{ ...signal, closesAt: "2026-12-07T02:30:00Z" }], "reader", now),
    ).toEqual([]);
  });
  it("does not allow updates to resolved signals", () => {
    expect(isCallOpen({ ...signal, status: "resolved" }, false, now)).toBe(false);
  });
  it("shows the real crowd split rather than treating evidence as votes", () => {
    expect(crowdSplit({ overhyped: 68, underestimated: 32 }, "underestimated")).toEqual({
      total: 100,
      overhyped: 68,
      underestimated: 32,
      agreement: 32,
    });
  });
  it("does not invent a crowd split when no calls exist", () => {
    expect(crowdSplit({ overhyped: 0, underestimated: 0 }, "overhyped")).toBeNull();
  });
  it("handles corrupted storage without losing the page", () => {
    expect(readQuickCalls({ getItem: () => "{invalid" })).toEqual([]);
  });
});
