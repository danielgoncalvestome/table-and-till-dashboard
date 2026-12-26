import { describe, expect, it } from "vitest";
import { buildMenuIntelligence, intelligenceTipCopy, type IntelligenceItem } from "@/lib/menu-intelligence";
import type { Event } from "@/lib/analytics";
const item = (id: string, patch: Partial<IntelligenceItem> = {}): IntelligenceItem => ({ id, name: "Produto", price: 10, description: "Descrição", image_url: "photo", available: true, category_id: "c", ...patch });
const view = (id: string): Event => ({ event_type: "dish_view", dish_id: id, category_id: "c", lang: "pt", source: "direct", query: null, session_id: "s", created_at: "2026-12-01T12:00:00Z" });
const order = (items: unknown, status = "completed") => ({ items, status, total: 10, created_at: "2026-12-01T12:00:00Z" });

describe("Data-led Menu Intelligence", () => {
  it("keeps identically named items separate and excludes cancelled orders", () => {
    const m = buildMenuIntelligence([item("a"), item("b")], [], [], [order([{ dish_id: "a", name: "Produto", qty: 3 }]), order([{ dish_id: "b", name: "Produto", qty: 7 }], "cancelled")], []);
    expect(m.rows.map(i => i.orders)).toEqual([3, 0]);
    expect(m.totalUnits).toBe(3);
  });
  it("uses real images and signals for actionable presentation tips", () => {
    const m = buildMenuIntelligence([item("a", { image_url: null, description: "" })], [], [view("a")], [], []);
    expect(m.tips.map(t => t.kind)).toEqual(["photo", "description"]);
    expect(m.tips[0]?.item.views).toBe(1);
    expect(intelligenceTipCopy(m.tips[0]!, true).steps).toHaveLength(3);
  });
  it("does not invent health scores, ratings or popular items with no data", () => {
    const m = buildMenuIntelligence([item("a")], [], [], [], []);
    expect(m.rows[0]?.group).toBe("waiting");
    expect(m.averageRating).toBeNull();
    expect(m.tips).toHaveLength(0);
  });
  it("weights ratings and labels a small negative sample as an early clue", () => {
    const m = buildMenuIntelligence([item("a"), item("b")], [], [], [], [{ dish_id: "a", avg_stars: 2, total: 1 }, { dish_id: "b", avg_stars: 5, total: 9 }]);
    expect(m.averageRating).toBe(4.7);
    expect(m.tips[0]?.strength).toBe("explore");
    expect(intelligenceTipCopy(m.tips[0]!, true).why).toContain("A amostra é pequena");
  });
  it("does not confuse an interest signal with measured conversion", () => {
    const m = buildMenuIntelligence([item("a")], [], Array.from({ length: 5 }, () => view("a")), [], []);
    expect(m.tips[0]?.kind).toBe("interest");
    expect(intelligenceTipCopy(m.tips[0]!, true).why).toContain("não uma taxa de conversão");
  });
  it("describes price positioning without claiming profitability", () => {
    const m = buildMenuIntelligence([item("a", { price: 4 }), item("b", { price: 20 })], [], [], [order([{ dish_id: "a", qty: 4 }])], []);
    expect(m.median).toBe(12);
    const tip = m.tips.find(t => t.kind === "price");
    expect(tip).toBeDefined();
    expect(intelligenceTipCopy(tip!, true).why).toContain("os custos não estão disponíveis");
  });
  it("does not attribute historical lines with no ID by name", () => {
    const m = buildMenuIntelligence([item("a")], [], [], [order([{ name: "Produto", qty: 2 }])], []);
    expect(m.totalUnits).toBe(0);
    expect(m.unmatched).toBe(2);
  });
});
