import type { OrderRow } from "./insights";
import { venueToday } from "./daily-dishes";

export type ManualUnitEntry = { id: string; dish_id: string; qty: number; sold_at: string; dish: { name: string } | null };
export const MANUAL_QTY_MAX = 10000;

/** Hand-recorded units read as order lines for item statistics; `manual` keeps them out of order counts and revenue. */
export function manualOrderRows(entries: ManualUnitEntry[]): OrderRow[] {
  return entries.filter((e) => Number.isInteger(e.qty) && e.qty > 0).map((e) => ({ created_at: e.sold_at, status: "manual", total: 0, manual: true, items: [{ dish_id: e.dish_id, name: e.dish?.name ?? "—", price: 0, qty: e.qty, note: "" }] }));
}

/** Resolve an earlier day's midday in venue time, independent of the staff device's timezone. */
export function manualSoldAt(day: string, now = new Date(), timezone = "Europe/Lisbon") {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day >= venueToday(timezone, now)) return now.toISOString();
  const [y, m, d] = day.split("-").map(Number);
  const midday = Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1, 12);
  let at = midday;
  const format = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  for (let i = 0; i < 3; i++) {
    const p = Object.fromEntries(format.formatToParts(at).map(x => [x.type, x.value]));
    at += midday - Date.UTC(Number(p["year"]), Number(p["month"]) - 1, Number(p["day"]), Number(p["hour"]), Number(p["minute"]), Number(p["second"]));
  }
  return new Date(at).toISOString();
}
