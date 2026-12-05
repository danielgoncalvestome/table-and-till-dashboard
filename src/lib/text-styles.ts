import type { CSSProperties } from "react";
import { FONTS } from "@/lib/menu";

export type TextStyle = {
  font?: string; color?: string; size?: number; upper?: boolean;
  text?: string; background?: string; weight?: number; italic?: boolean;
  align?: "left" | "center" | "right"; lineHeight?: number;
  x?: number; y?: number; width?: number; height?: number; radius?: number;
  opacity?: number; spacing?: number; imageUrl?: string; fit?: "cover" | "contain";
  focalX?: number; focalY?: number;
  hidden?: boolean; collapsed?: boolean;
  productLayout?: "grid2" | "grid3" | "horizontal" | "large" | "compact";
  gap?: number; borderWidth?: number; borderColor?: string; aspect?: "square" | "landscape" | "portrait" | "auto";
  element?: "text" | "image" | "button" | "notice" | "hours" | "contacts" | "divider" | "booking";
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

export function resolvedStyle(styles: unknown, id: string): TextStyle {
  const all = (styles ?? {}) as TextStyles;
  return { ...all[id.split(":")[0] ?? ""], ...all[id] };
}

export function menuText(styles: unknown, id: string, fallback: string): string {
  return resolvedStyle(styles, id).text ?? fallback;
}

export function mediaUrl(styles: unknown, id: string, fallback: string | null | undefined): string {
  return resolvedStyle(styles, id).imageUrl ?? fallback ?? "";
}

const bounded = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));

export function canHideMenuElement(id: string): boolean {
  return !["dish", "card", "page", "detail_page", "booking_fab"].includes(id.split(":")[0] ?? "");
}

export function menuOffset(n: number | undefined): number {
  return n !== undefined && Number.isFinite(n) ? n : 0;
}

export function textStyle(styles: unknown, id: string): CSSProperties {
  const s = resolvedStyle(styles, id);
  const out: CSSProperties = {};
  const f = s.font && FONTS.find((x) => x.id === s.font)?.css;
  if (f) out.fontFamily = f;
  if (s.color) out.color = s.color;
  if (s.size) out.fontSize = `${bounded(s.size, 8, 120)}px`;
  if (s.upper !== undefined) out.textTransform = s.upper ? "uppercase" : "none";
  if (s.background) out.backgroundColor = s.background;
  if (s.weight) out.fontWeight = s.weight;
  if (s.italic !== undefined) out.fontStyle = s.italic ? "italic" : "normal";
  if (s.align) out.textAlign = s.align;
  if (s.lineHeight) out.lineHeight = bounded(s.lineHeight, 0.9, 2.5);
  if (s.x || s.y) { out.transform = `translate(var(--menu-safe-x, ${menuOffset(s.x)}px), ${menuOffset(s.y)}px)`; out.position = "relative"; out.zIndex = 2; }
  if (s.width !== undefined) { out.width = `${bounded(s.width, 10, 100)}%`; out.maxWidth = "100%"; out.display = "inline-block"; }
  if (s.radius !== undefined) out.borderRadius = bounded(s.radius, 0, 80);
  if (s.height !== undefined && ["section", "card"].includes(id.split(":")[0] ?? "")) out.minHeight = bounded(s.height, 24, 700);
  if (s.borderWidth !== undefined) { out.borderWidth = bounded(s.borderWidth, 0, 8); out.borderStyle = "solid"; out.borderColor = s.borderColor ?? "currentColor"; }
  if (s.opacity !== undefined) out.opacity = bounded(s.opacity, 0.1, 1);
  if (s.spacing !== undefined) out.padding = bounded(s.spacing, 0, 64);
  if (s.hidden && canHideMenuElement(id)) out.display = "none";
  return out;
}

export function mediaStyle(styles: unknown, id: string): CSSProperties {
  const s = resolvedStyle(styles, id);
  return {
    ...textStyle(styles, id),
    ...(s.height !== undefined ? { height: bounded(s.height, 24, 700), aspectRatio: "auto" } : {}),
    ...(s.fit ? { objectFit: s.fit, backgroundSize: s.fit } : {}),
    ...(s.aspect && s.aspect !== "auto" ? { aspectRatio: ({ square: "1", landscape: "4 / 3", portrait: "3 / 4" })[s.aspect] } : {}),
    objectPosition: `${s.focalX ?? 50}% ${s.focalY ?? 50}%`,
    backgroundPosition: `${s.focalX ?? 50}% ${s.focalY ?? 50}%`,
  };
}

export const BOOKING_SECTIONS: SectionId[] = ["name", "bk_title", "bk_label", "bk_button"];
export const MENU_SECTIONS: SectionId[] = ["name", "menus", "nav", "category", "dish", "description", "price", "featured"];
