import { hasPaidAccess } from './billing-rules';

/** The register filter and checkmark both represent unexpired live active subscriptions. */
export function isActiveRegisterSubscription(s: { environment: string; status: string; current_period_end: string | null }, now = Date.now()) {
 return s.environment === 'live' && s.status === 'active' && hasPaidAccess(s.status, s.current_period_end, now);
}

export type PaidTransaction = { id: string; status: string; subscription_id?: string | null; currency_code: string; details?: { totals?: { grand_total?: string } } };
/** Sum provider-confirmed subscription payments, never estimates or test checkouts. */
export function subscriptionRevenue(transactions: PaidTransaction[], subscriptionIds: Set<string>) {
 const seen = new Set<string>(); let cents = 0;
 for (const t of transactions) {
  if (seen.has(t.id) || t.status !== 'completed' || !t.subscription_id || !subscriptionIds.has(t.subscription_id) || t.currency_code !== 'EUR') continue;
  const amount = Number(t.details?.totals?.grand_total);
  if (!Number.isSafeInteger(amount) || amount < 0) continue;
  seen.add(t.id); cents += amount;
 }
 return cents;
}
export const validDeviceCount = (n: number) => Number.isSafeInteger(n) && n >= 0;
export const missingTableIds = (tables: { id: string; active: boolean }[], links: { table_id: string | null }[]) => {
 const have = new Set(links.map(l => l.table_id));
 return tables.filter(t => t.active && !have.has(t.id)).map(t => t.id);
};
/** Equal account-revenue allocation, distributing spare cents deterministically. */
export function allocateRevenue(cents: number, venueIds: string[]): Record<string, number> {
 const ids = [...new Set(venueIds)].sort();
 if (!ids.length) return {};
 const base = Math.floor(cents / ids.length); const remainder = cents % ids.length;
 return Object.fromEntries(ids.map((id,i) => [id, base + (i < remainder ? 1 : 0)]));
}
