import { describe, expect, it } from "vitest";
import { buildTreemapRects } from "../../wiggle/components/signals/HiveShareBreakdown";

describe("Treemap layout proportions", () => {
  it("renders equal-share fixtures with equal areas (±5%)", () => {
    const items = Array.from({ length: 8 }, (_, idx) => ({
      id: `entity-${idx}`,
      weight: 12.5,
    }));

    const rects = buildTreemapRects(items);
    expect(rects).toHaveLength(8);

    const areas = rects.map((r) => r.w * r.h);
    const expectedArea = (100 * 100) / 8;
    for (const area of areas) {
      expect(Math.abs(area - expectedArea) / expectedArea).toBeLessThanOrEqual(0.05);
    }
  });
});
