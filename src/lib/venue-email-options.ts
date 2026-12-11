// Which notifications a venue receives by email, and at which address. Stored beside the in-app
// notification flags in venue_notification_preferences.options; pure so the server and settings agree.
import { validEmailAddress } from "./email-design";

export const VENUE_EMAIL_SECTIONS = {
  reservations: ["email_reservation_pending", "email_reservation_confirmed"],
  orders: ["email_takeaway_orders", "email_table_orders"],
  messages: ["email_support", "email_notices"],
} as const;
export type VenueEmailSection = keyof typeof VENUE_EMAIL_SECTIONS;
export type VenueEmailEvent = typeof VENUE_EMAIL_SECTIONS[VenueEmailSection][number];
export const VENUE_EMAIL_EVENTS: VenueEmailEvent[] = Object.values(VENUE_EMAIL_SECTIONS).flat();
/** Messages addressed to the venue itself start on; activity emails are the venue's choice. */
const DEFAULT_ON: readonly VenueEmailEvent[] = ["email_support", "email_notices"];
export const VENUE_EMAIL_ADDRESS_KEY = "email_to";

const record = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function venueEmailEnabled(options: unknown, key: VenueEmailEvent): boolean {
  const value = record(options)[key];
  return typeof value === "boolean" ? value : DEFAULT_ON.includes(key);
}
/** The venue's own choice of address, or empty when it has none. */
export function venueEmailChoice(options: unknown): string {
  const value = record(options)[VENUE_EMAIL_ADDRESS_KEY];
  return typeof value === "string" && validEmailAddress(value) ? value.trim() : "";
}
/** Where the venue's notifications go: its chosen address, else the venue's contact email. */
export function venueEmailAddress(options: unknown, contact: string | null | undefined): string | null {
  return venueEmailChoice(options) || (validEmailAddress(contact) ? contact.trim() : null);
}

export const VENUE_EMAIL_COPY = {
  pt: {
    title: "Notificações por email", description: "Avisos enviados para o email do espaço",
    address: "Enviar para", addressHint: (contact: string) => contact ? `Sem endereço próprio, usamos o email do espaço: ${contact}.` : "Indique um endereço, ou preencha o email em Espaço.",
    noAddress: "Ainda não há um endereço para onde enviar.", invalid: "Verifique o endereço de email.",
    reservations: "Reservas", orders: "Pedidos", messages: "Mensagens",
    email_reservation_pending: "Pedidos de reserva por confirmar", email_reservation_confirmed: "Novas reservas online",
    email_takeaway_orders: "Novos pedidos take-away", email_table_orders: "Novos pedidos das mesas",
    email_support: "Respostas da equipa de apoio", email_notices: "Avisos da Crumb",
    hints: { email_reservation_pending: "Quando um cliente pede uma reserva que precisa da sua confirmação", email_reservation_confirmed: "Quando uma reserva online fica confirmada automaticamente", email_takeaway_orders: "Quando um cliente envia um pedido para recolha", email_table_orders: "Quando uma mesa envia um pedido", email_support: "Quando a equipa de apoio responde à sua conversa", email_notices: "Avisos de serviço enviados pela equipa da Crumb" },
    test: "Enviar teste", testing: "A enviar…", testSent: (to: string) => `Teste enviado para ${to}`, testFailed: "Não foi possível enviar o teste.",
    saved: "Guardado", saving: "A guardar…", saveError: "Não foi possível guardar. Tente novamente.", loading: "A carregar…",
  },
  en: {
    title: "Email notifications", description: "Notices sent to the venue's email",
    address: "Send to", addressHint: (contact: string) => contact ? `With no address of its own, we use the venue's email: ${contact}.` : "Enter an address, or fill in the email under Venue.",
    noAddress: "There is no address to send to yet.", invalid: "Check the email address.",
    reservations: "Bookings", orders: "Orders", messages: "Messages",
    email_reservation_pending: "Booking requests awaiting confirmation", email_reservation_confirmed: "New online bookings",
    email_takeaway_orders: "New take-away orders", email_table_orders: "New table orders",
    email_support: "Replies from the support team", email_notices: "Notices from Crumb",
    hints: { email_reservation_pending: "When a guest requests a booking that needs your confirmation", email_reservation_confirmed: "When an online booking is confirmed automatically", email_takeaway_orders: "When a customer sends a pickup order", email_table_orders: "When a table sends an order", email_support: "When the support team replies to your conversation", email_notices: "Service notices sent by the Crumb team" },
    test: "Send test", testing: "Sending…", testSent: (to: string) => `Test sent to ${to}`, testFailed: "Could not send the test.",
    saved: "Saved", saving: "Saving…", saveError: "Could not save. Please try again.", loading: "Loading…",
  },
} as const;
