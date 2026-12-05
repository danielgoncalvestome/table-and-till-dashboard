/** Pure calculations behind the dashboard's menu statistics widgets. */
const DAY = 864e5;
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" });
/** Calendar day (YYYY-MM-DD) in the venue's timezone. */
export const lisbonDay = (at: string | number | Date) => dayFormat.format(new Date(at));

/** Menu visits per day for the last `days` days, with the total of the period just before it when the fetched history covers it. */
export function dailyViews(events: { event_type: string; created_at: string }[], days: number, now = Date.now(), history = 30) {
  const counts = new Map<string, number>();
  for (const e of events) if (e.event_type === "menu_view") { const day = lisbonDay(e.created_at); counts.set(day, (counts.get(day) ?? 0) + 1); }
  const window = (offset: number) => Array.from({ length: days }, (_, i) => lisbonDay(now - (offset + days - 1 - i) * DAY)).map((date) => ({ date, views: counts.get(date) ?? 0 }));
  const current = window(0);
  const sum = (rows: { views: number }[]) => rows.reduce((total, row) => total + row.views, 0);
  return { days: current, total: sum(current), previous: days * 2 <= history ? sum(window(days)) : null };
}

/** Change against the previous period, in whole percent; null when there is nothing to compare with. */
export function trendPct(total: number, previous: number | null) {
  return previous ? Math.round(((total - previous) / previous) * 100) : null;
}

/** Index of the busiest slot, or null when every slot is empty. */
export function peakIndex(values: number[]) {
  const max = Math.max(0, ...values);
  return max > 0 ? values.indexOf(max) : null;
}

/** Largest groups with their share of the whole; everything past `limit` is folded into "other". */
export function shares(entries: [string, number][], limit = 4) {
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  if (!total) return [];
  const sorted = [...entries].sort((a, b) => b[1] - a[1]);
  const rest = sorted.slice(limit).reduce((sum, [, count]) => sum + count, 0);
  return [...sorted.slice(0, limit), ...(rest ? [["other", rest] as [string, number]] : [])].map(([key, count]) => ({ key, count, pct: Math.round((count / total) * 100) }));
}

/** Overall rating across dishes, weighted by how many ratings each dish has. */
export function ratingOverview(rows: { avg_stars: number; total: number }[]) {
  const total = rows.reduce((sum, row) => sum + Number(row.total), 0);
  return { total, avg: total ? rows.reduce((sum, row) => sum + Number(row.avg_stars) * Number(row.total), 0) / total : null };
}
