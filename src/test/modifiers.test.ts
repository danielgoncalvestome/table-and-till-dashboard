import { describe, expect, it } from "vitest";
import { priceWith, sanitizeGroups, toggleSelection, sanitizeCombo } from "@/lib/modifiers";

const g = { id: "g", name: "Extras", required: false, multi: true, min: 0, max: 2, defaults: [], options: [{ id: "a", name: "A", price: 2 }, { id: "b", name: "B", price: 1.5 }, { id: "c", name: "C", price: 0.5 }] };

describe("modifiers", () => {
  it("adds selected option prices to the base price", () => {
    expect(priceWith(8.9, [g], { g: ["a", "c"] })).toBe(11.4);
  });
  it("never lets a multiple group exceed its maximum", () => {
    expect(toggleSelection(g, ["a", "b"], "c")).toEqual(["a", "b"]);
  });
  it("required groups need at least one choice and drop empty groups", () => {
    const [s] = sanitizeGroups([{ ...g, required: true, min: 0 }, { name: "Vazio", options: [] }]);
    expect(s?.min).toBe(1);
    expect(sanitizeGroups([{ name: "Vazio", options: [] }])).toEqual([]);
  });
  it("combo without steps is not saved", () => {
    expect(sanitizeCombo({ enabled: true, basePrice: 9, steps: [] })).toBeNull();
  });
});
