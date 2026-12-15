import { describe, expect, it } from "vitest";
import { BOOKING_CARD_STYLES, BOOKING_PALETTES, applyBookingPalette, bookingAppearance, bookingText, bookingTextStyle, bookingAppearancePatch, usesBookingPalette } from "./booking-design";
describe("single booking appearance", () => {
  it("never renders the venue logo or old editable content", () => {
    const d = bookingAppearance({ logo_url: "logo", cover_url: "cover", text_styles: { name: { hidden: true } }, template: "cartaz" });
    expect(d.logo_url).toBe(""); expect(d.cover_url).toBe(""); expect(d.text_styles).toEqual({}); expect(d.template).toBe("booking");
  });
  it("allows font, text colour and background colour/image alongside operational time preferences", () => {
    expect(Object.keys(bookingAppearancePatch(bookingAppearance({})))).toEqual(["font", "primary_color", "background_color", "booking_background_url", "booking_card_style", "booking_time_style", "booking_texts"]);
  });
  it("retains the chosen text colour when saving and reopening", () => {
    expect(bookingAppearance(bookingAppearancePatch(bookingAppearance({ primary_color: "#202622" }))).primary_color).toBe("#202622");
    expect(bookingAppearance({ primary_color: "invalid" }).primary_color).toBe("#000000");
  });
  it("defaults to light grey background and black text", () => {
    expect(bookingAppearance({}).background_color).toBe("#F2F2F2");
    expect(bookingAppearance({}).primary_color).toBe("#000000");
  });
  it("keeps font, image and the chosen model", () => {
    const d = bookingAppearance({ font: "serif", booking_background_url: "https://example.org/background.jpg", booking_card_style: "square" });
    expect(d.font).toBe("serif");
    expect(d.booking_background_url).toBe("https://example.org/background.jpg");
    expect(d.booking_card_style).toBe("square");
    for (const style of BOOKING_CARD_STYLES) expect(bookingAppearance(bookingAppearancePatch(bookingAppearance({ booking_card_style: style }))).booking_card_style).toBe(style);
    expect(bookingAppearance({}).booking_card_style).toBe("glass");
    expect(bookingAppearance({ booking_card_style: "neon" }).booking_card_style).toBe("glass");
  });
  it("applies a palette to colours and font only", () => {
    const before = bookingAppearance({ booking_card_style: "outline", booking_background_url: "https://example.org/b.jpg", booking_time_style: "slots" });
    const palette = BOOKING_PALETTES.find((p) => p.id === "premium");
    if (!palette) throw new Error("missing palette");
    const after = applyBookingPalette(before, palette);
    expect([after.primary_color, after.background_color, after.font]).toEqual(["#E9E2D3", "#151A17", "classic"]);
    expect([after.booking_card_style, after.booking_background_url, after.booking_time_style]).toEqual(["outline", "https://example.org/b.jpg", "slots"]);
    expect(usesBookingPalette(after, palette)).toBe(true);
    expect(usesBookingPalette(before, palette)).toBe(false);
    expect(bookingAppearance(bookingAppearancePatch(after)).background_color).toBe("#151A17");
    expect(BOOKING_PALETTES.length).toBeGreaterThan(10);
  });
  it("offers the default look as the first palette", () => {
    const first = BOOKING_PALETTES[0];
    if (!first) throw new Error("missing palette");
    expect(first.pt).toBe("Predefinição");
    expect(usesBookingPalette(bookingAppearance({}), first)).toBe(true);
    const back = applyBookingPalette(bookingAppearance({ primary_color: "#E9E2D3", background_color: "#151A17", font: "classic" }), first);
    expect([back.primary_color, back.background_color, back.font]).toEqual(["#000000", "#F2F2F2", "sans"]);
  });
  it("defaults to a time picker and preserves the venue's available-slots option", () => {
    expect(bookingAppearance({}).booking_time_style).toBe("picker");
    expect(bookingAppearance(bookingAppearancePatch(bookingAppearance({ booking_time_style: "slots" }))).booking_time_style).toBe("slots");
  });
  it("keeps the venue's own title, message and card titles with their typography", () => {
    const stored = bookingAppearancePatch({ ...bookingAppearance({}), text_styles: { bk_title: { text: "Reserve a sua mesa", color: "#AA0000", size: 20, weight: 700, align: "center", x: 40 }, bk_message: { text: " Grupos com mais de 8 pessoas: ligue-nos. " }, bk_date: { text: "Dia", upper: true }, name: { text: "x" } } });
    const d = bookingAppearance(stored);
    expect(Object.keys(d.text_styles)).toEqual(["bk_title", "bk_message", "bk_date"]);
    expect(d.text_styles["bk_title"]).toEqual({ text: "Reserve a sua mesa", color: "#AA0000", size: 20, weight: 700, align: "center" });
    expect(bookingText(d.text_styles, "bk_title", "Reservar mesa")).toBe("Reserve a sua mesa");
    expect(bookingText(d.text_styles, "bk_message")).toBe("Grupos com mais de 8 pessoas: ligue-nos.");
    expect(bookingText(d.text_styles, "bk_date", "\n")).toBe("Dia");
    expect(bookingTextStyle(d.text_styles, "bk_title")).toEqual({ color: "#AA0000", "--bk-color": "#AA0000", fontSize: "20px", fontWeight: 700, textAlign: "center" });
    expect(bookingTextStyle(d.text_styles, "bk_date")).toEqual({ textTransform: "uppercase" });
  });
  it("falls back to the page's wording and shows no message until one is written", () => {
    expect(bookingText({}, "bk_title", "Reservar mesa")).toBe("Reservar mesa");
    expect(bookingText({ bk_title: { text: "   " } }, "bk_title", "Reservar mesa")).toBe("Reservar mesa");
    expect(bookingText({}, "bk_message")).toBe("");
    expect(bookingText({ bk_message: { text: "a".repeat(400) } }, "bk_message")).toHaveLength(240);
    expect(bookingText({ bk_time: { text: "b".repeat(90) } }, "bk_time")).toHaveLength(40);
  });
});