import type { CSSProperties } from "react";
import { BOXED_ITEMS, type TextStyle, type TextStyles } from "./text-styles";

export const MENU_AREAS = ["cover", "header", "products", "footer"] as const;
export type MenuArea = typeof MENU_AREAS[number];
export const HEADER_ITEMS = ["languages", "menus", "nav", "search", "contacts"] as const;
export const FOOTER_ITEMS = ["footer_info", "footer_hours", "footer_contacts", "footer_brand"] as const;
/** The product page is edited in three guided sections; only its header holds orderable elements. */
export const DETAIL_AREAS = ["detail_header", "detail_gallery", "detail_info"] as const;
export type DetailArea = typeof DETAIL_AREAS[number];
export const DETAIL_HEADER_ITEMS = ["detail_title", "detail_price", "detail_description", "detail_rating"] as const;
export const RATING_MODELS = ["inline", "stacked", "big", "badge", "compact"] as const;
export type RatingModel = typeof RATING_MODELS[number];
export const DETAIL_ELEMENTS = ["text", "notice", "image", "button", "divider"] as const;
export const DETAIL_INFO_PARTS = ["detail_tags", "detail_options", "detail_pairs", "detail_ingredients"] as const;
export const GALLERY_LAYOUTS = ["featured", "carousel", "grid", "stack"] as const;
export type GalleryLayout = typeof GALLERY_LAYOUTS[number];
export type ListArea = "header" | "footer" | "detail_header";
const LIST_AREAS: readonly string[] = ["header", "footer", "detail_header"];
const GALLERY_ASPECTS = { square: "1 / 1", landscape: "4 / 3", photo: "3 / 2", wide: "16 / 9", portrait: "3 / 4" } as const;
export const LOGO_POSITIONS = ["top-left", "top-center", "top-right", "center-left", "center", "center-right", "bottom-left", "bottom-center", "bottom-right"] as const;
export type LogoPosition = typeof LOGO_POSITIONS[number];
export const clampMenu = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));

export function areaForItem(id: string, styles: TextStyles): MenuArea | DetailArea | undefined {
  const base = id.split(":")[0] ?? "";
  if ((MENU_AREAS as readonly string[]).includes(id)) return id as MenuArea;
  if ((DETAIL_AREAS as readonly string[]).includes(id)) return id as DetailArea;
  if ((DETAIL_HEADER_ITEMS as readonly string[]).includes(base)) return "detail_header";
  if (base === "detail_image") return "detail_gallery";
  if ((DETAIL_INFO_PARTS as readonly string[]).includes(base)) return "detail_info";
  if (base === "custom" && styles[id]?.section === "detail") return "detail_header";
  if (base === "logo") return "cover";
  if ((HEADER_ITEMS as readonly string[]).includes(base) || base === "intro") return "header";
  if (base.startsWith("footer_")) return "footer";
  if (["card", "image", "dish", "description", "price", "section", "category", "featured"].includes(base)) return "products";
  if (base === "custom") { const section = styles[id]?.section; return section === "header" || section === "footer" ? section : styles[id]?.placement === "top" ? "header" : "footer"; }
  return undefined;
}

export function areaItems(styles: TextStyles, area: ListArea): string[] {
  const defaults: readonly string[] = area === "header" ? HEADER_ITEMS : area === "footer" ? FOOTER_ITEMS : DETAIL_HEADER_ITEMS;
  const extras = Object.keys(styles).filter((id) => id.startsWith("custom:") && !!styles[id]?.element && areaForItem(id, styles) === area);
  return [...defaults, ...extras].sort((a, b) => (styles[a]?.order ?? defaults.indexOf(a) * 10 + (extras.indexOf(a) >= 0 ? 100 + extras.indexOf(a) : 0)) - (styles[b]?.order ?? defaults.indexOf(b) * 10 + (extras.indexOf(b) >= 0 ? 100 + extras.indexOf(b) : 0)));
}

/** Only move within an editable section; no coordinates and no cross-section accidental drops. */
export function reorderAreaItems(styles: TextStyles, area: string, source: string, target: string): TextStyles {
  if (!LIST_AREAS.includes(area)) return styles;
  const list = areaItems(styles, area as ListArea);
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

/** Where the product header sits, whether it shows at all and what lies behind its text. */
/** How every venue's product page starts; a venue's own choice for a setting always wins over it. */
export const DETAIL_DEFAULTS: TextStyles = {
  detail_header: { background: "#4e4646", height: 355, photoBg: true },
  detail_description: { color: "#f5f4f4" },
  detail_price: { hidden: true },
  detail_rating: { rating: "badge", scale: 90 },
  detail_gallery: { gallery: "stack" },
  add_fab: { fabContent: "icon", fabPosition: "bottom-right", fabPrice: true },
};
export function withDetailDefaults(styles: unknown): TextStyles {
  const own = (styles && typeof styles === "object" ? styles : {}) as TextStyles;
  const out: TextStyles = { ...own };
  for (const [key, base] of Object.entries(DETAIL_DEFAULTS)) out[key] = { ...base, ...own[key] };
  return out;
}

export function detailHeader(styles: TextStyles): { hidden: boolean; below: boolean; image: string; usePhoto: boolean; overlay: number; height: number } {
  const s = styles["detail_header"] ?? {};
  return { hidden: s.hidden === true, below: s.placement === "bottom", image: s.imageUrl ?? "", usePhoto: s.photoBg === true, overlay: clampMenu(s.overlay ?? 45, 0, 90), height: clampMenu(s.height ?? 240, 120, 480) };
}

/** The header background is the product's first photo when asked for, else the uploaded image; a photo used there leaves the gallery. */
export function detailBackdrop(styles: TextStyles, photos: string[]): { image: string; photos: string[] } {
  const head = detailHeader(styles);
  if (head.hidden) return { image: "", photos };
  if (head.usePhoto && photos[0]) return { image: photos[0], photos: photos.slice(1) };
  return { image: head.image, photos };
}

/** Gallery geometry: a layout the venue picks, never free coordinates. An unset ratio follows the layout. */
export function detailGallery(styles: TextStyles): { layout: GalleryLayout; ratio: string; radius: number; gap: number; margin: number; fit: "cover" | "contain"; hidden: boolean } {
  const s = styles["detail_gallery"] ?? {};
  const layout = (GALLERY_LAYOUTS as readonly string[]).includes(s.gallery ?? "") ? s.gallery as GalleryLayout : "featured";
  const fallback = layout === "stack" ? "" : layout === "grid" ? GALLERY_ASPECTS.square : GALLERY_ASPECTS.landscape;
  const ratio = s.aspect === "auto" ? "" : s.aspect ? GALLERY_ASPECTS[s.aspect] : fallback;
  return { layout, ratio, radius: clampMenu(s.radius ?? 0, 0, 32), gap: clampMenu(s.gap ?? 6, 0, 24), margin: clampMenu(s.spacing ?? 0, 0, 32), fit: s.fit === "contain" ? "contain" : "cover", hidden: s.hidden === true };
}

/** Text has no visible width, so in the product header its size setting scales it; boxes (image, button, notice, divider) keep a width. */
export const scalesAsText = (style?: TextStyle) => !style?.element || style.element === "text";
export function detailItemStyle(style?: TextStyle): CSSProperties {
  if (!scalesAsText(style)) return guidedItemStyle(style);
  return { width: "100%", fontSize: `${clampMenu(style?.scale ?? 100, 50, 200)}%` };
}

/** How the menu opens: every category in sequence, or one at a time. One at a time needs the category bar, so hiding the bar shows them all. */
export function navMode(styles: unknown): "all" | "single" {
  const nav = ((styles ?? {}) as TextStyles)["nav"];
  return nav?.navMode === "single" && nav.hidden !== true ? "single" : "all";
}
/** The category on screen in one-at-a-time mode: the one chosen, else the first. */
export function openCategory(ids: readonly string[], chosen: string | null): string | null {
  return chosen && ids.includes(chosen) ? chosen : ids[0] ?? null;
}

/** Where an element sits in its section: the venue's choice, else the element's own start (languages sit on the right). */
export function itemAlign(key: string, style?: TextStyle): "left" | "center" | "right" | undefined {
  return style?.align ?? (key === "languages" ? "right" : undefined);
}
/**
 * The wrapper of a header or footer element. Text-like elements keep the full row and their size setting scales them;
 * boxes the venue added (image, button, notice, divider) keep a width. Built-in elements get their fill, padding and corners here.
 */
export function sectionItemStyle(key: string, style?: TextStyle): CSSProperties {
  if (!scalesAsText(style)) return guidedItemStyle(style);
  const scale = clampMenu(style?.scale ?? 100, 50, 200);
  const boxed = BOXED_ITEMS.includes(key);
  return {
    width: "100%",
    ...(scale !== 100 ? { zoom: scale / 100 } : {}),
    ...(boxed && style?.background ? { backgroundColor: style.background } : {}),
    ...(boxed && (style?.background || style?.radius !== undefined) ? { borderRadius: clampMenu(style?.radius ?? 8, 0, 32) } : {}),
    ...(boxed && style?.spacing ? { padding: clampMenu(style.spacing, 0, 40) } : {}),
  };
}

/** One rating element: a presentation model for the average, with the stars to rate on unless the venue turns them off. */
export function detailRating(styles: TextStyles): { model: RatingModel; buttons: boolean; starColor: string } {
  const s = styles["detail_rating"] ?? {};
  return { model: (RATING_MODELS as readonly string[]).includes(s.rating ?? "") ? s.rating as RatingModel : "inline", buttons: s.rateButtons !== false, starColor: s.starColor ?? "" };
}
