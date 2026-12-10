export type CartLine = { dish_id: string; name: string; price: number; qty: number; note: string };
export type OrderOptions = { statuses: boolean; sound: boolean; notes: boolean; bill: boolean };
export const ORDER_STATUSES = ["new", "preparing", "ready", "delivered", "cancelled"] as const;
/** How many of each dish were ordered: quantities add up across orders, and cancelled orders do not count. */
export function dishOrderCounts(orders: { status: string; items: unknown }[]) {
  const counts = new Map<string, number>();
  for (const order of orders) {
    if (order.status === "cancelled" || !Array.isArray(order.items)) continue;
    for (const line of order.items as Partial<CartLine>[]) if (line?.dish_id) counts.set(line.dish_id, (counts.get(line.dish_id) ?? 0) + (Number(line.qty) || 0));
  }
  return counts;
}
/** Only outstanding, uncleared table orders need the room's attention dot. */
export function tablesWithUndeliveredOrders(orders: { table_id: string | null; status: string; cleared: boolean }[]) {
  return new Set(orders.filter((order) => order.table_id && !order.cleared && ["new", "preparing", "ready"].includes(order.status)).map((order) => order.table_id));
}
export const ORDER_STATUS_LABEL = {
  pt: { new: "Novo", preparing: "Em preparação", ready: "Pronto", delivered: "Entregue", cancelled: "Cancelado" },
  en: { new: "New", preparing: "Preparing", ready: "Ready", delivered: "Delivered", cancelled: "Cancelled" },
};
export function orderOptions(v: unknown): OrderOptions {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const b = (k: string) => o[k] !== false;
  return { statuses: b("statuses"), sound: b("sound"), notes: b("notes"), bill: b("bill") };
}
export function cartTotal(lines: { price: number; qty: number }[]) {
  return Math.round(lines.reduce((a, l) => a + l.price * l.qty, 0) * 100) / 100;
}
/** Presence of a table parameter always excludes take-away, including invalid/empty tokens. */
export function canUseTakeaway(search: string, enabled: boolean) {
  return enabled && !new URLSearchParams(search).has("t");
}
/** Add and cart buttons: always on a table link, and on the general menu link only while take-away is on. */
export function showsOrdering(search: string, takeawayEnabled: boolean) {
  return new URLSearchParams(search).has("t") || takeawayEnabled;
}
export type OrderSource = "all" | "table" | "takeaway";
export function matchesOrderSource(order: { order_type: string }, source: OrderSource) {
  return source === "all" || order.order_type === source;
}
export function orderGroupKey(order: { id: string; table_id: string | null; order_type: string }) {
  return order.order_type === "takeaway" ? `takeaway:${order.id}` : order.table_id ?? "none";
}
/** Warn admin when the active table count no longer matches the submitted plan or the devices sent. */
export type DeviceWarning = { kind: "plan_changed" | "device_mismatch"; text: string };
export function deviceWarningItems(activeTables: number, submitted: number | null | undefined, devices: number): DeviceWarning[] {
  const w: DeviceWarning[] = [];
  if (submitted != null && submitted !== activeTables) w.push({ kind: "plan_changed", text: `A planta mudou: ${activeTables} mesas ativas, ${submitted} na última submissão.` });
  if (devices !== activeTables) w.push({ kind: "device_mismatch", text: "Dispositivos em falta" });
  return w;
}
export function deviceWarnings(activeTables: number, submitted: number | null | undefined, devices: number) {
  return deviceWarningItems(activeTables, submitted, devices).map((w) => w.text);
}
