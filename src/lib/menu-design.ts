import type { EmailDesign } from "./email-design";
import type { TextStyles } from "./text-styles";
import { FONTS, TEMPLATES } from "./menu";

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
export type DesignPair = { menu: MenuDesign; reservas: MenuDesign; content?: DesignContent; emails?: EmailDesign };
export type DesignHistory = { past: DesignPair[]; current: DesignPair; future: DesignPair[] };

/** Switching structure keeps content and typography edits, but drops the previous grid override. */
export function applyMenuTemplate(design: MenuDesign, id: string): MenuDesign {
  const template = TEMPLATES.find((t) => t.id === id);
  if (!template) return design;
  const { productLayout: _layout, ...page } = design.text_styles["page"] ?? {};
  return { ...design, template: id, primary_color: template.primary, background_color: template.bg, accent_color: template.accent, font: template.font, text_styles: { ...design.text_styles, page } };
}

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
/** The cart button is always present where ordering is; this entry only holds how the venue styled it. */
export const CART_FAB = "cart_fab";
/** The product page's own floating button: adds the open product to the cart. */
export const ADD_FAB = "add_fab";
export const FABS = [BOOKING_FAB, CART_FAB, ADD_FAB] as const;
export type FabId = typeof FABS[number];
export const isFab = (id: string): id is FabId => (FABS as readonly string[]).includes(id);
export const FAB_POSITIONS = ["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"] as const;
export type FabPosition = typeof FAB_POSITIONS[number];
export const FAB_ICONS = ["calendar", "calendar-check", "clock", "utensils", "bell", "bag", "cart", "basket", "receipt", "star", "heart", "phone", "plus"] as const;
export type FabIcon = typeof FAB_ICONS[number];
export type FabContent = "both" | "icon" | "text";
/** The look every menu starts with: «Reservar» as text in the centre, the cart as a bag icon on the right. Colours and font come from the palette. */
const FAB_DEFAULTS: Record<FabId, { position: FabPosition; icon: FabIcon; content: FabContent }> = {
  booking_fab: { position: "bottom-center", icon: "calendar", content: "text" },
  cart_fab: { position: "bottom-right", icon: "bag", content: "icon" },
  add_fab: { position: "bottom-center", icon: "plus", content: "both" },
};
/** What a floating button shows and where it sits; anything the venue did not choose keeps the default. */
export function fabSettings(styles: unknown, id: FabId): { position: FabPosition; icon: FabIcon; content: FabContent; text: string } {
  const s = ((styles ?? {}) as TextStyles)[id];
  const d = FAB_DEFAULTS[id];
  return {
    position: (FAB_POSITIONS as readonly string[]).includes(s?.fabPosition ?? "") ? s!.fabPosition as FabPosition : d.position,
    icon: (FAB_ICONS as readonly string[]).includes(s?.fabIcon ?? "") ? s!.fabIcon as FabIcon : d.icon,
    content: s?.fabContent === "icon" || s?.fabContent === "text" || s?.fabContent === "both" ? s.fabContent : d.content,
    text: (s?.text ?? "").trim().slice(0, 40),
  };
}
/** Buttons grouped by their place on the page: two in the same place share it, side by side, in a fixed order. */
export function fabSlots(styles: unknown, ids: readonly FabId[]): Partial<Record<FabPosition, FabId[]>> {
  const out: Partial<Record<FabPosition, FabId[]>> = {};
  for (const id of FABS) if (ids.includes(id)) (out[fabSettings(styles, id).position] ??= []).push(id);
  return out;
}
/** The venue's own colours and font for a floating button; anything not chosen falls back to the menu's palette in CSS. */
export function fabStyle(styles: unknown, id: FabId): Record<string, string> {
  const s = ((styles ?? {}) as TextStyles)[id];
  const font = FONTS.find((x) => x.id === s?.font)?.css;
  return { ...(s?.background ? { "--fab-bg": s.background } : {}), ...(s?.color ? { "--fab-ink": s.color } : {}), ...(font ? { fontFamily: font } : {}) };
}
/** The add button shows on the product page, with the price, until the venue turns either off. */
export function addFab(styles: unknown): { on: boolean; price: boolean } {
  const s = ((styles ?? {}) as TextStyles)[ADD_FAB];
  return { on: s?.hidden !== true, price: s?.fabPrice !== false };
}
export const bookingFabStyle = (styles: unknown) => fabStyle(styles, BOOKING_FAB);
