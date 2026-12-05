import type { TextStyles } from "./text-styles";
import { FONTS } from "./menu";

export type MenuDesign = {
  primary_color: string; background_color: string; accent_color: string;
  font: string; template: string; logo_url: string; cover_url: string;
  cover_color: string; text_styles: TextStyles;
  booking_background_url?: string; booking_card_style?: "glass" | "soft" | "square" | "outline";
  booking_time_style?: "picker" | "slots";
  booking_suggested_times?: string[];
};
export type ContentPatch = { name?: string; description?: string | null; price?: number; promo_price?: number | null; image_url?: string | null; category_id?: string; position?: number; archived?: boolean; available?: boolean; name_i18n?: Record<string, string>; description_i18n?: Record<string, string> };
export type DesignContent = { dishes: Record<string, ContentPatch>; categories: Record<string, Pick<ContentPatch, "name" | "position" | "name_i18n">>; created?: Record<string, Record<string, unknown>> };
export type DesignPair = { menu: MenuDesign; reservas: MenuDesign; content?: DesignContent };
export type DesignHistory = { past: DesignPair[]; current: DesignPair; future: DesignPair[] };

export function revealMenuItems(styles: TextStyles): TextStyles {
  return Object.fromEntries(Object.entries(styles).map(([key, style]) => [key, style ? { ...style, hidden: false } : style]));
}

export function recordDesign(history: DesignHistory, current: DesignPair, coalesce = false): DesignHistory {
  if (JSON.stringify(history.current) === JSON.stringify(current)) return history;
  return { past: coalesce && history.past.length ? history.past : [...history.past, history.current].slice(-80), current, future: [] };
}
export function undoDesign(h: DesignHistory): DesignHistory {
  const previous = h.past.at(-1);
  return previous ? { past: h.past.slice(0, -1), current: previous, future: [h.current, ...h.future] } : h;
}
export function redoDesign(h: DesignHistory): DesignHistory {
  const next = h.future[0];
  return next ? { past: [...h.past, h.current], current: next, future: h.future.slice(1) } : h;
}
/** The floating "book a table" button of the digital menu is on while this entry exists in the menu's styles. */
export const BOOKING_FAB = "booking_fab";
export function bookingFabOn(styles: unknown): boolean {
  return ((styles ?? {}) as TextStyles)[BOOKING_FAB]?.element === "booking";
}
export function withBookingFab(styles: TextStyles, on: boolean): TextStyles {
  const { [BOOKING_FAB]: _current, ...rest } = styles;
  return on ? { ...rest, [BOOKING_FAB]: { element: "booking" } } : rest;
}
/** The venue's own colours and font for the floating button; anything not chosen falls back to the menu's palette in CSS. */
export function bookingFabStyle(styles: unknown): Record<string, string> {
  const s = ((styles ?? {}) as TextStyles)[BOOKING_FAB];
  const font = FONTS.find((x) => x.id === s?.font)?.css;
  return { ...(s?.background ? { "--fab-bg": s.background } : {}), ...(s?.color ? { "--fab-ink": s.color } : {}), ...(font ? { fontFamily: font } : {}) };
}
