/** Custom calendar events: notes the venue pins to a day or a time span, next to its reservations. */
export type CalendarEvent = { id: string; title: string; starts_at: string; ends_at: string; all_day: boolean; note: string | null };
export type EventForm = { title: string; date: string; allDay: boolean; start: string; end: string; note: string };

const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const clock = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

export const blankEvent = (date: string): EventForm => ({ title: "", date, allDay: true, start: "12:00", end: "13:00", note: "" });
export function formOf(e: CalendarEvent): EventForm {
  const s = new Date(e.starts_at), x = new Date(e.ends_at);
  return { title: e.title, date: day(s), allDay: e.all_day, start: e.all_day ? "12:00" : clock(s), end: e.all_day ? "13:00" : clock(x), note: e.note ?? "" };
}

/** What gets saved, or the reason it cannot be: a name is required and a timed event must end after it starts. */
export function eventRow(f: EventForm): { row: Omit<CalendarEvent, "id"> } | { problem: "title" | "date" | "time" } {
  const title = f.title.trim();
  if (!title) return { problem: "title" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) return { problem: "date" };
  const at = (t: string) => new Date(`${f.date}T${t}:00`);
  const start = f.allDay ? at("00:00") : at(f.start), end = f.allDay ? at("23:59") : at(f.end);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return { problem: "time" };
  if (!f.allDay && end <= start) return { problem: "time" };
  return { row: { title: title.slice(0, 120), starts_at: start.toISOString(), ends_at: end.toISOString(), all_day: f.allDay, note: f.note.trim().slice(0, 1000) || null } };
}

/** The events of one calendar day, whole-day ones first, then by start time. */
export function eventsOn<T extends CalendarEvent>(events: readonly T[], date: string): T[] {
  return events.filter((e) => day(new Date(e.starts_at)) === date)
    .sort((a, b) => Number(b.all_day) - Number(a.all_day) || a.starts_at.localeCompare(b.starts_at));
}
export const eventTime = (e: CalendarEvent) => (e.all_day ? "" : `${clock(new Date(e.starts_at))}–${clock(new Date(e.ends_at))}`);
