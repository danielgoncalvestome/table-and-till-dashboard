/** Daily dishes ("pratos do dia"): a dish with no category, shown on the menu only on the days it was activated. */
import type { Lang } from "./i18n";

/** Stand-in category id for the daily section in selects and on the public menu. */
export const DAILY = "__daily";
export type DailyDay = { dish_id: string; day: string };

export const isDaily = (d: { category_id: string | null }) => d.category_id === null;

/** Calendar day (YYYY-MM-DD) at the venue. */
export function venueToday(timezone: string | null | undefined, now = new Date()): string {
  const fmt = (timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  try { return fmt(timezone || "Europe/Lisbon"); } catch { return fmt("Europe/Lisbon"); }
}

/** Dishes activated for `today`. An activation only counts on its own day, so yesterday's dishes are off again. */
export function activeDailyIds(days: DailyDay[], today: string): Set<string> {
  return new Set(days.filter((d) => d.day === today).map((d) => d.dish_id));
}

/** Most recent day before `today` on which the dish was served, or null. */
export function lastServed(days: DailyDay[], dishId: string, today: string): string | null {
  let last: string | null = null;
  for (const d of days) if (d.dish_id === dishId && d.day < today && (!last || d.day > last)) last = d.day;
  return last;
}

/** Daily dishes not active today, most recently served first; never-served ones last. */
export function dailyHistory<T extends { id: string; category_id: string | null; name: string }>(dishes: T[], days: DailyDay[], today: string) {
  const active = activeDailyIds(days, today);
  return dishes
    .filter((d) => isDaily(d) && !active.has(d.id))
    .map((dish) => ({ dish, last: lastServed(days, dish.id, today), times: days.filter((x) => x.dish_id === dish.id).length }))
    .sort((a, b) => (b.last ?? "").localeCompare(a.last ?? "") || a.dish.name.localeCompare(b.dish.name));
}

/** The venue's own name for the daily section lives in text_styles, on the stand-in category's entry. */
export const DAILY_TITLE_KEY = `category:${DAILY}`;
const styleMap = (v: unknown): Record<string, Record<string, unknown>> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, Record<string, unknown>>) : {});
export function customDailyTitle(textStyles: unknown): string {
  const text = styleMap(textStyles)[DAILY_TITLE_KEY]?.["text"];
  return typeof text === "string" ? text.trim() : "";
}
/** Name shown for the daily section: the venue's own, or the default in the given language. */
export const dailyTitle = (textStyles: unknown, lang: Lang): string => customDailyTitle(textStyles) || DAILY_COPY[lang].category;
/** text_styles with the section renamed; an empty name goes back to the default. */
export function withDailyTitle(textStyles: unknown, name: string) {
  const all = { ...styleMap(textStyles) };
  const { text: _old, ...rest } = all[DAILY_TITLE_KEY] ?? {};
  const text = name.trim().slice(0, 40);
  if (text) all[DAILY_TITLE_KEY] = { ...rest, text };
  else if (Object.keys(rest).length) all[DAILY_TITLE_KEY] = rest;
  else delete all[DAILY_TITLE_KEY];
  return all;
}

/** Daily dishes switched on for the day whose activations are `ids`. */
export function activeDaily<T extends { id: string; category_id: string | null }>(dishes: T[], ids: Iterable<string>): T[] {
  const on = new Set(ids);
  return dishes.filter((d) => isDaily(d) && on.has(d.id));
}
/** Stand-in category row that puts the daily section first on a menu, shaped like a `categories` row. */
/** The default section name in the other menu languages; a name the venue typed is shown as written. */
export const DAILY_TITLES = { en: "Daily specials", es: "Especiales del día", fr: "Suggestions du jour", de: "Tagesempfehlungen", it: "Specialità del giorno" };

export const dailyCategory = (textStyles: unknown, restaurantId: string, menuId: string) =>
  ({ id: DAILY, restaurant_id: restaurantId, menu_id: menuId, name: dailyTitle(textStyles, "pt"), name_i18n: customDailyTitle(textStyles) ? {} : DAILY_TITLES, position: -1, created_at: "" });

export const DAILY_COPY = {
  pt: {
    title: "Especiais do dia", category: "Especiais do dia", today: "Hoje", active: "Ativo hoje", activate: "Ativar hoje", deactivate: "Desativar",
    create: "Novo prato do dia", history: "Histórico", historyTitle: "Histórico de pratos do dia", search: "Procurar prato",
    emptyToday: "Ainda não ativou os pratos de hoje", emptyHint: "Os pratos ativos aparecem no topo do menu, numa secção própria, só durante o dia de hoje.",
    emptyHistory: "Ainda não há pratos do dia guardados.", noMatch: "Nenhum prato encontrado.", lastServed: "Servido pela última vez", never: "Nunca servido", times: "vezes",
    onMenu: "No topo do menu hoje", activeToday: "Ativo hoje", activeTodayHint: "Aparece no topo do menu só durante o dia de hoje.",
    moveTitle: "Passar para pratos do dia?", moveBody: (name: string, cat: string) => `“${name}” sai ${cat ? `de “${cat}”` : "da sua categoria"} e passa para os pratos do dia. Só aparece no menu nos dias em que for ativado.`,
    moveConfirm: "Passar para pratos do dia", all: "Todos", soldOut: "Esgotados", featured: "Destaques", products: "produtos",
    rename: "Mudar o nome da secção", renameHint: "É o nome que os clientes veem no menu. Deixe vazio para voltar a “Especiais do dia”.", collapse: "Recolher secção", expand: "Abrir secção",
    feature: "Destacar", noPhotoBadge: "Sem foto", soldOutBadge: "Esgotado", nothing: "Nenhum produto com este filtro.",
  },
  en: {
    title: "Daily specials", category: "Daily specials", today: "Today", active: "Active today", activate: "Activate today", deactivate: "Deactivate",
    create: "New daily special", history: "History", historyTitle: "Daily specials history", search: "Search dish",
    emptyToday: "Today's specials are not active yet", emptyHint: "Active dishes show at the top of the menu, in their own section, for today only.",
    emptyHistory: "No daily specials saved yet.", noMatch: "No dish found.", lastServed: "Last served", never: "Never served", times: "times",
    onMenu: "At the top of the menu today", activeToday: "Active today", activeTodayHint: "Shows at the top of the menu for today only.",
    moveTitle: "Move to daily specials?", moveBody: (name: string, cat: string) => `“${name}” leaves ${cat ? `“${cat}”` : "its category"} and moves to the daily specials. It only shows on the menu on the days it is activated.`,
    moveConfirm: "Move to daily specials", all: "All", soldOut: "Sold out", featured: "Featured", products: "products",
    rename: "Rename this section", renameHint: "This is the name customers see on the menu. Leave empty to go back to “Daily specials”.", collapse: "Collapse section", expand: "Expand section",
    feature: "Feature", noPhotoBadge: "No photo", soldOutBadge: "Sold out", nothing: "No product matches this filter.",
  },
} as const;
export const dailyCopy = (lang: Lang) => DAILY_COPY[lang];
