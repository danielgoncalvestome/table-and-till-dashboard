import { supabase } from "@/integrations/supabase/client";
import type { Lang } from "./i18n";
import { translatedText, type MenuLang } from "./menu-langs";

export const ALLERGENS = [
  { id: "gluten", pt: "Glúten", en: "Gluten", es: "Gluten", fr: "Gluten", de: "Gluten", it: "Glutine" },
  { id: "crustaceans", pt: "Crustáceos", en: "Crustaceans", es: "Crustáceos", fr: "Crustacés", de: "Krebstiere", it: "Crostacei" },
  { id: "eggs", pt: "Ovos", en: "Eggs", es: "Huevos", fr: "Œufs", de: "Eier", it: "Uova" },
  { id: "fish", pt: "Peixe", en: "Fish", es: "Pescado", fr: "Poisson", de: "Fisch", it: "Pesce" },
  { id: "peanuts", pt: "Amendoins", en: "Peanuts", es: "Cacahuetes", fr: "Arachides", de: "Erdnüsse", it: "Arachidi" },
  { id: "soy", pt: "Soja", en: "Soy", es: "Soja", fr: "Soja", de: "Soja", it: "Soia" },
  { id: "milk", pt: "Leite", en: "Milk", es: "Leche", fr: "Lait", de: "Milch", it: "Latte" },
  { id: "nuts", pt: "Frutos de casca rija", en: "Tree nuts", es: "Frutos de cáscara", fr: "Fruits à coque", de: "Schalenfrüchte", it: "Frutta a guscio" },
  { id: "celery", pt: "Aipo", en: "Celery", es: "Apio", fr: "Céleri", de: "Sellerie", it: "Sedano" },
  { id: "mustard", pt: "Mostarda", en: "Mustard", es: "Mostaza", fr: "Moutarde", de: "Senf", it: "Senape" },
  { id: "sesame", pt: "Sésamo", en: "Sesame", es: "Sésamo", fr: "Sésame", de: "Sesam", it: "Sesamo" },
  { id: "sulphites", pt: "Sulfitos", en: "Sulphites", es: "Sulfitos", fr: "Sulfites", de: "Sulfite", it: "Solfiti" },
  { id: "lupin", pt: "Tremoço", en: "Lupin", es: "Altramuces", fr: "Lupin", de: "Lupinen", it: "Lupini" },
  { id: "molluscs", pt: "Moluscos", en: "Molluscs", es: "Moluscos", fr: "Mollusques", de: "Weichtiere", it: "Molluschi" },
] as const;

export const DIETARY = [
  { id: "vegetarian", pt: "Vegetariano", en: "Vegetarian", es: "Vegetariano", fr: "Végétarien", de: "Vegetarisch", it: "Vegetariano" },
  { id: "vegan", pt: "Vegan", en: "Vegan", es: "Vegano", fr: "Végan", de: "Vegan", it: "Vegano" },
  { id: "gluten_free", pt: "Sem glúten", en: "Gluten-free", es: "Sin gluten", fr: "Sans gluten", de: "Glutenfrei", it: "Senza glutine" },
  { id: "lactose_free", pt: "Sem lactose", en: "Lactose-free", es: "Sin lactosa", fr: "Sans lactose", de: "Laktosefrei", it: "Senza lattosio" },
  { id: "spicy", pt: "Picante", en: "Spicy", es: "Picante", fr: "Épicé", de: "Scharf", it: "Piccante" },
  { id: "organic", pt: "Biológico", en: "Organic", es: "Ecológico", fr: "Bio", de: "Bio", it: "Biologico" },
] as const;

export const MENU_KINDS = [
  { id: "all_day", pt: "Todo o dia", en: "All day" },
  { id: "lunch", pt: "Almoço", en: "Lunch" },
  { id: "dinner", pt: "Jantar", en: "Dinner" },
  { id: "brunch", pt: "Brunch", en: "Brunch" },
  { id: "drinks", pt: "Bebidas", en: "Drinks" },
  { id: "happy_hour", pt: "Happy hour", en: "Happy hour" },
  { id: "seasonal", pt: "Sazonal", en: "Seasonal" },
  { id: "specials", pt: "Produtos do dia", en: "Daily specials" },
] as const;

export const FONTS = [
  { id: "system", label: "Sistema · SF Pro", css: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" },
  { id: "bodoni", label: "Bodoni Moda", css: "'Bodoni Moda', Georgia, serif" },
  { id: "dm-sans", label: "DM Sans", css: "'DM Sans', system-ui, sans-serif" },
  { id: "jakarta", label: "Plus Jakarta Sans", css: "'Plus Jakarta Sans', system-ui, sans-serif" },
  { id: "caveat", label: "Caveat", css: "'Caveat', cursive" },
  { id: "dancing", label: "Dancing Script", css: "'Dancing Script', cursive" },
  { id: "abril", label: "Abril Fatface", css: "'Abril Fatface', Georgia, serif" },
  { id: "bebas", label: "Bebas Neue", css: "'Bebas Neue', sans-serif" },
  { id: "mono", label: "IBM Plex Mono", css: "'IBM Plex Mono', monospace" },
  { id: "quicksand", label: "Quicksand", css: "'Quicksand', system-ui, sans-serif" },
  { id: "serif", label: "Fraunces", css: "'Fraunces', Georgia, serif" },
  { id: "classic", label: "Cormorant", css: "'Cormorant Garamond', Georgia, serif" },
  { id: "playfair", label: "Playfair", css: "'Playfair Display', Georgia, serif" },
  { id: "dmserif", label: "DM Serif", css: "'DM Serif Display', Georgia, serif" },
  { id: "garamond", label: "Garamond", css: "'EB Garamond', Georgia, serif" },
  { id: "lora", label: "Lora", css: "'Lora', Georgia, serif" },
  { id: "bitter", label: "Bitter", css: "'Bitter', Georgia, serif" },
  { id: "baskerville", label: "Baskerville", css: "'Libre Baskerville', Georgia, serif" },
  { id: "sans", label: "Manrope", css: "'Manrope', system-ui, sans-serif" },
  { id: "montserrat", label: "Montserrat", css: "'Montserrat', system-ui, sans-serif" },
  { id: "archivo", label: "Archivo", css: "'Archivo', system-ui, sans-serif" },
  { id: "outfit", label: "Outfit", css: "'Outfit', system-ui, sans-serif" },
  { id: "modern", label: "Space Grotesk", css: "'Space Grotesk', system-ui, sans-serif" },
  { id: "syne", label: "Syne", css: "'Syne', system-ui, sans-serif" },
  { id: "bagel", label: "Bagel Fat One", css: "'Bagel Fat One', 'Archivo', system-ui, sans-serif" },
  { id: "poppins", label: "Poppins", css: "'Poppins', system-ui, sans-serif" },
  { id: "black-ops", label: "Black Ops One · Stencil", css: "'Black Ops One', sans-serif" },
  { id: "bungee-shade", label: "Bungee Shade · Sombreada", css: "'Bungee Shade', sans-serif" },
  { id: "press-start", label: "Press Start 2P · Pixel", css: "'Press Start 2P', monospace" },
  { id: "rubik-glitch", label: "Rubik Glitch · Glitch", css: "'Rubik Glitch', sans-serif" },
  { id: "unifraktur", label: "UnifrakturCook · Gótica", css: "'UnifrakturCook', cursive" },
  { id: "monoton", label: "Monoton · Art Déco", css: "'Monoton', sans-serif" },
  { id: "fredericka", label: "Fredericka the Great · Gravura", css: "'Fredericka the Great', serif" },
  { id: "wet-paint", label: "Rubik Wet Paint · Tinta", css: "'Rubik Wet Paint', sans-serif" },
  { id: "rye", label: "Rye · Western", css: "'Rye', serif" },
  { id: "megrim", label: "Megrim · Geométrica", css: "'Megrim', sans-serif" },
  { id: "rampart", label: "Rampart One · Tridimensional", css: "'Rampart One', sans-serif" },
] as const;

export const TEMPLATES = [
  { id: "minimalist", pt: "Minimalista", en: "Minimalist", primary: "#18352B", bg: "#F6F3EC", accent: "#8FA68E", font: "serif" },
  { id: "elegant", pt: "Elegante", en: "Elegant", primary: "#2B2320", bg: "#FBF8F2", accent: "#B08D57", font: "classic" },
  { id: "cafe", pt: "Café moderno", en: "Modern café", primary: "#3A2E26", bg: "#F3EEE6", accent: "#C46A3A", font: "modern" },
  { id: "premium", pt: "Espaço premium", en: "Premium venue", primary: "#E9E2D3", bg: "#151A17", accent: "#B9A26C", font: "classic" },
  { id: "mediterraneo", pt: "Mediterrâneo", en: "Mediterranean", primary: "#1F3A5F", bg: "#F4F7FA", accent: "#D98E3A", font: "lora" },
  { id: "trattoria", pt: "Trattoria", en: "Trattoria", primary: "#5A1F1B", bg: "#FAF4EC", accent: "#B5452B", font: "playfair" },
  { id: "oceano", pt: "Marisqueira", en: "Seafood", primary: "#0F3B47", bg: "#EEF6F6", accent: "#2A9D8F", font: "outfit" },
  { id: "jardim", pt: "Jardim", en: "Garden", primary: "#2E4A2F", bg: "#F1F5EC", accent: "#7FA650", font: "bitter" },
  { id: "terracota", pt: "Terracota", en: "Terracotta", primary: "#4A2C22", bg: "#F7EDE4", accent: "#C8693F", font: "dmserif" },
  { id: "sushi", pt: "Sushi bar", en: "Sushi bar", primary: "#F2EEE8", bg: "#111111", accent: "#D7372F", font: "syne" },
  { id: "bistro", pt: "Bistrô noturno", en: "Night bistro", primary: "#E8E3F2", bg: "#1E1A2B", accent: "#C9A0DC", font: "garamond" },
  { id: "brunch", pt: "Brunch", en: "Brunch", primary: "#3D2B3A", bg: "#FFF5F3", accent: "#E8838F", font: "montserrat" },
  { id: "tasca", pt: "Tasca", en: "Tavern", primary: "#2A2A2A", bg: "#F5F1E8", accent: "#A6702E", font: "baskerville" },
  { id: "urbano", pt: "Urbano", en: "Urban", primary: "#151515", bg: "#FFFFFF", accent: "#F2B705", font: "archivo" },
  { id: "cacau", pt: "Pastelaria", en: "Bakery", primary: "#3B2418", bg: "#FBF3E7", accent: "#B97A4A", font: "classic" },
  { id: "neon", pt: "Street food", en: "Street food", primary: "#EAF7EF", bg: "#0E1A14", accent: "#3DDC84", font: "modern" },
  { id: "cartaz", pt: "Cartaz", en: "Poster", primary: "#161616", bg: "#ECECEC", accent: "#2A7DE1", font: "bagel" },
  { id: "app", pt: "App", en: "App", primary: "#1C1C1E", bg: "#F7F7F8", accent: "#1C1C1E", font: "poppins" },
  { id: "carta", pt: "Carta clássica", en: "Classic card", primary: "#2B2320", bg: "#F8F3EA", accent: "#9A3B2E", font: "garamond" },
  { id: "revista", pt: "Revista", en: "Magazine", primary: "#F4F1EA", bg: "#0F0F0F", accent: "#E9C46A", font: "dmserif" },
  { id: "historias", pt: "Histórias", en: "Stories", primary: "#30271B", bg: "#C78F59", accent: "#FAF8F2", font: "dm-sans" },
  { id: "jornal", pt: "Jornal", en: "Newspaper", primary: "#22231D", bg: "#F5F0E7", accent: "#8D4932", font: "garamond" },
  { id: "cartas", pt: "Cartas", en: "Deck", primary: "#252A20", bg: "#EBE8DC", accent: "#627133", font: "dm-sans" },
  { id: "mosaico", pt: "Mosaico", en: "Bento", primary: "#252A20", bg: "#F7F4EB", accent: "#627133", font: "dm-sans" },
] as const;

/** Page structure of the public menu; templates not listed use the original grid. */
export type MenuLayout = "classic" | "poster" | "app" | "editorial" | "magazine" | "stories" | "newspaper" | "deck" | "bento";
const LAYOUTS: Record<string, MenuLayout> = { cartaz: "poster", app: "app", carta: "editorial", revista: "magazine", historias: "stories", jornal: "newspaper", cartas: "deck", mosaico: "bento" };
export const layoutOf = (template?: string | null): MenuLayout => LAYOUTS[template ?? ""] ?? "classic";
export const LAYOUT_LABEL: Record<MenuLayout, { pt: string; en: string }> = {
  classic: { pt: "Grelha", en: "Grid" }, poster: { pt: "Cartaz", en: "Poster" }, app: { pt: "Lista app", en: "App list" },
  editorial: { pt: "Só texto", en: "Text only" }, magazine: { pt: "Fotos grandes", en: "Big photos" },
  stories: { pt: "Histórias", en: "Stories" }, newspaper: { pt: "Jornal", en: "Newspaper" },
  deck: { pt: "Cartas", en: "Deck" }, bento: { pt: "Mosaico", en: "Bento" },
};

export const WEEKDAYS = { pt: ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"], en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] };

export function labelOf(list: readonly { id: string; pt: string; en: string }[], id: string, lang: MenuLang) {
  const x = list.find((y) => y.id === id) as Record<string, string> | undefined;
  return x?.[lang] ?? x?.["en"] ?? id;
}

export const REST_TAB = "__rest";

/** Tabs for tab-style menus: a category without a name gets no tab of its own. Alone it shows
 *  without tabs; next to other tabs its products sit under one shared `rest` tab. */
export function categoryTabs<T extends { id: string }>(cats: T[], titleOf: (c: T) => string, labels: { featured?: string; rest: string }) {
  const unnamed = cats.filter((c) => !titleOf(c).trim());
  const tabs = [
    ...(labels.featured ? [{ id: "__top", label: labels.featured }] : []),
    ...cats.filter((c) => titleOf(c).trim()).map((c) => ({ id: c.id, label: titleOf(c) })),
  ];
  if (unnamed.length && tabs.length) tabs.push({ id: REST_TAB, label: labels.rest });
  return { tabs, unnamed };
}

/** A venue text in the visitor's language (translations are made automatically, see menu-langs). */
export function tr(base: string | null | undefined, i18n: unknown, lang: MenuLang): string {
  return translatedText(base, i18n, lang);
}

const PRICE_LOCALE: Record<MenuLang, string> = { pt: "pt-PT", en: "en-IE", es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT" };

export function formatPrice(n: number | string | null | undefined, lang: MenuLang = "pt") {
  if (n === null || n === undefined || n === "") return "";
  return new Intl.NumberFormat(PRICE_LOCALE[lang], { style: "currency", currency: "EUR" }).format(Number(n));
}

export function formatDate(d: string | Date, lang: Lang = "pt") {
  return new Intl.DateTimeFormat(lang === "pt" ? "pt-PT" : "en-GB", { dateStyle: "medium", timeZone: "Europe/Lisbon" }).format(new Date(d));
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

/** Lisbon wall-clock: weekday (0=Sun) and minutes since midnight. */
export function lisbonNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(date);
  const wd = parts.find((p) => p.type === "weekday")?.value ?? "Sun";
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return { day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(wd), minutes: h * 60 + m };
}

function toMin(t: string) {
  const [h = 0, m = 0] = t.split(":").map(Number);
  return h * 60 + m;
}

/** Whether a menu is active now according to its schedule (Europe/Lisbon). Overnight ranges supported. */
export function isMenuActive(
  menu: { schedule_days: number[]; schedule_start: string | null; schedule_end: string | null },
  date = new Date(),
) {
  const { day, minutes } = lisbonNow(date);
  if (!menu.schedule_start || !menu.schedule_end) return menu.schedule_days.includes(day);
  const s = toMin(menu.schedule_start);
  const e = toMin(menu.schedule_end);
  if (s <= e) return menu.schedule_days.includes(day) && minutes >= s && minutes < e;
  // overnight: started yesterday or today
  if (minutes >= s) return menu.schedule_days.includes(day);
  return menu.schedule_days.includes((day + 6) % 7) && minutes < e;
}

export function getSessionId() {
  let id = sessionStorage.getItem("mt-sid");
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem("mt-sid", id);
  }
  return id;
}

export function getRaterId() {
  let id = localStorage.getItem("mt-rater");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("mt-rater", id);
  }
  return id;
}

type EventType =
  | "menu_view" | "dish_view" | "category_view" | "search" | "rec_impression" | "rec_click"
  | "language_change" | "call_click" | "instagram_click" | "reviews_click";

export function track(restaurantId: string, event_type: EventType, extra: { dish_id?: string; category_id?: string; lang?: string; query?: string; source?: string } = {}) {
  try {
    supabase
      .from("analytics_events")
      .insert({ restaurant_id: restaurantId, event_type, session_id: getSessionId(), ...(extra.dish_id ? { dish_id: extra.dish_id } : {}), ...(extra.category_id && extra.category_id !== "__daily" ? { category_id: extra.category_id } : {}), ...(extra.lang ? { lang: extra.lang } : {}), ...(extra.source ? { source: extra.source } : {}), query: extra.query?.slice(0, 80) ?? null })
      .then(
        ({ error }) => {
          if (error) console.error("analytics track failed:", error.message);
        },
        () => {
          /* analytics must never break the menu */
        },
      );
  } catch {
    /* analytics must never break the menu */
  }
}

/** Upload to private bucket and return a long-lived signed URL usable on the public menu. */
export async function uploadImage(restaurantId: string, file: File) {
  if (file.size > 5 * 1024 * 1024) throw new Error("max 5MB");
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${restaurantId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("menu-images").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  const { data, error: e2 } = await supabase.storage.from("menu-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
  if (e2 || !data) throw e2 ?? new Error("url");
  return data.signedUrl;
}
