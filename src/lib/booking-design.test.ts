import { describe, expect, it } from "vitest";
import { bookingAppearance, bookingAppearancePatch, BOOKING_CARD_STYLES } from "./booking-design";
describe("single booking appearance", () => {
  it("never renders the venue logo or old editable content", () => {
    const d = bookingAppearance({ logo_url: "logo", cover_url: "cover", text_styles: { name: { hidden: true } }, template: "cartaz" });
    expect(d.logo_url).toBe(""); expect(d.cover_url).toBe(""); expect(d.text_styles).toEqual({}); expect(d.template).toBe("booking");
  });
  it("allows exactly font, text colour, background colour/image and card style", () => {
    expect(Object.keys(bookingAppearancePatch(bookingAppearance({})))).toEqual(["font", "primary_color", "background_color", "booking_background_url", "booking_card_style", "booking_time_style"]);
  });
  it("retains the chosen text colour when saving and reopening", () => {
    expect(bookingAppearance(bookingAppearancePatch(bookingAppearance({ primary_color: "#202622" }))).primary_color).toBe("#202622");
    expect(bookingAppearance({ primary_color: "invalid" }).primary_color).toBe("#FFFFFF");
  });
  it("provides four Apple card variants including square and rejects unknown variants", () => {
    expect(BOOKING_CARD_STYLES).toEqual(["glass", "soft", "square", "outline"]);
    expect(bookingAppearance({ booking_card_style: "unknown" }).booking_card_style).toBe("glass");
  });
  it("defaults to a time picker and preserves the venue's available-slots option", () => {
    expect(bookingAppearance({}).booking_time_style).toBe("picker");
    expect(bookingAppearance(bookingAppearancePatch(bookingAppearance({ booking_time_style: "slots" }))).booking_time_style).toBe("slots");
  });
});