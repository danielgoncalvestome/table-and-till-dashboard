import { describe, expect, it } from "vitest";
import { findConflicts, matchesSearch, moveProblem, occupancySlots, resKind, snapMinutes } from "@/lib/reservation-calendar";

const T = (h: number, m = 0) => new Date(2026, 0, 1, h, m).toISOString();
const r = (id: string, table: string | null, s: string, e: string, party = 2, status = "confirmed", source = "staff") => ({ id, table_id: table, status, source, starts_at: s, ends_at: e, party });
const tables = [{ id: "t1", max_seats: 4, seats: 4, active: true }, { id: "t2", max_seats: 2, seats: 2, active: true }];

describe("reservation calendar rules", () => {
  it("flags overlapping bookings on the same table", () => {
    const c = findConflicts([r("a", "t1", T(19), T(21)), r("b", "t1", T(20), T(22))], tables, 0);
    expect(c.get("a")?.overlap).toBe(true);
    expect(c.get("b")?.overlap).toBe(true);
  });
  it("counts the buffer between guests as a conflict", () => {
    expect(findConflicts([r("a", "t1", T(19), T(21)), r("b", "t1", T(21, 10), T(22))], tables, 15).size).toBe(2);
    expect(findConflicts([r("a", "t1", T(19), T(21)), r("b", "t1", T(21, 10), T(22))], tables, 0).size).toBe(0);
  });
  it("ignores cancelled bookings", () => {
    expect(findConflicts([r("a", "t1", T(19), T(21)), r("b", "t1", T(20), T(22), 2, "cancelled")], tables, 0).size).toBe(0);
  });
  it("flags a party larger than the table's max seats", () => {
    expect(findConflicts([r("a", "t2", T(19), T(21), 3)], tables, 0).get("a")?.capacity).toBe(true);
  });
  it("refuses a move onto a busy or too-small table", () => {
    const res = [r("a", "t1", T(19), T(21)), r("b", "t2", T(12), T(13), 3)];
    expect(moveProblem(res, tables, "b", "t1", Date.parse(T(20)), Date.parse(T(21)), 0)).toBe("table_busy");
    expect(moveProblem(res, tables, "a", "t2", Date.parse(T(14)), Date.parse(T(15)), 0)).toBe(null);
    expect(moveProblem([r("c", null, T(9), T(10), 3)], tables, "c", "t2", 0, 1, 0)).toBe("capacity");
  });
  it("snaps to 15 minutes", () => { expect(snapMinutes(22)).toBe(15); expect(snapMinutes(23)).toBe(30); });
  it("colours walk-ins, pending and confirmed", () => {
    expect(resKind({ status: "seated", source: "walk_in" })).toBe("walkin");
    expect(resKind({ status: "pending", source: "online" })).toBe("pending");
    expect(resKind({ status: "confirmed", source: "staff" })).toBe("confirmed");
  });
  it("finds the occupancy peak", () => {
    const day = new Date(2026, 0, 1).getTime();
    const { peak } = occupancySlots([r("a", "t1", T(20), T(22), 4), r("b", "t2", T(20, 30), T(21), 2)], 6, day, 19, 23);
    expect(peak.pct).toBe(100);
    expect(new Date(peak.t).getHours()).toBe(20);
  });
  it("searches by name, phone and reservation code", () => {
    const x = { id: "ab12cd", name: "Tiago Rocha", phone: "+351 912 345 678", email: null };
    expect(matchesSearch(x, "tiago")).toBe(true);
    expect(matchesSearch(x, "912345")).toBe(true);
    expect(matchesSearch(x, "#ab12")).toBe(true);
    expect(matchesSearch(x, "maria")).toBe(false);
  });
});
