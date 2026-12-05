import { describe, expect, it } from "vitest";
import { bookingFabOn, bookingFabStyle, revealMenuItems, withBookingFab } from "@/lib/menu-design";

describe("floating booking button on the digital menu", () => {
  it("is off until the venue turns it on", () => {
    expect(bookingFabOn({})).toBe(false);
    expect(bookingFabOn(null)).toBe(false);
    expect(bookingFabOn({ name: { size: 20 } })).toBe(false);
  });
  it("turns on and off without touching the other styles", () => {
    const on = withBookingFab({ name: { size: 20 } }, true);
    expect(bookingFabOn(on)).toBe(true);
    const off = withBookingFab(on, false);
    expect(bookingFabOn(off)).toBe(false);
    expect(off).toEqual({ name: { size: 20 } });
  });
  it("uses the colours and font the venue chose, and the menu palette otherwise", () => {
    expect(bookingFabStyle(withBookingFab({}, true))).toEqual({});
    expect(bookingFabStyle({ booking_fab: { element: "booking", background: "#112233", color: "#ffffff", font: "bebas" } })).toEqual({ "--fab-bg": "#112233", "--fab-ink": "#ffffff", fontFamily: "'Bebas Neue', sans-serif" });
  });
  it("stays off when hidden items are revealed", () => {
    expect(bookingFabOn(revealMenuItems({ name: { hidden: true } }))).toBe(false);
  });
});
