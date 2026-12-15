import type { CSSProperties } from "react";
import type { MenuDesign } from "./menu-design";
import type { TextStyle, TextStyles } from "./text-styles";
import { configuredSuggestedTimes } from "./booking-picker";

import { FONTS, TEMPLATES, layoutOf } from "./menu";

export const BOOKING_CARD_STYLES = ["glass", "soft", "square", "outline"] as const;
export type BookingCardStyle = typeof BOOKING_CARD_STYLES[number];
/** Ready-made colour and font sets for the booking page: the menu's own palettes, so both pages can match. */
/** The first one, «Predefinição», is the look a booking page has before any choice. */
export const BOOKING_DEFAULT_PALETTE = { id: "default", pt: "Predefinição", en: "Default", primary: "#000000", bg: "#F2F2F2", accent: "#000000", font: "sans" } as const;
export const BOOKING_PALETTES = [BOOKING_DEFAULT_PALETTE, ...TEMPLATES.filter((tp) => layoutOf(tp.id) === "classic")];
export type BookingPalette = typeof BOOKING_PALETTES[number];
const cardStyle = (value: unknown): BookingCardStyle => BOOKING_CARD_STYLES.find((style) => style === value) ?? "glass";
/** A palette sets text colour, background and font, and leaves the model, image and time settings alone. */
export const applyBookingPalette = (d: MenuDesign, p: Pick<BookingPalette, "primary" | "bg" | "font">): MenuDesign => ({ ...d, primary_color: p.primary, background_color: p.bg, font: p.font });
export const usesBookingPalette = (d: MenuDesign, p: Pick<BookingPalette, "primary" | "bg" | "font">) => d.primary_color.toLowerCase() === p.primary.toLowerCase() && d.background_color.toLowerCase() === p.bg.toLowerCase() && d.font === p.font;
/** The booking page's own wordings: its title, an optional message under it and the title of each card. */
export const BOOKING_TEXTS = ["bk_title", "bk_message", "bk_date", "bk_party", "bk_time", "bk_contact"] as const;
export type BookingTextId = typeof BOOKING_TEXTS[number];
export const bookingTextLimit = (id: BookingTextId) => id === "bk_message" ? 240 : 40;
const HEX = /^#[\da-f]{6}$/i;
/** Only the known texts and their typography survive; anything else stored there is dropped. */
export function bookingTexts(source: unknown): TextStyles {
  const all = (source && typeof source === "object" ? source : {}) as Record<string, TextStyle | undefined>;
  const out: TextStyles = {};
  for (const id of BOOKING_TEXTS) {
    const s = all[id]; if (!s || typeof s !== "object") continue;
    const clean: TextStyle = {};
    if (typeof s.text === "string") clean.text = s.text.slice(0, bookingTextLimit(id));
    if (FONTS.some((font) => font.id === s.font)) clean.font = s.font as string;
    if (typeof s.color === "string" && HEX.test(s.color)) clean.color = s.color;
    if (typeof s.size === "number" && Number.isFinite(s.size)) clean.size = Math.max(8, Math.min(48, s.size));
    if (typeof s.weight === "number" && Number.isFinite(s.weight)) clean.weight = Math.max(100, Math.min(900, s.weight));
    if (typeof s.italic === "boolean") clean.italic = s.italic;
    if (typeof s.upper === "boolean") clean.upper = s.upper;
    if (typeof s.lower === "boolean") clean.lower = s.lower;
    if (s.align === "left" || s.align === "center" || s.align === "right") clean.align = s.align;
    if (Object.keys(clean).length) out[id] = clean;
  }
  return out;
}
/** The venue's wording, or the page's own when none was written. */
export const bookingText = (styles: unknown, id: BookingTextId, fallback = ""): string => (bookingTexts(styles)[id]?.text ?? "").trim() || fallback.trim();
/** `--bk-color` carries the colour past the page's fixed ink rule. */
export function bookingTextStyle(styles: unknown, id: BookingTextId): CSSProperties {
  const s = bookingTexts(styles)[id] ?? {};
  const out: Record<string, string | number> = {};
  const font = FONTS.find((x) => x.id === s.font)?.css;
  if (font) out["fontFamily"] = font;
  if (s.color) { out["color"] = s.color; out["--bk-color"] = s.color; }
  if (s.size) out["fontSize"] = `${s.size}px`;
  if (s.weight) out["fontWeight"] = s.weight;
  if (s.italic !== undefined) out["fontStyle"] = s.italic ? "italic" : "normal";
  if (s.lower) out["textTransform"] = "lowercase";
  else if (s.upper !== undefined) out["textTransform"] = s.upper ? "uppercase" : "none";
  if (s.align) out["textAlign"] = s.align;
  return out as CSSProperties;
}
export function bookingAppearance(source: unknown): MenuDesign {
  const d = (source ?? {}) as Partial<MenuDesign>;
  // Stored designs keep the texts under `booking_texts`; an appearance passed through again (template "booking") already holds them.
  const stored = d as Partial<MenuDesign> & { booking_texts?: unknown };
  return {
    primary_color: /^#[\da-f]{6}$/i.test(d.primary_color ?? "") ? d.primary_color ?? "" : "#000000", accent_color: "", font: d.font ?? "sans", template: "booking",
    background_color: /^#[\da-f]{6}$/i.test(d.background_color ?? "") ? d.background_color ?? "" : "#F2F2F2",
    booking_background_url: d.booking_background_url ?? "", booking_card_style: cardStyle(d.booking_card_style),
    booking_time_style: d.booking_time_style === "slots" ? "slots" : "picker",
    booking_suggested_times: configuredSuggestedTimes(d.booking_suggested_times),
    logo_url: "", cover_url: "", cover_color: "", text_styles: bookingTexts(stored.booking_texts ?? (stored.template === "booking" ? stored.text_styles : undefined)),
  };
}
export function bookingAppearancePatch(d: MenuDesign) {
  return { font: d.font, primary_color: d.primary_color, background_color: d.background_color, booking_background_url: d.booking_background_url ?? "", booking_card_style: cardStyle(d.booking_card_style), booking_time_style: d.booking_time_style ?? "picker", booking_texts: bookingTexts(d.text_styles) };
}