import { describe, expect, it } from "vitest";
import { groupNotifications, notificationGroup, sortPinned } from "@/lib/notification-rules";

describe("notification screen grouping", () => {
  it("groups a notification by the page it leads to", () => {
    expect(notificationGroup("order:1:pending", "/dashboard/orders")).toBe("/dashboard/orders");
    expect(notificationGroup("scheduled:9")).toBe("team");
    expect(notificationGroup("contacts:3")).toBe("contacts");
    expect(notificationGroup("anything")).toBe("system");
  });

  it("stacks notifications of the same type together, newest first", () => {
    const items = [
      { id: 1, group: "/dashboard/orders" },
      { id: 2, group: "/dashboard/reservations" },
      { id: 3, group: "/dashboard/orders" },
    ];
    expect(groupNotifications(items)).toEqual([
      { group: "/dashboard/orders", items: [items[0], items[2]] },
      { group: "/dashboard/reservations", items: [items[1]] },
    ]);
  });

  it("puts pinned notifications at the top of the history, keeping the rest in order", () => {
    const items = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];
    expect(sortPinned(items, []).map((x) => x.id)).toEqual(["a", "b", "c", "d"]);
    expect(sortPinned(items, ["c"]).map((x) => x.id)).toEqual(["c", "a", "b", "d"]);
    expect(sortPinned(items, ["d", "b"]).map((x) => x.id)).toEqual(["d", "b", "a", "c"]);
  });
});
