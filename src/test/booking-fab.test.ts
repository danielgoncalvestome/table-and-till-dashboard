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

describe("floating buttons placement", () => {
  it("keeps the booking button centred and the cart on the right by default", async () => {
    const { fabSlots } = await import("@/lib/menu-design");
    expect(fabSlots({}, ["booking_fab", "cart_fab"])).toEqual({ "bottom-center": ["booking_fab"], "bottom-right": ["cart_fab"] });
  });
  it("puts two buttons with the same position side by side in one place", async () => {
    const { fabSlots } = await import("@/lib/menu-design");
    const styles = { booking_fab: { element: "booking", fabPosition: "top-left" }, cart_fab: { fabPosition: "top-left" } };
    expect(fabSlots(styles, ["booking_fab", "cart_fab"])).toEqual({ "top-left": ["booking_fab", "cart_fab"] });
  });
  it("edits each button on its own: icon, text and what it shows", async () => {
    const { fabSettings } = await import("@/lib/menu-design");
    const styles = { booking_fab: { element: "booking", fabIcon: "bell", text: "Marcar", fabContent: "text" }, cart_fab: { fabIcon: "nope" } };
    expect(fabSettings(styles, "booking_fab")).toEqual({ position: "bottom-center", icon: "bell", content: "text", text: "Marcar" });
    expect(fabSettings(styles, "cart_fab")).toEqual({ position: "bottom-right", icon: "bag", content: "icon", text: "" });
  });
  it("starts every menu with a text-only booking button and an icon-only cart, until the venue chooses otherwise", async () => {
    const { fabSettings } = await import("@/lib/menu-design");
    expect(fabSettings({}, "booking_fab")).toEqual({ position: "bottom-center", icon: "calendar", content: "text", text: "" });
    expect(fabSettings({}, "cart_fab")).toEqual({ position: "bottom-right", icon: "bag", content: "icon", text: "" });
    expect(fabSettings({ cart_fab: { fabContent: "both" } }, "cart_fab").content).toBe("both");
  });
});

describe("floating add button on the product page", () => {
  it("shows with the price until the venue turns either off", async () => {
    const { addFab } = await import("@/lib/menu-design");
    expect(addFab({})).toEqual({ on: true, price: true });
    expect(addFab({ add_fab: { hidden: true, fabPrice: false } })).toEqual({ on: false, price: false });
  });
  it("starts centred at the bottom with a plus icon and text, and takes any fixed position", async () => {
    const { fabSettings, fabSlots } = await import("@/lib/menu-design");
    expect(fabSettings({}, "add_fab")).toEqual({ position: "bottom-center", icon: "plus", content: "both", text: "" });
    expect(fabSlots({ add_fab: { fabPosition: "top-right" } }, ["add_fab"])).toEqual({ "top-right": ["add_fab"] });
  });
});

describe("starting look of the product page", () => {
  it("gives every venue the same initial setup", async () => {
    const { withDetailDefaults, detailHeader, detailGallery, detailRating } = await import("@/lib/menu-sections");
    const { fabSettings, addFab } = await import("@/lib/menu-design");
    const s = withDetailDefaults({});
    expect(detailHeader(s)).toMatchObject({ hidden: false, usePhoto: true, height: 355 });
    expect(s["detail_header"]?.background).toBe("#4e4646");
    expect(s["detail_description"]?.color).toBe("#f5f4f4");
    expect(s["detail_price"]?.hidden).toBe(true);
    expect(detailGallery(s).layout).toBe("stack");
    expect(detailRating(s).model).toBe("badge");
    expect(fabSettings(s, "add_fab")).toMatchObject({ position: "bottom-right", content: "icon" });
    expect(addFab(s)).toEqual({ on: true, price: true });
  });
  it("keeps what a venue chose for itself", async () => {
    const { withDetailDefaults, detailGallery } = await import("@/lib/menu-sections");
    const s = withDetailDefaults({ detail_price: { hidden: false }, detail_gallery: { gallery: "grid" }, name: { size: 20 } });
    expect(s["detail_price"]?.hidden).toBe(false);
    expect(detailGallery(s).layout).toBe("grid");
    expect(s["detail_header"]?.photoBg).toBe(true);
    expect(s["name"]).toEqual({ size: 20 });
  });
});
