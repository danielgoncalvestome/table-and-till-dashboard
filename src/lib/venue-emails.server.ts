// Server-only: emails from the platform to a venue. Every send reads the stored row, the venue's own
// choices and its stored address; callers never pick the recipient or the content of activity emails.
import { EmailAPIError } from "@lovable.dev/email-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { SITE_URL } from "./customer-email-view";
import { sendTemplateEmail } from "./email-templates/send-email";
import type { VenueNotificationProps } from "./email-templates/venue-notification";
import { venueEmailAddress, venueEmailEnabled, type VenueEmailEvent } from "./venue-email-options";

export type VenueSendOutcome = { sent: boolean; reason?: "disabled" | "no_email" | "not_ready" | "suppressed" | "rate_limited" | "failed"; to?: string };
type Lang = "pt" | "en";
type Venue = { id: string; name: string; email: string | null; default_lang: string | null; timezone: string | null; options: unknown };
const RECENT_MS = 30 * 60 * 1000;
const NOTICE_LIMIT = 300;
const settingsNote = (lang: Lang) => lang === "en" ? "You choose which emails you receive in Settings → Email notifications." : "Escolhe os emails que recebe em Definições → Notificações por email.";
const panel = (path: string) => `${SITE_URL}/dashboard${path}`;
const langOf = (v: Venue): Lang => (v.default_lang === "en" ? "en" : "pt");
const money = (n: number, lang: Lang) => new Intl.NumberFormat(lang === "en" ? "en-GB" : "pt-PT", { style: "currency", currency: "EUR" }).format(n);

async function loadVenues(ids: string[] | null): Promise<Venue[]> {
  let query = supabaseAdmin.from("restaurants").select("id, name, email, default_lang, timezone").limit(NOTICE_LIMIT + 1);
  query = ids ? query.in("id", ids) : query.eq("is_demo", false);
  const { data: venues } = await query;
  if (!venues?.length) return [];
  const { data: prefs } = await supabaseAdmin.from("venue_notification_preferences").select("restaurant_id, options").in("restaurant_id", venues.map((v) => v.id));
  const options = new Map((prefs ?? []).map((p) => [p.restaurant_id, p.options as unknown]));
  return venues.map((v) => ({ ...v, options: options.get(v.id) ?? {} }));
}
const loadVenue = async (id: string) => (await loadVenues([id]))[0] ?? null;

async function deliver(template: string, event: VenueEmailEvent | null, venue: Venue, key: string, data: VenueNotificationProps): Promise<VenueSendOutcome> {
  if (event && !venueEmailEnabled(venue.options, event)) return { sent: false, reason: "disabled" };
  const to = venueEmailAddress(venue.options, venue.email);
  if (!to) return { sent: false, reason: "no_email" };
  try {
    const result = await sendTemplateEmail(template, to, { templateData: { lang: langOf(venue), ...data }, idempotencyKey: key });
    return result.sent ? { sent: true, to } : { sent: false, reason: "suppressed", to };
  } catch (e) {
    console.error(`venue email ${template} failed`, e instanceof Error ? e.message : e);
    return { sent: false, reason: e instanceof EmailAPIError && e.status === 429 ? "rate_limited" : "failed", to };
  }
}

/** A booking a guest just made online: awaiting the venue's confirmation, or confirmed automatically. */
export async function sendVenueReservationNotice(id: string): Promise<VenueSendOutcome> {
  const { data: res } = await supabaseAdmin.from("reservations").select("id, restaurant_id, starts_at, party, name, phone, notes, status, source, created_at").eq("id", id).maybeSingle();
  if (!res || res.source !== "online" || Date.now() - new Date(res.created_at).getTime() > RECENT_MS) return { sent: false, reason: "not_ready" };
  const pending = res.status === "pending";
  if (!pending && res.status !== "confirmed") return { sent: false, reason: "not_ready" };
  const venue = await loadVenue(res.restaurant_id);
  if (!venue) return { sent: false, reason: "not_ready" };
  const lang = langOf(venue), en = lang === "en";
  const when = new Intl.DateTimeFormat(en ? "en-GB" : "pt-PT", { timeZone: venue.timezone || "Europe/Lisbon", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(res.starts_at));
  const heading = pending ? (en ? "New booking request" : "Novo pedido de reserva") : (en ? "New online booking" : "Nova reserva online");
  return deliver("venue-reservation", pending ? "email_reservation_pending" : "email_reservation_confirmed", venue, `venue-reservation-${res.id}`, {
    subject: `${heading} — ${res.name}`, heading,
    intro: pending ? (en ? "This booking is waiting for your confirmation." : "Esta reserva aguarda a sua confirmação.") : (en ? "This booking was confirmed automatically." : "Esta reserva ficou confirmada automaticamente."),
    rows: [
      { label: en ? "Name" : "Nome", value: res.name },
      { label: en ? "When" : "Quando", value: when },
      { label: en ? "Guests" : "Pessoas", value: String(res.party) },
      ...(res.phone ? [{ label: en ? "Phone" : "Telefone", value: res.phone }] : []),
      ...(res.notes ? [{ label: en ? "Notes" : "Notas", value: res.notes }] : []),
    ],
    cta: { label: pending ? (en ? "Review booking" : "Ver e confirmar") : (en ? "Open bookings" : "Abrir reservas"), url: panel("/reservations") },
    note: settingsNote(lang),
  });
}

/** An order a customer just sent, from a table or for pickup. */
export async function sendVenueOrderNotice(id: string): Promise<VenueSendOutcome> {
  const { data: o } = await supabaseAdmin.from("table_orders").select("id, restaurant_id, order_type, status, table_label, customer_name, customer_phone, items, total, created_at").eq("id", id).maybeSingle();
  if (!o || o.status === "cancelled" || Date.now() - new Date(o.created_at).getTime() > RECENT_MS) return { sent: false, reason: "not_ready" };
  const venue = await loadVenue(o.restaurant_id);
  if (!venue) return { sent: false, reason: "not_ready" };
  const lang = langOf(venue), en = lang === "en", takeaway = o.order_type === "takeaway";
  const lines = (Array.isArray(o.items) ? o.items : []) as { name?: unknown; qty?: unknown; note?: unknown }[];
  const who = takeaway ? (o.customer_name ?? "") : o.table_label;
  const heading = takeaway ? (en ? "New take-away order" : "Novo pedido take-away") : (en ? "New table order" : "Novo pedido de mesa");
  return deliver("venue-order", takeaway ? "email_takeaway_orders" : "email_table_orders", venue, `venue-order-${o.id}`, {
    subject: who ? `${heading} — ${who}` : heading, heading,
    rows: [
      takeaway ? { label: en ? "Name" : "Nome", value: o.customer_name ?? "—" } : { label: en ? "Table" : "Mesa", value: o.table_label },
      ...(takeaway && o.customer_phone ? [{ label: en ? "Phone" : "Telefone", value: o.customer_phone }] : []),
      { label: "Total", value: money(Number(o.total) || 0, lang) },
    ],
    body: lines.map((l) => `${Number(l.qty) || 1}× ${String(l.name ?? "")}${l.note ? ` — ${String(l.note)}` : ""}`).join("\n"),
    cta: { label: en ? "Open orders" : "Abrir pedidos", url: panel("/orders") },
    note: settingsNote(lang),
  });
}

/** The support team's newest unread reply; one email per burst of replies, not one per message. */
export async function sendVenueSupportNotice(restaurantId: string): Promise<VenueSendOutcome> {
  const { data: recent } = await supabaseAdmin.from("support_messages").select("id, created_at").eq("restaurant_id", restaurantId).eq("from_support", true).is("read_at", null).gte("created_at", new Date(Date.now() - RECENT_MS).toISOString()).order("created_at", { ascending: false }).limit(2);
  const latest = recent?.[0];
  if (!latest || recent.length > 1) return { sent: false, reason: "not_ready" };
  const venue = await loadVenue(restaurantId);
  if (!venue) return { sent: false, reason: "not_ready" };
  const lang = langOf(venue), en = lang === "en";
  const heading = en ? "The support team replied" : "A equipa de apoio respondeu";
  return deliver("venue-support", "email_support", venue, `venue-support-${latest.id}`, {
    subject: en ? "New reply from the support team" : "Nova resposta da equipa de apoio", heading,
    intro: en ? "You have a new message in your support conversation." : "Tem uma nova mensagem na conversa de apoio.",
    cta: { label: en ? "Open conversation" : "Abrir conversa", url: panel("/help") },
    note: settingsNote(lang),
  });
}

/** A sample to the venue's own stored address, so it can check where its notifications arrive. */
export async function sendVenueTest(venueId: string): Promise<VenueSendOutcome> {
  const venue = await loadVenue(venueId);
  if (!venue) return { sent: false, reason: "not_ready" };
  const lang = langOf(venue), en = lang === "en";
  return deliver("venue-test", null, venue, crypto.randomUUID(), {
    subject: en ? `Test email — ${venue.name}` : `Email de teste — ${venue.name}`,
    heading: en ? "Everything is ready" : "Está tudo pronto",
    intro: en ? `Notifications for ${venue.name} arrive at this address.` : `As notificações de ${venue.name} chegam a este endereço.`,
    cta: { label: en ? "Open the panel" : "Abrir o painel", url: panel("") },
    note: settingsNote(lang),
  });
}

export type NoticeInput = { title: string; body: string; all: boolean; ids: string[]; panel: boolean };
const noticeData = (n: { title: string; body: string }, lang: Lang): VenueNotificationProps => ({
  subject: n.title, heading: n.title, body: n.body,
  cta: { label: lang === "en" ? "Open the panel" : "Abrir o painel", url: panel("") },
  note: settingsNote(lang),
});

/** The administration's own copy of a notice, before sending it to venues. */
export async function sendNoticeSample(n: { title: string; body: string }, to: string): Promise<VenueSendOutcome> {
  try {
    const result = await sendTemplateEmail("venue-notice", to, { templateData: { lang: "pt", ...noticeData(n, "pt") }, idempotencyKey: crypto.randomUUID() });
    return { sent: result.sent, to };
  } catch (e) {
    console.error("venue notice sample failed", e instanceof Error ? e.message : e);
    return { sent: false, reason: "failed", to };
  }
}

/** A service notice from the administration to the chosen venues: one email per venue, recorded with its totals. */
export async function sendAdminNotice(n: NoticeInput, adminId: string) {
  const venues = await loadVenues(n.all ? null : n.ids);
  if (!venues.length) return { ok: false as const, error: "no_venues" as const };
  if (venues.length > NOTICE_LIMIT) return { ok: false as const, error: "too_many" as const };
  const { data: notice, error } = await supabaseAdmin.from("venue_email_notices").insert({ title: n.title, body: n.body, target_all: n.all, restaurant_ids: n.all ? [] : venues.map((v) => v.id), created_by: adminId }).select("id").single();
  if (error || !notice) return { ok: false as const, error: "failed" as const };
  if (n.panel) await supabaseAdmin.from("announcements").insert({ title: n.title, body: n.body, target_all: n.all, restaurant_ids: n.all ? [] : venues.map((v) => v.id), created_by: adminId });
  const totals = { sent: 0, disabled: 0, noEmail: 0, failed: 0 };
  let limited = false;
  for (let i = 0; i < venues.length && !limited; i += 5) {
    const results = await Promise.all(venues.slice(i, i + 5).map((v) => deliver("venue-notice", "email_notices", v, `venue-notice-${notice.id}-${v.id}`, noticeData(n, langOf(v)))));
    for (const r of results) {
      if (r.sent) totals.sent += 1;
      else if (r.reason === "disabled") totals.disabled += 1;
      else if (r.reason === "no_email") totals.noEmail += 1;
      else { totals.failed += 1; if (r.reason === "rate_limited") limited = true; }
    }
  }
  const skipped = venues.length - totals.sent;
  await supabaseAdmin.from("venue_email_notices").update({ sent_count: totals.sent, skipped_count: skipped }).eq("id", notice.id);
  return { ok: true as const, venues: venues.length, ...totals, limited };
}
