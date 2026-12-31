export type Plan = { priceId: string; productId: string; cents: number; name: string; reservations: boolean; takeaway: boolean };
/** Current monthly digital licences. Default cents are overridden by admin-edited plan_prices rows. */
export const PLANS: Plan[] = [
  { priceId: 'menutap_monthly', productId: 'menutap_base', cents: 900, name: 'Menu', reservations: false, takeaway: false },
  { priceId: 'crumb_takeaway_monthly', productId: 'crumb_takeaway', cents: 1200, name: 'Take Away', reservations: false, takeaway: true },
  { priceId: 'menutap_reservas_monthly', productId: 'menutap_reservas', cents: 1800, name: 'Restaurante', reservations: true, takeaway: true },
];
/** Retired tiers kept only so existing subscriptions still show a plan name. */
const LEGACY_PLANS: Plan[] = [
  { priceId: 'menutap_6_monthly', productId: 'menutap_6', cents: 1790, name: 'Pro', reservations: false, takeaway: false },
  { priceId: 'menutap_9_monthly', productId: 'menutap_9', cents: 2490, name: 'Business', reservations: false, takeaway: false },
  { priceId: 'menutap_16_monthly', productId: 'menutap_16', cents: 3990, name: 'Enterprise', reservations: false, takeaway: false },
];
export const MONTHLY_PRICE_ID = PLANS[0]?.priceId ?? "menutap_monthly";
export const BILLING_QUANTITY = 1;
export const MIN_PLAN_CENTS = 100;
export const MAX_PLAN_CENTS = 100000;
export function planByPrice(priceId: string | null | undefined) { return [...PLANS, ...LEGACY_PLANS].find(p => p.priceId === priceId); }
export function withPrices(overrides: { price_id: string; cents: number }[] | null | undefined): Plan[] {
  return PLANS.map(p => ({ ...p, cents: overrides?.find(o => o.price_id === p.priceId)?.cents ?? p.cents }));
}
export function validPlanCents(cents: number) { return Number.isInteger(cents) && cents >= MIN_PLAN_CENTS && cents <= MAX_PLAN_CENTS; }
export function hasPaidAccess(status: string, end: string | null, now = Date.now()) {
  return ['active', 'trialing', 'past_due', 'canceled'].includes(status) && (end ? Date.parse(end) > now : status !== 'canceled');
}
export function paymentEnvironment(token: string | undefined): 'sandbox' | 'live' | null {
  if (token?.startsWith('test_')) return 'sandbox';
  if (token?.startsWith('live_')) return 'live';
  return null;
}
/** Subscribing to the reservations plan switches online booking on for the owner's restaurants. */
export function shouldEnableOnlineBooking(priceId: string | undefined, status: string) {
  return priceId === 'menutap_reservas_monthly' && ['active', 'trialing'].includes(status);
}

export type VenuePlan = "menu" | "takeaway" | "restaurant" | null;
/** Expired owners retain menu editing; premium operations require the purchased tier. */
export function planFeature(plan: VenuePlan, feature: string) {
  if (["reservations", "room_edit", "team", "table", "booking"].includes(feature)) return plan === "restaurant";
  if (["orders", "takeaway"].includes(feature)) return plan === "takeaway" || plan === "restaurant";
  return true;
}
export function planSummary(plan: Plan, lang: string) {
  return lang === "pt"
    ? plan.reservations ? "Tudo do Take Away + reservas, mesas, salas, pedidos por mesa e equipa" : plan.takeaway ? "Tudo do Menu + pedidos take-away e emails aos clientes" : "Menu digital, Análise e Menu Intelligence"
    : plan.reservations ? "Everything in Take Away + bookings, tables, rooms, table orders and team" : plan.takeaway ? "Everything in Menu + take-away orders and customer emails" : "Digital menu, Analytics and Menu Intelligence";
}
export function planWidget(plan: VenuePlan, id: string) {
  return planFeature(plan, ["occupancy", "reservations", "people", "peak", "floor", "summary", "curve", "arrivals", "freeing"].includes(id) ? "reservations" : id === "orders" ? "orders" : "menus");
}

export function planFeatures(plan: Plan, lang: string) {
  const base = lang === "pt" ? ["Menu digital e personalização completa", "Menus, categorias e produtos ilimitados", "Menu em seis idiomas", "Alergénios e etiquetas alimentares", "Análise e Menu Intelligence"] : ["Digital menu and full customisation", "Unlimited menus, categories and items", "Menu in six languages", "Allergens and dietary labels", "Analytics and Menu Intelligence"];
  const pickup = lang === "pt" ? ["Pedidos take-away e acompanhamento do estado", "Emails aos clientes com a marca do espaço"] : ["Take-away orders and status tracking", "Customer emails branded as your venue"];
  const room = lang === "pt" ? ["Reservas online e manuais", "Emails de confirmação de reserva", "Gestão de mesas e salas", "Pedidos por mesa", "Equipa com permissões"] : ["Online and manual bookings", "Booking confirmation emails", "Table and room management", "Table orders", "Team with permissions"];
  return [...base, ...(plan.takeaway ? pickup : []), ...(plan.reservations ? room : [])];
}
