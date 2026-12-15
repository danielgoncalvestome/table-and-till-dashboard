export type HoursEntry = { days: number[]; open: string; close: string };
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const DAY_NAMES: Record<'pt' | 'en' | 'es' | 'fr' | 'de' | 'it', string[]> = {
  es: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
  fr: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
  de: ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'],
  it: ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'],
 pt: ['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'],
 en: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],
};
export function normalizeHoursEntries(value: unknown): HoursEntry[] {
 const list = Array.isArray(value) ? value : value && typeof value === 'object' && Array.isArray((value as { entries?: unknown }).entries) ? (value as { entries: unknown[] }).entries : [];
 const out: HoursEntry[] = [];
 for (const item of list) {
  if (!item || typeof item !== 'object') continue;
  const { days, open, close } = item as Record<string, unknown>;
  if (!Array.isArray(days)) continue;
  const clean = [...new Set(days.filter(d => typeof d === 'number' && Number.isInteger(d) && d >= 1 && d <= 7) as number[])].sort((a, b) => a - b);
  if (!clean.length || !TIME.test(String(open)) || !TIME.test(String(close))) continue;
  out.push({ days: clean, open: String(open), close: String(close) });
 }
 return out;
}
export function formatHoursEntry(entry: HoursEntry, dayNames: string[]) {
 return `${entry.days.map(d => dayNames[d - 1]).join(', ')}: ${entry.open}–${entry.close}`;
}

export type DaySchedule = { closed: boolean; open: string; close: string };
export type HolidayMode = 'closed' | 'normal' | 'custom';
export type HolidayHours = { mode: HolidayMode; open: string; close: string };
export type WeekSchedule = { days: DaySchedule[]; holidays: HolidayHours };

export function emptyWeek(): WeekSchedule {
 return { days: Array.from({ length: 7 }, () => ({ closed: true, open: '', close: '' })), holidays: { mode: 'normal', open: '', close: '' } };
}
/** Builds a per-day schedule from stored entries; days without an entry are closed. */
export function weekFromEntries(entries: HoursEntry[], holidays?: unknown): WeekSchedule {
 const w = emptyWeek();
 for (const e of entries) for (const d of e.days) w.days[d - 1] = { closed: false, open: e.open, close: e.close };
 w.holidays = normalizeHolidayHours(holidays);
 return w;
}
/** Groups open days with identical times into entries. Days with incomplete times are skipped. */
export function entriesFromWeek(week: WeekSchedule): HoursEntry[] {
 const out: HoursEntry[] = [];
 week.days.forEach((d, i) => {
  if (d.closed || !TIME.test(d.open) || !TIME.test(d.close)) return;
  const same = out.find(e => e.open === d.open && e.close === d.close);
  if (same) same.days.push(i + 1); else out.push({ days: [i + 1], open: d.open, close: d.close });
 });
 return out;
}
/** Applies quick-picked hours to weekday indexes (0 = Monday) of a week schedule; other days are untouched. */
export function applyDaysToWeek(week: WeekSchedule, indexes: number[], open: string, close: string): WeekSchedule {
 if (!indexes.length || !TIME.test(open) || !TIME.test(close)) return week;
 return { ...week, days: week.days.map((d, i) => (indexes.includes(i) ? { closed: false, open, close } : d)) };
}
export function normalizeHolidayHours(value: unknown): HolidayHours {
 const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
 const mode: HolidayMode = v["mode"] === 'closed' || v["mode"] === 'custom' ? v["mode"] : 'normal';
 const open = TIME.test(String(v["open"])) ? String(v["open"]) : '';
 const close = TIME.test(String(v["close"])) ? String(v["close"]) : '';
 if (mode === 'custom' && (!open || !close)) return { mode: 'normal', open: '', close: '' };
 return { mode, open: mode === 'custom' ? open : '', close: mode === 'custom' ? close : '' };
}
