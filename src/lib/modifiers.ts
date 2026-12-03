export type ModOption = { id: string; name: string; price: number };
export type ModGroup = { id: string; name: string; required: boolean; multi: boolean; min: number; max: number; options: ModOption[]; defaults: string[] };
export type ComboStep = { id: string; name: string; required: boolean; min: number; max: number; items: { dishId: string; extra: number }[] };
export type Combo = { enabled: boolean; basePrice: number; steps: ComboStep[] };

export const uid = () => Math.random().toString(36).slice(2, 10);
const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);

export function newGroup(p: Partial<ModGroup> = {}): ModGroup {
  return { id: uid(), name: "", required: false, multi: false, min: 0, max: 1, options: [], defaults: [], ...p };
}

/** Normalises stored JSON and enforces coherent limits. */
export function sanitizeGroups(raw: unknown): ModGroup[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((g) => g && typeof g === "object").map((g: any) => {
    const options: ModOption[] = (Array.isArray(g.options) ? g.options : []).filter((o: any) => o && typeof o.name === "string" && o.name.trim())
      .map((o: any) => ({ id: String(o.id || uid()), name: o.name.trim(), price: Math.max(0, num(o.price)) }));
    const multi = !!g.multi;
    const required = !!g.required;
    let max = multi ? Math.max(1, Math.round(num(g.max, options.length || 1))) : 1;
    if (options.length) max = Math.min(max, options.length);
    const min = Math.min(max, Math.max(required ? 1 : 0, Math.round(num(g.min, required ? 1 : 0))));
    const defaults = (Array.isArray(g.defaults) ? g.defaults : []).map(String).filter((id: string) => options.some((o) => o.id === id)).slice(0, max);
    return { id: String(g.id || uid()), name: String(g.name ?? "").trim(), required, multi, min, max, options, defaults };
  }).filter((g) => g.name && g.options.length);
}

export function sanitizeCombo(raw: unknown): Combo | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as any;
  const steps: ComboStep[] = (Array.isArray(c.steps) ? c.steps : []).map((s: any) => {
    const items = (Array.isArray(s.items) ? s.items : []).filter((i: any) => i?.dishId).map((i: any) => ({ dishId: String(i.dishId), extra: Math.max(0, num(i.extra)) }));
    const required = !!s.required;
    const max = Math.max(1, Math.min(items.length || 1, Math.round(num(s.max, 1))));
    const min = Math.min(max, Math.max(required ? 1 : 0, Math.round(num(s.min, required ? 1 : 0))));
    return { id: String(s.id || uid()), name: String(s.name ?? "").trim(), required, min, max, items };
  }).filter((s: ComboStep) => s.name && s.items.length);
  if (!c.enabled || !steps.length) return null;
  return { enabled: true, basePrice: Math.max(0, num(c.basePrice)), steps };
}

/** Total = base + every selected option price (respecting each group's max). */
export function priceWith(base: number, groups: ModGroup[], selected: Record<string, string[]>): number {
  let total = base;
  for (const g of groups) {
    const ids = (selected[g.id] ?? []).slice(0, g.multi ? g.max : 1);
    for (const id of ids) total += g.options.find((o) => o.id === id)?.price ?? 0;
  }
  return Math.round(total * 100) / 100;
}

export function toggleSelection(g: ModGroup, current: string[], id: string): string[] {
  if (!g.multi) return current[0] === id && !g.required ? [] : [id];
  if (current.includes(id)) return current.filter((x) => x !== id);
  return current.length >= g.max ? current : [...current, id];
}

const o = (name: string, price = 0) => ({ id: uid(), name, price });
export const MOD_TEMPLATES: { key: string; pt: string; en: string; make: () => ModGroup }[] = [
  { key: "milk", pt: "Tipo de leite", en: "Milk", make: () => newGroup({ name: "Tipo de leite", required: true, min: 1, options: [o("Meio-gordo"), o("Magro"), o("Sem lactose", 0.3), o("Aveia", 0.5), o("Amêndoa", 0.5), o("Soja", 0.4)] }) },
  { key: "coffee", pt: "Extras de café", en: "Coffee extras", make: () => newGroup({ name: "Extras", multi: true, max: 3, options: [o("Shot extra", 0.6), o("Xarope de baunilha", 0.5), o("Xarope de caramelo", 0.5), o("Descafeinado")] }) },
  { key: "egg", pt: "Ponto do ovo", en: "Egg", make: () => newGroup({ name: "Ponto do ovo", required: true, min: 1, options: [o("Mexido"), o("Escalfado"), o("Estrelado")] }) },
  { key: "bread", pt: "Tipo de pão", en: "Bread", make: () => newGroup({ name: "Tipo de pão", required: true, min: 1, options: [o("Brioche"), o("Fermentação lenta"), o("Sem glúten", 0.5)] }) },
  { key: "toppings", pt: "Toppings e extras", en: "Toppings", make: () => newGroup({ name: "Extras", multi: true, max: 4, options: [o("Extra abacate", 2), o("Bacon", 1.5), o("Salmão fumado", 3), o("Queijo creme", 0.5)] }) },
];
