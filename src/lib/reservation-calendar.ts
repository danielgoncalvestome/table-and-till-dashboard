// Pure helpers for the reservations calendar (conflicts, kinds, snapping, occupancy).
import { BLOCKING } from "./reservations";

export type CalRes = { id: string; table_id: string | null; status: string; source: string; starts_at: string; ends_at: string; party: number };
export type CalTable = { id: string; max_seats: number; seats: number; active: boolean };
export type ResKind = "confirmed" | "pending" | "walkin" | "seated" | "done" | "cancelled";

export const isBlocking = (status: string) => (BLOCKING as string[]).includes(status);

/** Colour family of a reservation block. */
export function resKind(x: { status: string; source: string }): ResKind {
  if (x.status === "cancelled" || x.status === "no_show") return "cancelled";
  if (x.status === "completed") return "done";
  if (x.source === "walk_in") return "walkin";
  if (x.status === "pending") return "pending";
  if (x.status === "seated") return "seated";
  return "confirmed";
}

/** Two time ranges overlap once each is extended by the venue's buffer. */
export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number, bufferMin = 0) {
  const b = bufferMin * 60000;
  return aStart < bEnd + b && aEnd + b > bStart;
}

/** Per reservation: overlaps another active booking on the same table, or party exceeds the table's max seats. */
export function findConflicts(res: CalRes[], tables: CalTable[], bufferMin: number) {
  const out = new Map<string, { overlap: boolean; capacity: boolean }>();
  const live = res.filter((x) => isBlocking(x.status));
  for (const x of live) {
    const t = tables.find((t) => t.id === x.table_id);
    const capacity = !!t && x.party > t.max_seats;
    const overlap = !!x.table_id && live.some((y) => y.id !== x.id && y.table_id === x.table_id && overlaps(Date.parse(x.starts_at), Date.parse(x.ends_at), Date.parse(y.starts_at), Date.parse(y.ends_at), bufferMin));
    if (capacity || overlap) out.set(x.id, { overlap, capacity });
  }
  return out;
}

/** Checks a proposed move before sending it; returns a reason or null. */
export function moveProblem(res: CalRes[], tables: CalTable[], id: string, tableId: string | null, start: number, end: number, bufferMin: number): "table_busy" | "capacity" | null {
  const me = res.find((x) => x.id === id);
  if (!me || !tableId) return null;
  const t = tables.find((t) => t.id === tableId);
  if (t && me.party > t.max_seats) return "capacity";
  if (isBlocking(me.status) && res.some((y) => y.id !== id && y.table_id === tableId && isBlocking(y.status) && overlaps(start, end, Date.parse(y.starts_at), Date.parse(y.ends_at), bufferMin))) return "table_busy";
  return null;
}

export const snapMinutes = (min: number, step = 15) => Math.round(min / step) * step;

/** Guests at the table per 30-minute slot, as a share of active seats; returns slots and the peak. */
export function occupancySlots(res: CalRes[], seats: number, dayStart: number, fromHour: number, toHour: number) {
  const slots: { t: number; pct: number }[] = [];
  for (let m = fromHour * 60; m < toHour * 60; m += 30) {
    const t = dayStart + m * 60000;
    const guests = res.filter((x) => isBlocking(x.status) && Date.parse(x.starts_at) <= t && Date.parse(x.ends_at) > t).reduce((a, x) => a + x.party, 0);
    slots.push({ t, pct: seats ? Math.min(100, Math.round((guests / seats) * 100)) : 0 });
  }
  const peak = slots.reduce((a, s) => (s.pct > a.pct ? s : a), { t: dayStart, pct: 0 });
  return { slots, peak };
}

/** Matches customer name, phone digits or reservation id prefix. */
export function matchesSearch(x: { id: string; name: string; phone: string | null; email: string | null }, q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  const digits = s.replace(/\D/g, "");
  return x.name.toLowerCase().includes(s) || !!x.email?.toLowerCase().includes(s) || (digits.length >= 3 && !!x.phone?.replace(/\D/g, "").includes(digits)) || x.id.toLowerCase().startsWith(s.replace(/^#/, ""));
}

export type DayLoad = "free" | "busy" | "full" | "closed";
/** Mini-calendar colour: closed (outside opening days), full (peak ≥100%), busy (peak ≥80%), else free. openDays uses 1=Mon..7=Sun; empty = always open. */
export function dayLoad(res: CalRes[], seats: number, dayStart: number, fromHour: number, toHour: number, weekday: number, openDays: number[]): DayLoad {
  if (openDays.length && !openDays.includes(weekday)) return "closed";
  const { peak } = occupancySlots(res, seats, dayStart, fromHour, toHour);
  return peak.pct >= 100 ? "full" : peak.pct >= 80 ? "busy" : "free";
}
