/** One shared list of suggested colours for every colour control of the editor. */
export const DEFAULT_COLOURS = ["#000000", "#ffffff", "#6b7280", "#f6f3ec", "#18352b", "#8fa68e", "#a67c52", "#c9ac5c", "#dc2626", "#ea580c", "#2563eb", "#9333ea"] as const;
export type ColourHistory = Record<string, number>;
type DesignColours = { primary_color?: string; background_color?: string; accent_color?: string; cover_color?: string; text_styles?: unknown };
const HEX = /^#[\da-f]{6}$/i;
const norm = (c: unknown) => (typeof c === "string" && HEX.test(c) ? c.toLowerCase() : null);

/** The design's own colours first (text, background, accent), then every other colour by how often it is used in the design and was picked before, then common colours. */
export function colourSuggestions(design: DesignColours, history: ColourHistory = {}, limit = 12): string[] {
  const out: string[] = [];
  const add = (c: unknown) => { const n = norm(c); if (n && !out.includes(n) && out.length < limit) out.push(n); };
  [design.primary_color, design.background_color, design.accent_color].forEach(add);
  const score = new Map<string, number>();
  const bump = (c: unknown, by: number) => { const n = norm(c); if (n) score.set(n, (score.get(n) ?? 0) + by); };
  bump(design.cover_color, 1);
  for (const style of Object.values((design.text_styles ?? {}) as Record<string, Record<string, unknown> | undefined>)) for (const key of ["color", "background", "borderColor", "addColor"]) bump(style?.[key], 1);
  for (const [c, n] of Object.entries(history)) if (Number.isFinite(n) && n > 0) bump(c, n);
  [...score].sort((a, b) => b[1] - a[1]).forEach(([c]) => add(c));
  DEFAULT_COLOURS.forEach(add);
  return out;
}
export function recordColour(history: ColourHistory, colour: string): ColourHistory {
  const n = norm(colour);
  if (!n) return history;
  const next = Object.entries({ ...history, [n]: (history[n] ?? 0) + 1 }).sort((a, b) => b[1] - a[1]).slice(0, 24);
  return Object.fromEntries(next);
}
