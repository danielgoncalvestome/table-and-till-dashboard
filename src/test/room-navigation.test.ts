import { describe, expect, it } from "vitest";
import { createRoomNavigation } from "@/lib/room-navigation";

describe("Room Mode return navigation", () => {
  it("returns to the previous page with its selected section and hash", () => {
    const nav = createRoomNavigation();
    nav.remember("/dashboard/manage?s=orders#settings", "/dashboard/room");
    expect(nav.returnTo).toBe("/dashboard/manage?s=orders#settings");
  });
  it("keeps the origin while room search parameters change", () => {
    const nav = createRoomNavigation();
    nav.remember("/dashboard/menus", "/dashboard/room?full=1");
    nav.remember("/dashboard/room?full=1", "/dashboard/room?manage=1");
    expect(nav.returnTo).toBe("/dashboard/menus");
  });
  it("uses the dashboard for a direct visit or an origin outside the panel", () => {
    const nav = createRoomNavigation();
    nav.remember(undefined, "/dashboard/room");
    expect(nav.returnTo).toBe("/dashboard");
    nav.remember("https://example.invalid", "/dashboard/room");
    expect(nav.returnTo).toBe("/dashboard");
  });
  it("updates the origin on the next visit and isolates router instances", () => {
    const nav = createRoomNavigation();
    nav.remember("/dashboard/menus", "/dashboard/room");
    nav.remember("/dashboard/manage", "/dashboard/room");
    expect(nav.returnTo).toBe("/dashboard/manage");
    expect(createRoomNavigation().returnTo).toBe("/dashboard");
  });
});