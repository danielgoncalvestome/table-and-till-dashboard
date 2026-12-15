import { describe, expect, it } from "vitest";
import { blankEvent, eventRow, eventsOn, eventTime, formOf, type CalendarEvent } from "@/lib/calendar-events";

const form = { ...blankEvent("2026-12-24"), title: " Jantar de Natal " };
describe("calendar events", () => {
  it("needs a name", () => expect(eventRow({ ...form, title: "  " })).toEqual({ problem: "title" }));
  it("saves a whole-day event on its day", () => {
    const r = eventRow(form);
    if (!("row" in r)) throw new Error("expected a row");
    expect(r.row.title).toBe("Jantar de Natal"); expect(r.row.all_day).toBe(true); expect(r.row.note).toBeNull();
    expect(formOf({ id: "1", ...r.row }).date).toBe("2026-12-24");
  });
  it("refuses a timed event that ends before it starts", () => {
    expect(eventRow({ ...form, allDay: false, start: "20:00", end: "19:00" })).toEqual({ problem: "time" });
    expect(eventRow({ ...form, allDay: false, start: "20:00", end: "20:00" })).toEqual({ problem: "time" });
  });
  it("keeps the times of a timed event", () => {
    const r = eventRow({ ...form, allDay: false, start: "19:30", end: "23:00" });
    if (!("row" in r)) throw new Error("expected a row");
    expect(eventTime({ id: "1", ...r.row })).toBe("19:30–23:00");
  });
  it("lists a day's events with whole-day ones first", () => {
    const mk = (id: string, f: Parameters<typeof eventRow>[0]) => { const r = eventRow(f); if (!("row" in r)) throw new Error("row"); return { id, ...r.row } as CalendarEvent; };
    const all = [mk("a", { ...form, allDay: false, start: "20:00", end: "22:00" }), mk("b", form), mk("c", { ...form, date: "2026-12-25" }), mk("d", { ...form, allDay: false, start: "09:00", end: "10:00" })];
    expect(eventsOn(all, "2026-12-24").map((e) => e.id)).toEqual(["b", "d", "a"]);
  });
});
