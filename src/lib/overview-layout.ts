export const SECTION_IDS = [
  "occupancy",
  "reservations",
  "people",
  "clock",
  "peak",
  "floor",
  "orders",
  "alerts",
  "summary",
  "curve",
  "intelligence",
  "popular",
  "allergens",
  "availability",
  "menu",
  "dishes",
  "daily",
  "menuOverview",
  "menuViews",
  "menuHours",
  "menuTop",
  "menuAudience",
  "menuRatings",
  "arrivals",
  "freeing",
] as const;
export type SectionId = (typeof SECTION_IDS)[number];
export type LayoutItem = {
  id: SectionId;
  x: number;
  y: number;
  w: number;
  h: number;
  hidden: boolean;
  /** Whether the card shows its theme background; omitted means the widget default. */
  framed?: boolean;
};
/** Indicator capsules render without a card background unless the user turns it on. */
export const KPI_WIDGETS: readonly SectionId[] = ["occupancy", "reservations", "people", "clock", "peak"];
export const isFramed = (item: Pick<LayoutItem, "id" | "framed">) =>
  item.framed ?? !KPI_WIDGETS.includes(item.id);
export const OVERVIEW_COLUMNS = 12;
export const OVERVIEW_ROWS = 8;
export const WIDGET_MIN_SIZE: Record<SectionId, { w: number; h: number }> = {
  occupancy: { w: 2, h: 1 }, reservations: { w: 2, h: 1 },
  people: { w: 3, h: 1 }, clock: { w: 2, h: 1 }, peak: { w: 3, h: 1 },
  floor: { w: 4, h: 3 }, orders: { w: 3, h: 2 }, alerts: { w: 3, h: 2 },
  summary: { w: 4, h: 2 }, curve: { w: 4, h: 2 },
  intelligence: { w: 3, h: 2 }, popular: { w: 3, h: 2 },
  allergens: { w: 3, h: 2 }, availability: { w: 3, h: 2 },
  menu: { w: 3, h: 3 }, dishes: { w: 4, h: 3 }, daily: { w: 3, h: 2 },
  menuOverview: { w: 4, h: 3 }, menuViews: { w: 3, h: 2 }, menuHours: { w: 3, h: 2 }, menuTop: { w: 3, h: 2 }, menuAudience: { w: 3, h: 2 }, menuRatings: { w: 3, h: 2 },
  arrivals: { w: 3, h: 2 }, freeing: { w: 3, h: 2 },
};
export function addWidgetToLayout(items: LayoutItem[], id: SectionId, position = { x: 0, y: 0 }): LayoutItem[] | null {
  const source = items.find((item) => item.id === id);
  if (!source || !source.hidden) return items;
  return fitLayout([
    { ...source, ...WIDGET_MIN_SIZE[id], ...position, hidden: false },
    ...items.filter((item) => item.id !== id),
  ]);
}
export const WIDGET_TITLES: Record<SectionId, string> = {
  occupancy: "Ocupação",
  reservations: "Reservas",
  people: "Pessoas",
  clock: "Agora",
  peak: "Pico previsto",
  floor: "Sala",
  orders: "Pedidos",
  alerts: "Notificações",
  summary: "Resumo do dia",
  curve: "Ocupação (hoje)",
  intelligence: "Menu Intelligence",
  popular: "Produtos mais pedidos",
  allergens: "Alergénios",
  availability: "Disponibilidade",
  menu: "Controlo do menu",
  dishes: "Pratos",
  daily: "Especiais do dia",
  menuOverview: "Resumo do menu",
  menuViews: "Visitas ao menu",
  menuHours: "Horas de maior procura",
  menuTop: "Mais vistos",
  menuAudience: "Visitantes",
  menuRatings: "Avaliações",
  arrivals: "Próximas chegadas",
  freeing: "Livres em breve",
};
const item = (
  id: SectionId,
  x: number,
  y: number,
  w: number,
  h: number,
  hidden = false,
): LayoutItem => ({ id, x, y, w, h, hidden });
export const DEFAULT_LAYOUT: LayoutItem[] = [
  item("occupancy", 0, 0, 2, 1),
  item("reservations", 2, 0, 2, 1),
  item("people", 4, 0, 2, 1),
  item("clock", 6, 0, 2, 1),
  item("peak", 8, 0, 4, 1),
  item("floor", 0, 1, 6, 5),
  item("orders", 6, 1, 3, 5),
  item("alerts", 9, 1, 3, 5),
  item("summary", 0, 6, 6, 2),
  item("curve", 6, 6, 6, 2),
  ...(
    ["intelligence", "popular", "allergens", "availability", "menu", "dishes", "daily", "menuOverview", "menuViews", "menuHours", "menuTop", "menuAudience", "menuRatings", "arrivals", "freeing"] as const
  ).map((id) => item(id, 0, 0, 3, 3, true)),
];
const clamp = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.min(max, Math.max(min, Math.round(v)))
    : fallback;
export function overlaps(a: LayoutItem, b: LayoutItem) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
/** Keep placements when possible; fill the nearest available cells without overflow. */
export function fitLayout(items: LayoutItem[]): LayoutItem[] | null {
  if (
    items.filter((x) => !x.hidden).reduce((area, x) => area + x.w * x.h, 0) >
    OVERVIEW_COLUMNS * OVERVIEW_ROWS
  )
    return null;
  const placed: LayoutItem[] = [];
  for (const source of items.filter((x) => !x.hidden)) {
    let target: LayoutItem | undefined;
    const positions = [
      { x: source.x, y: source.y },
      ...Array.from({ length: OVERVIEW_ROWS }, (_, y) =>
        Array.from({ length: OVERVIEW_COLUMNS }, (_, x) => ({ x, y })),
      ).flat(),
    ];
    for (const pos of positions) {
      const candidate = { ...source, ...pos };
      if (
        candidate.x >= 0 &&
        candidate.y >= 0 &&
        candidate.x + candidate.w <= OVERVIEW_COLUMNS &&
        candidate.y + candidate.h <= OVERVIEW_ROWS &&
        !placed.some((p) => overlaps(p, candidate))
      ) {
        target = candidate;
        break;
      }
    }
    if (!target) return packLayout(items);
    placed.push(target);
  }
  return items.map((x) => placed.find((p) => p.id === x.id) ?? x);
}
function packLayout(items: LayoutItem[]): LayoutItem[] | null {
  const ordered = items.filter((x) => !x.hidden).sort((a, b) => b.w * b.h - a.w * a.h);
  const placed: LayoutItem[] = [];
  let attempts = 0;
  function place(index: number): boolean {
    const source = ordered[index];
    if (!source) return true;
    const cells = Array.from({ length: OVERVIEW_ROWS - source.h + 1 }, (_, y) =>
      Array.from({ length: OVERVIEW_COLUMNS - source.w + 1 }, (_, x) => ({ x, y })),
    )
      .flat()
      .sort(
        (a, b) =>
          Math.abs(a.x - source.x) +
          Math.abs(a.y - source.y) -
          Math.abs(b.x - source.x) -
          Math.abs(b.y - source.y),
      );
    for (const cell of cells) {
      if (++attempts > 40000) return false;
      const candidate = { ...source, ...cell };
      if (placed.some((p) => overlaps(p, candidate))) continue;
      placed.push(candidate);
      if (place(index + 1)) return true;
      placed.pop();
    }
    return false;
  }
  if (!place(0)) return null;
  return items.map((x) => placed.find((p) => p.id === x.id) ?? x);
}
export function normalizeLayout(v: unknown): LayoutItem[] {
  if (!Array.isArray(v) || !v.some((x) => x && typeof x === "object" && x.id === "occupancy"))
    return DEFAULT_LAYOUT;
  const out: LayoutItem[] = [];
  for (const x of v) {
    if (
      !x ||
      typeof x !== "object" ||
      !(SECTION_IDS as readonly string[]).includes(String(x.id)) ||
      out.some((p) => p.id === x.id)
    )
      continue;
    const fallback = DEFAULT_LAYOUT.find((d) => d.id === x.id);
    if (!fallback) continue;
    const w = clamp(x.w, 2, 12, fallback.w),
      h = clamp(x.h, 1, 8, fallback.h);
    out.push({
      id: fallback.id,
      w,
      h,
      x: clamp(x.x, 0, 12 - w, fallback.x),
      y: clamp(x.y, 0, 8 - h, fallback.y),
      hidden: x.hidden === true,
      ...(typeof x.framed === "boolean" ? { framed: x.framed } : {}),
    });
  }
  for (const d of DEFAULT_LAYOUT) if (!out.some((x) => x.id === d.id)) out.push({ ...d });
  return fitLayout(out) ?? DEFAULT_LAYOUT;
}

/** One-time upgrade of layouts saved while Ocupação was 3 columns wide: shrink it to the
 * shared KPI width and close the gap by shifting its row neighbours left. */
export function shrinkLegacyOccupancy(items: LayoutItem[]): LayoutItem[] {
  const occ = items.find((x) => x.id === "occupancy");
  if (!occ || occ.hidden || occ.w !== 3) return items;
  const end = occ.x + occ.w;
  const row = items.filter(
    (x) => !x.hidden && x.id !== "occupancy" && x.h === 1 && x.y === occ.y && x.x >= end,
  );
  const last = row.reduce<LayoutItem | undefined>((a, b) => (!a || b.x > a.x ? b : a), undefined);
  return items.map((x) => {
    if (x.id === "occupancy") return { ...x, w: 2 };
    if (!row.includes(x)) return x;
    const grow = x === last && x.x + x.w === OVERVIEW_COLUMNS ? 1 : 0;
    return { ...x, x: x.x - 1, w: x.w + grow };
  });
}
