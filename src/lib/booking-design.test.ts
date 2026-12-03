import { describe, expect, it } from "vitest";
import { bookingAppearance, bookingAppearancePatch } from "./booking-design";
describe("single booking appearance", () => {
  it("never renders the venue logo or old editable content", () => {
    const d = bookingAppearance({ logo_url: "logo", cover_url: "cover", text_styles: { name: { hidden: true } }, template: "cartaz" });
    expect(d.logo_url).toBe(""); expect(d.cover_url).toBe(""); expect(d.text_styles).toEqual({}); expect(d.template).toBe("booking");
  });
  it("allows font, text colour and background colour/image alongside operational time preferences", () => {
    expect(Object.keys(bookingAppearancePatch(bookingAppearance({})))).toEqual(["font", "primary_color", "background_color", "booking_background_url", "booking_time_style"]);
  });
  it("retains the chosen text colour when saving and reopening", () => {
    expect(bookingAppearance(bookingAppearancePatch(bookingAppearance({ primary_color: "#202622" }))).primary_color).toBe("#202622");
    expect(bookingAppearance({ primary_color: "invalid" }).primary_color).toBe("#000000");
  });
  it("defaults to light grey background and black text", () => {
    expect(bookingAppearance({}).background_color).toBe("#F2F2F2");
    expect(bookingAppearance({}).primary_color).toBe("#000000");
  });
  it("keeps font and image but ignores legacy card customisation", () => {
    const d = bookingAppearance({ font: "serif", booking_background_url: "https://example.org/background.jpg", booking_card_style: "square" });
    expect(d.font).toBe("serif");
    expect(d.booking_background_url).toBe("https://example.org/background.jpg");
    expect(d.booking_card_style).toBe("glass");
  });
  it("defaults to a time picker and preserves the venue's available-slots option", () => {
    expect(bookingAppearance({}).booking_time_style).toBe("picker");
    expect(bookingAppearance(bookingAppearancePatch(bookingAppearance({ booking_time_style: "slots" }))).booking_time_style).toBe("slots");
  });
});