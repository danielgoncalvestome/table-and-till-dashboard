import type { MenuDesign } from "./menu-design";

export const BOOKING_CARD_STYLES = ["glass", "soft", "square", "outline"] as const;
export function bookingAppearance(source: unknown): MenuDesign {
  const d = (source ?? {}) as Partial<MenuDesign>;
  const card = BOOKING_CARD_STYLES.find((s) => s === d.booking_card_style) ?? "glass";
  return {
    primary_color: /^#[\da-f]{6}$/i.test(d.primary_color ?? "") ? d.primary_color ?? "" : "#FFFFFF", accent_color: "", font: d.font ?? "sans", template: "booking",
    background_color: /^#[\da-f]{6}$/i.test(d.background_color ?? "") ? d.background_color ?? "" : "#667363",
    booking_background_url: d.booking_background_url ?? "", booking_card_style: card,
    booking_time_style: d.booking_time_style === "slots" ? "slots" : "picker",
    logo_url: "", cover_url: "", cover_color: "", text_styles: {},
  };
}
export function bookingAppearancePatch(d: MenuDesign) {
  return { font: d.font, primary_color: d.primary_color, background_color: d.background_color, booking_background_url: d.booking_background_url ?? "", booking_card_style: d.booking_card_style ?? "glass", booking_time_style: d.booking_time_style ?? "picker" };
}