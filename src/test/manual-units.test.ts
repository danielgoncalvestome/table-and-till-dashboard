import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { manualOrderRows, manualSoldAt } from "@/lib/manual-units";
import { summarizeOrders } from "@/lib/insights";
import { buildMenuIntelligence } from "@/lib/menu-intelligence";

const entry = (dish_id: string, qty: number) => ({ id: `${dish_id}-${qty}`, dish_id, qty, sold_at: "2026-12-01T12:00:00Z", dish: { name: "Sopa" } });
const item = { id: "a", name: "Sopa", price: 4, description: "d", image_url: "p", available: true, category_id: "c" };

describe("units recorded by hand", () => {
  it("count as units ordered in Menu Intelligence", () => {
    const m = buildMenuIntelligence([item], [], [], [{ created_at: "2026-12-01T12:00:00Z", status: "delivered", total: 8, items: [{ dish_id: "a", name: "Sopa", qty: 2 }] }, ...manualOrderRows([entry("a", 5)])], []);
    expect(m.totalUnits).toBe(7);
    expect(m.rows[0]?.orders).toBe(7);
  });
  it("add to the most ordered items in analytics without creating orders or value", () => {
    const s = summarizeOrders([{ created_at: "2026-12-01T12:00:00Z", status: "delivered", total: 8, items: [{ dish_id: "a", name: "Sopa", qty: 2 }] }, ...manualOrderRows([entry("a", 5)])]);
    expect(s.topItems).toEqual([["Sopa", 7]]);
    expect(s.count).toBe(1);
    expect(s.revenue).toBe(8);
    expect(s.cancelled).toBe(0);
    expect(s.hours.reduce((a, b) => a + b, 0)).toBe(1);
  });
  it("ignores empty or invalid quantities", () => {
    expect(manualOrderRows([entry("a", 0), entry("a", -2), entry("a", 1.5)])).toEqual([]);
  });
  it("resolves earlier days in the venue timezone, not the device timezone", () => {
    expect(manualSoldAt("2026-07-01", new Date("2026-07-02T12:00:00Z"), "Europe/Lisbon")).toBe("2026-07-01T11:00:00.000Z");
    expect(manualSoldAt("2026-07-01", new Date("2026-07-02T12:00:00Z"), "America/New_York")).toBe("2026-07-01T16:00:00.000Z");
  });
  it("records today at the current instant and an earlier day on that day", () => {
    const now = new Date(2026, 11, 27, 18, 57);
    expect(manualSoldAt("2026-12-27", now)).toBe(now.toISOString());
    expect(new Date(manualSoldAt("2026-12-20", now)).getDate()).toBe(20);
    expect(manualSoldAt("2027-01-05", now)).toBe(now.toISOString());
  });
});
