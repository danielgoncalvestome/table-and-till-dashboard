import { describe, it, expect } from "vitest";
import { DEFAULT_LAYOUT, fitLayout, normalizeLayout, overlaps } from "@/lib/overview-layout";
describe("screen-bound workspace", () => {
  it("replaces obsolete widgets with the reference layout", () => {
    expect(normalizeLayout([{ id: "actions", w: 12, h: 1 }])).toEqual(DEFAULT_LAYOUT);
    expect(DEFAULT_LAYOUT.filter((x) => !x.hidden).map((x) => x.id)).toEqual([
      "occupancy",
      "reservations",
      "people",
      "clock",
      "peak",
      "floor",
      "orders",
      "alerts",
      "summary",
      "curve",
    ]);
  });
  it("contains the interactive room as the largest widget", () => {
    expect(DEFAULT_LAYOUT.find((x) => x.id === "floor")).toMatchObject({
      x: 0,
      y: 1,
      w: 6,
      h: 5,
      hidden: false,
    });
  });
  it("has no overlap and never extends past the 12 by 8 screen", () => {
    const visible = DEFAULT_LAYOUT.filter((x) => !x.hidden);
    for (const x of visible) {
      expect(x.x + x.w).toBeLessThanOrEqual(12);
      expect(x.y + x.h).toBeLessThanOrEqual(8);
      for (const other of visible) if (x.id !== other.id) expect(overlaps(x, other)).toBe(false);
    }
  });
  it("moves neighbours to available cells", () => {
    const a = DEFAULT_LAYOUT.find((x) => x.id === "occupancy"),
      b = DEFAULT_LAYOUT.find((x) => x.id === "reservations");
    if (!a || !b) throw Error("missing defaults");
    const fitted = fitLayout([
      { ...a, x: 0, y: 0 },
      { ...b, x: 0, y: 0 },
    ]);
    expect(fitted?.[1]?.x).toBe(3);
    expect(fitted?.[1]?.y).toBe(0);
  });
  it("refuses adding another visible widget to a full screen", () => {
    expect(
      fitLayout(DEFAULT_LAYOUT.map((x) => (x.id === "menu" ? { ...x, hidden: false } : x))),
    ).toBeNull();
  });
  it("falls back safely for corrupt sizes", () => {
    expect(normalizeLayout([{ id: "occupancy", w: 99, h: 99 }])).toEqual(DEFAULT_LAYOUT);
  });
  it("reorganizes a full grid when a moved widget displaces neighbours", () => {
    const moved = DEFAULT_LAYOUT.find((x) => x.id === "orders");
    if (!moved) throw new Error("missing order widget");
    const result = fitLayout([
      { ...moved, x: 9, y: 1 },
      ...DEFAULT_LAYOUT.filter((x) => x.id !== moved.id),
    ]);
    expect(result).not.toBeNull();
    const shown = (result ?? []).filter((x) => !x.hidden);
    for (const item of shown) {
      expect(item.y + item.h).toBeLessThanOrEqual(8);
      for (const other of shown)
        if (item.id !== other.id) expect(overlaps(item, other)).toBe(false);
    }
  });
});
