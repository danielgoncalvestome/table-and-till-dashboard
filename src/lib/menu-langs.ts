import type { Lang } from "./i18n";

/** Languages every public menu is offered in: Portuguese is what the venue writes, the rest are translated automatically. */
export const MENU_LANGS = ["pt", "en", "es", "fr", "de", "it"] as const;
export type MenuLang = (typeof MENU_LANGS)[number];
export const TARGET_LANGS = ["en", "es", "fr", "de", "it"] as const;
export const LANG_NAMES: Record<MenuLang, string> = { pt: "Português", en: "English", es: "Español", fr: "Français", de: "Deutsch", it: "Italiano" };

export const isMenuLang = (v: unknown): v is MenuLang => typeof v === "string" && (MENU_LANGS as readonly string[]).includes(v);
/** Interface texts that only exist in Portuguese and English fall back to English. */
export const uiLang = (l: MenuLang): Lang => (l === "pt" ? "pt" : "en");
/** The visitor's saved choice, else their browser language, else Portuguese. */
export const pickMenuLang = (saved: string | null | undefined, browser: string | null | undefined): MenuLang =>
  isMenuLang(saved) ? saved : isMenuLang(browser?.slice(0, 2).toLowerCase()) ? (browser!.slice(0, 2).toLowerCase() as MenuLang) : "pt";

const SRC = "_src";
type Map = Record<string, unknown>;
const asMap = (v: unknown): Map => (v && typeof v === "object" && !Array.isArray(v) ? (v as Map) : {});

/** A text still needs translating when it is not empty and its translations were not made from the current wording. */
export function needsTranslation(base: string | null | undefined, i18n: unknown): boolean {
  if (!base || !base.trim()) return false;
  const m = asMap(i18n);
  return m[SRC] !== base || TARGET_LANGS.some((l) => typeof m[l] !== "string" || !(m[l] as string).trim());
}

/** The stored value for a finished translation: one entry per language plus the wording it came from. */
export function translationValue(base: string, out: unknown): Record<string, string> | null {
  const o = asMap(out); const value: Record<string, string> = { [SRC]: base };
  for (const l of TARGET_LANGS) { const v = o[l]; if (typeof v !== "string" || !v.trim()) return null; value[l] = v.trim(); }
  return value;
}

/** The text in a language: the translation only while it matches the current wording, else the original. */
export function translatedText(base: string | null | undefined, i18n: unknown, lang: MenuLang): string {
  if (lang === "pt") return base ?? "";
  const m = asMap(i18n);
  if (typeof m[SRC] === "string" && m[SRC] !== base) return base ?? "";
  const v = m[lang];
  return typeof v === "string" && v.trim() ? v : (base ?? "");
}
