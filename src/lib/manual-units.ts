import type { OrderRow } from "./insights";

export type ManualUnitEntry = { id: string; dish_id: string; qty: number; sold_at: string; dish: { name: string } | null };
export const MANUAL_QTY_MAX = 10000;

/** Hand-recorded units read as order lines for item statistics; `manual` keeps them out of order counts and revenue. */
export function manualOrderRows(entries: ManualUnitEntry[]): OrderRow[] {
  return entries.filter((e) => Number.isInteger(e.qty) && e.qty > 0).map((e) => ({ created_at: e.sold_at, status: "manual", total: 0, manual: true, items: [{ dish_id: e.dish_id, name: e.dish?.name ?? "—", price: 0, qty: e.qty, note: "" }] }));
}

/** Today is recorded at the current instant; an earlier day at its local midday, so it stays on that day in venue time. */
export function manualSoldAt(day: string, now = new Date()) {
  const local = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day >= local(now)) return now.toISOString();
  return new Date(`${day}T12:00:00`).toISOString();
}
