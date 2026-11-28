import { describe, it, expect } from "vitest";
import {
  DOCK_ACTION_IDS,
  DOCK_ACTIONS,
  DEFAULT_DOCK_ACTIONS,
  normalizeDockActions,
  toggleDockAction,
} from "@/lib/dock-actions";
describe("operational Dock actions", () => {
  it("uses order creation, reservation creation and seating as defaults", () =>
    expect(DEFAULT_DOCK_ACTIONS).toEqual(["new-order", "new-reservation", "seat"]));
  it("rejects redundant navigation actions from the old Dock", () =>
    expect(
      normalizeDockActions(["orders", "room", "menus", "design", "analytics", "intelligence"]),
    ).toEqual(DEFAULT_DOCK_ACTIONS));
  it("keeps only unique operational actions", () =>
    expect(normalizeDockActions(["new-order", "new-order", "unknown", "release"])).toEqual([
      "new-order",
      "release",
    ]));
  it("can remove a quick action", () =>
    expect(toggleDockAction(["seat", "release"], "seat")).toEqual(["release"]));
  it("keeps at most six operational actions in the Dock", () =>
    expect(normalizeDockActions([...DOCK_ACTION_IDS])).toHaveLength(6));
  it("limits table and room booking pauses to the explicit room-edit permission", () => {
    expect(DOCK_ACTIONS.find((a) => a.id === "block-table")?.permission).toBe("room_edit");
    expect(DOCK_ACTIONS.find((a) => a.id === "pause-room")?.permission).toBe("room_edit");
  });
});
