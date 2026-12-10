import { describe, it, expect } from "vitest";
import { cartTotal, deviceWarnings, orderOptions, canUseTakeaway, showsOrdering, matchesOrderSource, orderGroupKey, tablesWithUndeliveredOrders, dishOrderCounts } from "@/lib/orders";
describe("orders rules", () => {
  it("flags tables with new, preparing or ready orders until delivered", () => {
    const orders = ["new", "preparing", "ready", "delivered", "cancelled"].map((status) => ({ table_id: status, status, cleared: false }));
    expect([...tablesWithUndeliveredOrders(orders)]).toEqual(["new", "preparing", "ready"]);
  });
  it("does not flag cleared orders or take-away without a table", () => {
    expect(tablesWithUndeliveredOrders([{ table_id: "table-1", status: "new", cleared: true }, { table_id: null, status: "new", cleared: false }]).size).toBe(0);
  });
  it("counts how many of each dish were ordered, ignoring cancelled orders", () => {
    const counts = dishOrderCounts([
      { status: "delivered", items: [{ dish_id: "a", qty: 2 }, { dish_id: "b", qty: 1 }] },
      { status: "new", items: [{ dish_id: "a", qty: 3 }] },
      { status: "cancelled", items: [{ dish_id: "a", qty: 9 }] },
      { status: "new", items: null },
    ]);
    expect([...counts]).toEqual([["a", 5], ["b", 1]]);
  });
  it("options default on and can be disabled", () => { expect(orderOptions({ sound: false })).toEqual({ statuses: true, sound: false, notes: true, bill: true }); });
  it("cart total", () => { expect(cartTotal([{ price: 9.9, qty: 2 }, { price: 1.5, qty: 1 }])).toBe(21.3); });
  it("warns when tables changed since submission", () => { expect(deviceWarnings(10, 8, 10)).toHaveLength(1); expect(deviceWarnings(10, 10, 10)).toHaveLength(0); });
  it("take-away is available on the general menu only when enabled", () => {
    expect(canUseTakeaway("", true)).toBe(true);
    expect(canUseTakeaway("?src=qr", true)).toBe(true);
    expect(canUseTakeaway("", false)).toBe(false);
  });
  it("take-away never appears on table links, including invalid table tokens", () => {
    expect(canUseTakeaway("?t=table-token", true)).toBe(false);
    expect(canUseTakeaway("?t=", true)).toBe(false);
    expect(canUseTakeaway("?t=invalid&src=nfc", true)).toBe(false);
  });
  it("Take-away filter excludes table orders", () => {
    expect(matchesOrderSource({ order_type: "takeaway" }, "takeaway")).toBe(true);
    expect(matchesOrderSource({ order_type: "table" }, "takeaway")).toBe(false);
    expect(matchesOrderSource({ order_type: "takeaway" }, "table")).toBe(false);
  });
  it("each take-away stays separate from other customers and table orders", () => {
    expect(orderGroupKey({ id: "first", table_id: null, order_type: "takeaway" })).toBe("takeaway:first");
    expect(orderGroupKey({ id: "second", table_id: null, order_type: "takeaway" })).toBe("takeaway:second");
    expect(orderGroupKey({ id: "third", table_id: "table-1", order_type: "table" })).toBe("table-1");
  });
});

describe("add and cart buttons on the public menu", () => {
  it("always show on a table link", () => {
    expect(showsOrdering("?t=abc", false)).toBe(true);
    expect(showsOrdering("?t=abc", true)).toBe(true);
  });
  it("show on the general menu link only while take-away is on", () => {
    expect(showsOrdering("", false)).toBe(false);
    expect(showsOrdering("?src=qr", false)).toBe(false);
    expect(showsOrdering("", true)).toBe(true);
  });
});
