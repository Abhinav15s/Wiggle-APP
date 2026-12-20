import { describe, expect, it } from "vitest";
import { FEATURE_FORECASTING } from "../../lib/featureFlags";

describe("Feature flags", () => {
  it("disables legacy forecasting UI by default", () => {
    expect(FEATURE_FORECASTING).toBe(false);
  });
});
