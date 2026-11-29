import { describe, it, expect } from "vitest";
import { DEFAULT_LAYOUT, WIDGET_MIN_SIZE, addWidgetToLayout, fitLayout, normalizeLayout, overlaps, shrinkLegacyOccupancy } from "@/lib/overview-layout";
describe("screen-bound workspace", () => {
  it("adds a hidden widget at its minimum functional size even after it was enlarged", () => {
    const layout = DEFAULT_LAYOUT.map((x) => ({ ...x, hidden: true, w: 6, h: 5 }));
    const added = addWidgetToLayout(layout, "popular");
    expect(added?.find((x) => x.id === "popular")).toMatchObject({ w: 3, h: 2, hidden: false });
  });
  it("uses the same minimum size for a widget dropped at a chosen position", () => {
    const added = addWidgetToLayout(DEFAULT_LAYOUT.map((x) => ({ ...x, hidden: true })), "menu", { x: 6, y: 3 });
    expect(added?.find((x) => x.id === "menu")).toMatchObject({ x: 6, y: 3, w: 3, h: 3, hidden: false });
  });
  it("keeps every minimum-sized widget within the screen grid without overlapping", () => {
    for (const item of DEFAULT_LAYOUT) {
      const baseline = DEFAULT_LAYOUT.map((x) => ({ ...x, hidden: x.id !== "occupancy" || item.id === "occupancy" }));
      const added = addWidgetToLayout(baseline, item.id, { x: 0, y: 0 });
      expect(added).not.toBeNull();
      const target = added?.find((x) => x.id === item.id);
      expect(target).toMatchObject(WIDGET_MIN_SIZE[item.id]);
      if (!target) throw new Error("missing added widget");
      expect(target.x + target.w).toBeLessThanOrEqual(12);
      expect(target.y + target.h).toBeLessThanOrEqual(8);
      for (const other of added ?? []) if (!other.hidden && item.id !== other.id) expect(overlaps(target, other)).toBe(false);
    }
  });
  it("does not alter existing sizes when an addition cannot fit", () => {
    expect(addWidgetToLayout(DEFAULT_LAYOUT, "popular")).toBeNull();
    expect(DEFAULT_LAYOUT.find((x) => x.id === "orders")).toMatchObject({ w: 3, h: 5 });
  });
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
    expect(fitted?.[1]?.x).toBe(a.w);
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

describe("occupancy widget width", () => {
  it("matches the other KPI widgets by default", () => {
    const w = (id: string) => DEFAULT_LAYOUT.find((x) => x.id === id)?.w;
    expect(w("occupancy")).toBe(w("reservations"));
    expect(WIDGET_MIN_SIZE.occupancy.w).toBe(WIDGET_MIN_SIZE.reservations.w);
  });
  it("upgrades a saved 3-column occupancy layout without leaving a gap", () => {
    const legacy = DEFAULT_LAYOUT.map((x) => {
      const old: Record<string, [number, number]> = { occupancy: [0, 3], reservations: [3, 2], people: [5, 2], clock: [7, 2], peak: [9, 3] };
      const o = old[x.id];
      return o ? { ...x, x: o[0], w: o[1] } : x;
    });
    expect(shrinkLegacyOccupancy(legacy).filter((x) => x.y === 0 && !x.hidden && x.h === 1)).toEqual(
      DEFAULT_LAYOUT.filter((x) => x.y === 0 && !x.hidden && x.h === 1),
    );
  });
});
