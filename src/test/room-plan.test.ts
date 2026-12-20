import { describe, expect, it } from "vitest";
import { decorOf, moved, nextLabel, planItems, planWrites, resized, turned, withSeats, type PlanItem, type PlanTableRow } from "@/lib/room-plan";

const row = (id: string, patch: Partial<PlanTableRow> = {}): PlanTableRow => ({ id, label: id, seats: 4, min_seats: 2, max_seats: 6, shape: "square", x: 100, y: 100, w: 80, h: 80, rotation: 0, color: null, zone_id: "z1", online: true, active: true, ...patch });
const zone = { id: "z1", decor: [{ id: "d1", type: "wall", label: "Parede", x: 0, y: 0, w: 200, h: 12, rotation: 0, color: null }, "lixo", { type: "door" }] };
const one = (items: PlanItem[], id: string) => { const i = items.find((x) => x.id === id); if (!i) throw new Error(id); return i; };

describe("room plan draft", () => {
  it("loads tables and the valid objects of each zone", () => {
    expect(decorOf(zone).map((d) => d.id)).toEqual(["d1"]);
    const items = planItems([row("1", { x: 10 }), row("2")], [zone]);
    expect(items.map((i) => `${i.kind}:${i.id}`)).toEqual(["decor:d1", "table:1", "table:2"]);
    expect(one(items, "1")).toMatchObject({ min: 2, seats: 4, max: 6, zoneId: "z1" });
  });
  it("spreads tables that were never placed", () => {
    const items = planItems([row("1"), row("2")], []);
    expect(one(items, "1").x).not.toBe(one(items, "2").x);
  });
  it("moves on the grid and never resizes below the minimum", () => {
    const items = planItems([row("1")], []);
    expect(one(moved(items, ["1"], 13, -4, true), "1")).toMatchObject({ x: 110, y: 100 });
    expect(resized(one(items, "1"), -500, -500, true)).toMatchObject({ w: 20, h: 8 });
    expect(resized({ ...one(items, "1"), rotation: 90 }, 0, 40, true)).toMatchObject({ w: 120, h: 80 });
    expect(turned(-20, true)).toBe(345);
  });
  it("keeps minimum ≤ ideal ≤ maximum", () => {
    const t = one(planItems([row("1")], []), "1");
    expect(withSeats(t, "seats", 8)).toMatchObject({ min: 2, seats: 8, max: 8 });
    expect(withSeats(t, "min", 5)).toMatchObject({ min: 5, seats: 5, max: 6 });
    expect(withSeats(t, "max", 1)).toMatchObject({ min: 1, seats: 1, max: 1 });
  });
  it("numbers a new table after the highest number", () => {
    expect(nextLabel(planItems([row("a", { label: "7" }), row("b", { label: "Balcão" })], []))).toBe("8");
  });
  it("writes only what changed", () => {
    const before = planItems([row("1"), row("2"), row("3")], [zone, { id: "z2", decor: [] }]);
    const after = [
      ...before.filter((i) => i.id !== "3").map((i) => (i.id === "2" ? { ...i, color: "#ff0000" } : i)),
      { ...one(before, "1"), id: "new-x", label: "9" },
      { ...one(before, "d1"), id: "d2", zoneId: "z2" },
    ];
    const w = planWrites(before, after);
    expect(w.insert.map((t) => t.id)).toEqual(["new-x"]);
    expect(w.update.map((t) => t.id)).toEqual(["2"]);
    expect(w.remove).toEqual(["3"]);
    expect(Object.keys(w.decor)).toEqual(["z2"]);
    expect(planWrites(before, before)).toEqual({ insert: [], update: [], remove: [], decor: {} });
  });
});
