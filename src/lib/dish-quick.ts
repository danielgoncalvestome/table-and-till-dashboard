import type { Lang } from "./i18n";
import { sanitizeCombo, sanitizeGroups } from "./modifiers";

/** Copy and rules for the product row on the venue's menus page. */
export const QUICK_COPY = {
  pt: {
    promo: "Promoção", createPromo: "Criar promoção", editPromo: "Alterar promoção", promoPrice: "Preço promocional", regular: "Preço normal",
    apply: "Aplicar", remove: "Remover promoção", discount: (n: number) => `Desconto de ${n}%`,
    invalid: "Indique um preço promocional inferior ao preço normal.", available: "Disponível", soldOut: "Esgotado", archived: "Arquivado",
    noPhoto: "Sem fotografia", photos: (n: number) => `${n} fotografias`, allergens: (n: number) => (n === 1 ? "1 alergénio" : `${n} alergénios`),
    options: (n: number) => (n === 1 ? "1 grupo de opções" : `${n} grupos de opções`), combo: "Combo", duplicate: "Duplicar",
  },
  en: {
    promo: "Promotion", createPromo: "Create promotion", editPromo: "Change promotion", promoPrice: "Promotional price", regular: "Regular price",
    apply: "Apply", remove: "Remove promotion", discount: (n: number) => `${n}% off`,
    invalid: "Enter a promotional price below the regular price.", available: "Available", soldOut: "Sold out", archived: "Archived",
    noPhoto: "No photo", photos: (n: number) => `${n} photos`, allergens: (n: number) => (n === 1 ? "1 allergen" : `${n} allergens`),
    options: (n: number) => (n === 1 ? "1 option group" : `${n} option groups`), combo: "Combo", duplicate: "Duplicate",
  },
} as const;
export type QuickCopy = (typeof QUICK_COPY)[Lang];
export const quickCopy = (lang: Lang): QuickCopy => QUICK_COPY[lang];

/** A promotion is a price above zero and below the regular price; anything else is refused. */
export function parsePromo(input: string, price: number): number | null {
  const text = input.trim().replace(",", ".");
  if (!text) return null;
  const n = Math.round(Number(text) * 100) / 100;
  return Number.isFinite(n) && n > 0 && n < price ? n : null;
}

/** Whole-number discount a promotional price represents, or null when it is not a real discount. */
export function promoPercent(price: number, promo: number | null | undefined): number | null {
  if (promo == null || !(price > 0) || !(promo >= 0) || promo >= price) return null;
  return Math.round((1 - promo / price) * 100);
}

type FactDish = { archived: boolean; image_url: string | null; gallery: string[] | null; allergens: string[] | null; modifiers: unknown; combo: unknown };

/** Short, neutral facts shown under a product's name. */
export function dishFacts(d: FactDish, c: QuickCopy): string[] {
  const facts: string[] = [];
  if (d.archived) facts.push(c.archived);
  const photos = (d.image_url ? 1 : 0) + (d.gallery?.length ?? 0);
  if (!photos) facts.push(c.noPhoto); else if (photos > 1) facts.push(c.photos(photos));
  const allergens = d.allergens?.length ?? 0;
  if (allergens) facts.push(c.allergens(allergens));
  const groups = sanitizeGroups(d.modifiers).length;
  if (groups) facts.push(c.options(groups));
  if (sanitizeCombo(d.combo)?.enabled) facts.push(c.combo);
  return facts;
}
