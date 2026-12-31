import { describe, expect, it } from "vitest";
import { groupNotifications, HISTORY_RETENTION, notificationGroup, persistentNotification, retainedHistory, retiredNotification, sortPinned } from "@/lib/notification-rules";

describe("notification screen grouping", () => {
  it("keeps system action feedback out of history regardless of its message or type", () => {
    const notices = [{ id: 1, title: "Publicado", type: "success" }, { id: 2, title: "Link copiado", type: "success" }, { id: 3, title: "Sem espaço na grelha", type: "error" }, { id: "action:publish", title: "Publicado", type: "normal" }];
    expect(notices.filter((item) => persistentNotification(item.id))).toEqual([]);
  });
  it("retains identified venue events, including announcements without a destination", () => {
    for (const id of ["venue:reservation:1:pending", "venue:order:1:ready", "venue:scheduled:1", "venue:contacts:1", "venue:unavailable:1", "venue:intelligence:1", "announcement:1"]) {
      expect(persistentNotification(id)).toBe(true);
    }
    expect(persistentNotification("venue:allergens:1")).toBe(false);
  });
  it("expires unpinned history at one week but keeps pinned entries indefinitely", () => {
    const now = 10 * HISTORY_RETENTION;
    const items = [{ id: "old-pin", at: 0 }, { id: "old", at: now - HISTORY_RETENTION }, { id: "recent", at: now - HISTORY_RETENTION + 1 }];
    expect(retainedHistory(items, ["old-pin"], now).map((item) => item.id)).toEqual(["old-pin", "recent"]);
    expect(retainedHistory(items, [], now).map((item) => item.id)).toEqual(["recent"]);
  });
  it("manual clearing keeps only pinned entries", () => {
    expect(retainedHistory([{ id: "pin", at: 0 }, { id: "recent", at: 1 }], ["pin"], 2, true)).toEqual([{ id: "pin", at: 0 }]);
  });
  it("retires save receipts but preserves errors and operational notifications", () => {
    expect(retiredNotification(1, "Guardado", "success")).toBe(true);
    expect(retiredNotification(2, "Saved", "success")).toBe(true);
    expect(retiredNotification(3, "Planta guardada", "success")).toBe(true);
    expect(retiredNotification(4, "Guardado", "error")).toBe(false);
    expect(retiredNotification(5, "Não foi possível guardar", "error")).toBe(false);
    expect(retiredNotification(6, "Pedido enviado", "success")).toBe(false);
  });
  it("retires allergen confirmation reminders from current and restored history", () => {
    expect(retiredNotification("allergens:dish", "Alergénios")).toBe(true);
    expect(retiredNotification("venue:allergens:dish", "Alergénios")).toBe(true);
    expect(retiredNotification("venue:reservation:dish:pending", "Por confirmar")).toBe(false);
  });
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

import { notificationSwipe, removeNotification } from "@/lib/notification-rules";
describe("mobile clearing", () => {
  it("clears on either horizontal direction but not vertical scroll or a short gesture", () => {
    expect(notificationSwipe(120, 15, 356)).toBe(true);
    expect(notificationSwipe(-120, 15, 356)).toBe(true);
    expect(notificationSwipe(120, 150, 356)).toBe(false);
    expect(notificationSwipe(30, 0, 356)).toBe(false);
  });
  it("removes an individual notification but preserves pins", () => {
    const items = [{ id: "a" }, { id: "b" }];
    expect(removeNotification(items, "a", ["b"])).toEqual([{ id: "b" }]);
    expect(removeNotification(items, "b", ["b"])).toEqual(items);
  });
});
