import type { TextStyles } from "./text-styles";

export type MenuDesign = {
  primary_color: string; background_color: string; accent_color: string;
  font: string; template: string; logo_url: string; cover_url: string;
  cover_color: string; text_styles: TextStyles;
  booking_background_url?: string; booking_card_style?: "glass" | "soft" | "square" | "outline";
  booking_time_style?: "picker" | "slots";
};
export type DesignPair = { menu: MenuDesign; reservas: MenuDesign };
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