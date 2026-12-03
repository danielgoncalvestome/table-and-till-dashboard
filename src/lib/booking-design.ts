import type { MenuDesign } from "./menu-design";
import { configuredSuggestedTimes } from "./booking-picker";

export const BOOKING_CARD_STYLES = ["glass", "soft", "square", "outline"] as const;
export function bookingAppearance(source: unknown): MenuDesign {
  const d = (source ?? {}) as Partial<MenuDesign>;
  return {
    primary_color: /^#[\da-f]{6}$/i.test(d.primary_color ?? "") ? d.primary_color ?? "" : "#000000", accent_color: "", font: d.font ?? "sans", template: "booking",
    background_color: /^#[\da-f]{6}$/i.test(d.background_color ?? "") ? d.background_color ?? "" : "#F2F2F2",
    booking_background_url: d.booking_background_url ?? "", booking_card_style: "glass",
    booking_time_style: d.booking_time_style === "slots" ? "slots" : "picker",
    booking_suggested_times: configuredSuggestedTimes(d.booking_suggested_times),
    logo_url: "", cover_url: "", cover_color: "", text_styles: {},
  };
}
export function bookingAppearancePatch(d: MenuDesign) {
  return { font: d.font, primary_color: d.primary_color, background_color: d.background_color, booking_background_url: d.booking_background_url ?? "", booking_time_style: d.booking_time_style ?? "picker" };
}