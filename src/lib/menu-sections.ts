import type { CSSProperties } from "react";
import type { TextStyle, TextStyles } from "./text-styles";

export const MENU_AREAS = ["cover", "header", "products", "footer"] as const;
export type MenuArea = typeof MENU_AREAS[number];
export const HEADER_ITEMS = ["name", "languages", "menus", "nav", "search", "contacts"] as const;
export const FOOTER_ITEMS = ["footer_info", "footer_hours", "footer_contacts", "footer_brand"] as const;
export const LOGO_POSITIONS = ["top-left", "top-center", "top-right", "center-left", "center", "center-right", "bottom-left", "bottom-center", "bottom-right"] as const;
export type LogoPosition = typeof LOGO_POSITIONS[number];
export const clampMenu = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));

export function areaForItem(id: string, styles: TextStyles): MenuArea | undefined {
  const base = id.split(":")[0] ?? "";
  if ((MENU_AREAS as readonly string[]).includes(id)) return id as MenuArea;
  if (base === "logo") return "cover";
  if ((HEADER_ITEMS as readonly string[]).includes(base) || base === "intro") return "header";
  if (base.startsWith("footer_")) return "footer";
  if (["card", "image", "dish", "description", "price", "section", "category", "featured"].includes(base)) return "products";
  if (base === "custom") return styles[id]?.section ?? (styles[id]?.placement === "top" ? "header" : "footer");
  return undefined;
}

export function areaItems(styles: TextStyles, area: "header" | "footer"): string[] {
  const defaults: readonly string[] = area === "header" ? HEADER_ITEMS : FOOTER_ITEMS;
  const extras = Object.keys(styles).filter((id) => id.startsWith("custom:") && !!styles[id]?.element && areaForItem(id, styles) === area);
  return [...defaults, ...extras].sort((a, b) => (styles[a]?.order ?? defaults.indexOf(a) * 10 + (extras.indexOf(a) >= 0 ? 100 + extras.indexOf(a) : 0)) - (styles[b]?.order ?? defaults.indexOf(b) * 10 + (extras.indexOf(b) >= 0 ? 100 + extras.indexOf(b) : 0)));
}

/** Only move within an editable section; no coordinates and no cross-section accidental drops. */
export function reorderAreaItems(styles: TextStyles, area: MenuArea, source: string, target: string): TextStyles {
  if (area !== "header" && area !== "footer") return styles;
  const list = areaItems(styles, area);
  if (!list.includes(source) || !list.includes(target) || source === target) return styles;
  const from = list.indexOf(source), to = list.indexOf(target);
  list.splice(from, 1); list.splice(to, 0, source);
  const next = { ...styles };
  list.forEach((key, order) => { next[key] = { ...styles[key], order: order * 10 }; });
  return next;
}

export function coverGeometry(styles: TextStyles, fallback = 140): { height: number; logoSize: number; logoPosition: LogoPosition; sticky: boolean } {
  const s = styles["cover"] ?? {}, logo = styles["logo"] ?? {};
  return { height: clampMenu(s.height ?? fallback, 64, 400), logoSize: clampMenu(logo.width ?? 35, 10, 80), logoPosition: LOGO_POSITIONS.includes(logo.anchor as LogoPosition) ? logo.anchor as LogoPosition : "center", sticky: s.sticky === true };
}

export function guidedItemStyle(style?: TextStyle): CSSProperties {
  return { width: `${clampMenu(style?.width ?? 100, 20, 100)}%`, alignSelf: style?.align === "right" ? "flex-end" : style?.align === "center" ? "center" : "flex-start" };
}
