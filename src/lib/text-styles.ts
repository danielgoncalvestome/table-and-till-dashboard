import type { CSSProperties } from "react";
import { FONTS } from "@/lib/menu";

export type TextStyle = {
  font?: string; color?: string; size?: number; upper?: boolean; lower?: boolean;
  text?: string; background?: string; weight?: number; italic?: boolean;
  align?: "left" | "center" | "right"; lineHeight?: number;
  x?: number; y?: number; width?: number; height?: number; radius?: number;
  opacity?: number; spacing?: number; imageUrl?: string; fit?: "cover" | "contain";
  focalX?: number; focalY?: number;
  hidden?: boolean; collapsed?: boolean;
  /** Category bar only: the menu lists every category in sequence, or shows one at a time when its name is chosen. */
  navMode?: "all" | "single";
  productLayout?: "grid2" | "grid3" | "horizontal" | "large" | "compact";
  gap?: number; borderWidth?: number; borderColor?: string; aspect?: "square" | "landscape" | "photo" | "wide" | "portrait" | "auto";
  /** Products block only: one size for every product (percent) and the colour of its add buttons. */
  scale?: number; addColor?: string;
  /** Interactive menu models: editable panel and secondary tile colours. */
  panelColor?: string; panelInk?: string; tileColor?: string;
  section?: "header" | "footer" | "detail"; gallery?: "featured" | "carousel" | "grid" | "stack";
  /** Product header only: use the first photo as its background, and how much the header colour covers the image (percent). */
  photoBg?: boolean; overlay?: number;
  /** Product rating element only: how the average is presented, whether visitors can rate, and the star colour. */
  rating?: "inline" | "stacked" | "big" | "badge" | "compact"; rateButtons?: boolean; starColor?: string; sticky?: boolean; anchor?: import("./menu-sections").LogoPosition;
  element?: "text" | "image" | "button" | "notice" | "hours" | "contacts" | "divider" | "booking";
  /** Floating buttons only: chosen icon, what the button shows and its fixed place on the page. */
  fabIcon?: string; fabContent?: "both" | "icon" | "text"; fabPosition?: string; fabPrice?: boolean;
  href?: string; order?: number; placement?: "top" | "bottom"; icon?: "arrow" | "phone" | "instagram" | "calendar";
};
export type TextStyles = Record<string, TextStyle | undefined>;

export const TEXT_SECTIONS = [
  { id: "name", pt: "Nome do espaço", en: "Venue name" },
  { id: "menus", pt: "Menus (separadores)", en: "Menus (tabs)" },
  { id: "nav", pt: "Barra de categorias", en: "Category bar" },
  { id: "category", pt: "Títulos das categorias", en: "Category titles" },
  { id: "dish", pt: "Nomes dos produtos", en: "Item names" },
  { id: "description", pt: "Descrições", en: "Descriptions" },
  { id: "price", pt: "Preços", en: "Prices" },
  { id: "featured", pt: "Título «Recomendados»", en: "“Recommended” title" },
  { id: "bk_title", pt: "Título «Reservar mesa»", en: "“Book a table” title" },
  { id: "bk_label", pt: "Perguntas (pessoas, data, hora)", en: "Questions (party, date, time)" },
  { id: "bk_button", pt: "Botões", en: "Buttons" },
] as const;
export type SectionId = (typeof TEXT_SECTIONS)[number]["id"];

/** The products of a menu are styled as one block: its settings live in this text_styles entry. */
export const PRODUCTS = "products";
const PRODUCT_PARTS = ["card", "image", "dish", "description", "price"];
export function isProductPart(id: string): boolean {
  return PRODUCT_PARTS.includes(id.split(":")[0] ?? "");
}
export const PRODUCT_ASPECTS = { square: "1 / 1", landscape: "4 / 3", photo: "3 / 2", wide: "16 / 9", portrait: "3 / 4" } as const;

export function resolvedStyle(styles: unknown, id: string): TextStyle {
  const all = (styles ?? {}) as TextStyles;
  const base = all[id.split(":")[0] ?? ""];
  const merged = { ...base, ...all[id] };
  if (!isProductPart(id)) {
    if (id.startsWith("bk_")) return merged;
    const { x: _x, y: _y, ...guided } = merged;
    return guided;
  }
  // Products stay on the block's grid: a position or size saved on one of them never applies.
  const { x: _x, y: _y, width: _width, height: _height, aspect: _aspect, size: _size, ...rest } = merged;
  return base?.size ? { ...rest, size: base.size } : rest;
}

const readableOn = (hex: string) => {
  const value = /^#([\da-f]{6})$/i.exec(hex)?.[1];
  if (!value) return "#ffffff";
  const n = parseInt(value, 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150 ? "#111111" : "#ffffff";
};

/** What the block of products hands to CSS: flags for the settings in use and their values. */
export function productsBlock(styles: unknown): { attrs: Record<string, string>; vars: Record<string, string> } {
  const all = (styles ?? {}) as TextStyles;
  const s = all[PRODUCTS] ?? {}; const page = all["page"] ?? {};
  const scale = bounded(s.scale ?? 100, 70, 140);
  const ratio = s.aspect && s.aspect !== "auto" ? PRODUCT_ASPECTS[s.aspect] : "";
  return {
    attrs: { ...(page.productLayout ? { "data-product-layout": page.productLayout } : {}), ...(page.gap !== undefined ? { "data-product-gap": "" } : {}), ...(scale !== 100 ? { "data-product-scale": "" } : {}), ...(ratio ? { "data-product-aspect": "" } : {}), ...(s.color ? { "data-product-ink": "" } : {}), ...(s.addColor ? { "data-product-tint": "" } : {}), ...(s.radius !== undefined ? { "data-product-radius": "" } : {}) },
    vars: { "--product-gap": `${bounded(page.gap ?? 16, 0, 64)}px`, ...(scale !== 100 ? { "--product-scale": String(scale / 100) } : {}), ...(ratio ? { "--product-aspect": ratio } : {}), ...(s.color ? { "--product-ink": s.color } : {}), ...(s.addColor ? { "--product-add": s.addColor, "--product-add-ink": readableOn(s.addColor) } : {}), ...(s.radius !== undefined ? { "--product-radius": `${bounded(s.radius, 0, 40)}px` } : {}) },
  };
}

/** The recommended strip above the products: its own block, styled apart from the products block. */
export const FEATURED = "featured_block";
export const FEATURED_NAME = "featured_dish";
export type FeaturedLayout = "carousel" | "grid2" | "grid3";
export function featuredBlock(styles: unknown): { hidden: boolean; layout: FeaturedLayout; names: boolean; vars: Record<string, string> } {
  const all = (styles ?? {}) as TextStyles; const s = all[FEATURED] ?? {};
  const layout: FeaturedLayout = s.productLayout === "grid2" || s.productLayout === "grid3" ? s.productLayout : "carousel";
  return {
    hidden: s.hidden === true, layout, names: all[FEATURED_NAME]?.hidden !== true,
    vars: {
      "--featured-w": `${Math.round(160 * bounded(s.scale ?? 100, 60, 180) / 100)}px`,
      "--featured-gap": `${bounded(s.gap ?? 12, 0, 40)}px`,
      "--featured-aspect": s.aspect && s.aspect !== "auto" ? PRODUCT_ASPECTS[s.aspect] : "4 / 3",
      "--featured-radius": `${bounded(s.radius ?? 4, 0, 40)}px`,
    },
  };
}
/** Back to the recommended strip's own look, leaving the products block untouched. */
export function resetFeatured(styles: TextStyles): TextStyles {
  const { [FEATURED]: _block, [FEATURED_NAME]: _name, featured: _title, ...rest } = styles;
  return rest;
}

/** Back to the model's own look: drops the block's settings and every shared product style. */
export function resetProducts(styles: TextStyles): TextStyles {
  const { [PRODUCTS]: _block, card: _card, image: _image, dish: _dish, description: _description, price: _price, ...rest } = styles;
  const { productLayout: _layout, gap: _gap, ...page } = rest["page"] ?? {};
  return { ...rest, page };
}

export function menuText(styles: unknown, id: string, fallback: string): string {
  return resolvedStyle(styles, id).text ?? fallback;
}

export function mediaUrl(styles: unknown, id: string, fallback: string | null | undefined): string {
  return resolvedStyle(styles, id).imageUrl ?? fallback ?? "";
}

const bounded = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));

/** Built-in header and footer elements: their wrapper in the section is the box (fill, padding, corners), so the content inside only carries text styles. */
export const BOXED_ITEMS: readonly string[] = ["languages", "menus", "nav", "search", "contacts", "footer_info", "footer_hours", "footer_contacts", "footer_brand"];

export function canHideMenuElement(id: string): boolean {
  return !["dish", "card", "page", "detail_page", "booking_fab", "cart_fab", PRODUCTS, FEATURED, FEATURED_NAME].includes(id.split(":")[0] ?? "");
}

export function menuOffset(n: number | undefined): number {
  return n !== undefined && Number.isFinite(n) ? n : 0;
}

export function textStyle(styles: unknown, id: string): CSSProperties {
  const s = resolvedStyle(styles, id);
  const out: CSSProperties = {};
  const boxed = BOXED_ITEMS.includes(id.split(":")[0] ?? "");
  const f = s.font && FONTS.find((x) => x.id === s.font)?.css;
  if (f) out.fontFamily = f;
  if (s.color) out.color = s.color;
  // Product header texts carry a size percentage that also scales an explicit letter size.
  if (s.size) out.fontSize = `${bounded(s.size, 8, 120) * (id !== PRODUCTS && s.scale ? bounded(s.scale, 50, 200) / 100 : 1)}px`;
  if (s.lower) out.textTransform = "lowercase";
  else if (s.upper !== undefined || s.lower !== undefined) out.textTransform = s.upper ? "uppercase" : "none";
  // Page sections share the central menu background; local cards and buttons keep their own fills.
  // Product header elements share the header's background; only its notices and buttons keep a fill of their own.
  const sharesGround = ["detail_title", "detail_price", "detail_description", "detail_rating"].includes(id) || (s.section === "detail" && !["notice", "button"].includes(s.element ?? ""));
  if (s.background && !sharesGround && !boxed && !["page", "header", "footer", "products", "cover", "detail_gallery"].includes(id)) out.backgroundColor = s.background;
  if (s.weight) out.fontWeight = s.weight;
  if (s.italic !== undefined) out.fontStyle = s.italic ? "italic" : "normal";
  if (s.align) out.textAlign = s.align;
  if (s.lineHeight) out.lineHeight = bounded(s.lineHeight, 0.9, 2.5);
  if (s.x || s.y) { out.transform = `translate(var(--menu-safe-x, ${menuOffset(s.x)}px), ${menuOffset(s.y)}px)`; out.position = "relative"; out.zIndex = 2; }
  if (s.width !== undefined && !boxed && !["name", "detail_title", "detail_price", "detail_description", "detail_rating", "detail_rate", "detail_header", "detail_gallery", "detail_info"].includes(id.split(":")[0] ?? "")) { out.width = `${bounded(s.width, 10, 100)}%`; out.maxWidth = "100%"; out.display = "inline-block"; }
  if (s.radius !== undefined && !boxed) out.borderRadius = bounded(s.radius, 0, 80);
  if (s.height !== undefined && ["section", "card"].includes(id.split(":")[0] ?? "")) out.minHeight = bounded(s.height, 24, 700);
  if (s.borderWidth !== undefined) { out.borderWidth = bounded(s.borderWidth, 0, 8); out.borderStyle = "solid"; out.borderColor = s.borderColor ?? "currentColor"; }
  if (s.opacity !== undefined) out.opacity = bounded(s.opacity, 0.1, 1);
  if (s.spacing !== undefined && !boxed) out.padding = bounded(s.spacing, 0, 64);
  if (s.hidden && canHideMenuElement(id)) out.display = "none";
  return out;
}

export function mediaStyle(styles: unknown, id: string): CSSProperties {
  const s = resolvedStyle(styles, id);
  return {
    ...textStyle(styles, id),
    ...(s.height !== undefined ? { height: bounded(s.height, 24, 700), aspectRatio: "auto" } : {}),
    ...(s.fit ? { objectFit: s.fit, backgroundSize: s.fit } : {}),
    ...(s.aspect && s.aspect !== "auto" ? { aspectRatio: PRODUCT_ASPECTS[s.aspect] } : {}),
    objectPosition: `${s.focalX ?? 50}% ${s.focalY ?? 50}%`,
    backgroundPosition: `${s.focalX ?? 50}% ${s.focalY ?? 50}%`,
  };
}

export const BOOKING_SECTIONS: SectionId[] = ["name", "bk_title", "bk_label", "bk_button"];
export const MENU_SECTIONS: SectionId[] = ["name", "menus", "nav", "category", "dish", "description", "price", "featured"];
