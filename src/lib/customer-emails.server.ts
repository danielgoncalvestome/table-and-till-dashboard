// Server-only: sends the venue-branded customer emails. Every send is driven by what the
// database says (status, stored address, the venue's settings), never by what the caller claims.
import * as React from "react";
import { render } from "@react-email/render";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { buildIcs } from "./calendar-links";
import { emailDesign, isStaffBooking, validEmailAddress, type EmailDesign, type EmailKind } from "./email-design";
import { reservationView, sampleEmailView, takeawayView, type EmailLang, type EmailOrderItem, type EmailVenue, type EmailView } from "./customer-email-view";
import { CustomerEmail } from "./email-templates/customer-email";
import { sendTemplateEmail } from "./email-templates/send-email";

const TEMPLATE: Record<EmailKind, string> = { reservation: "reservation-confirmed", takeaway_received: "takeaway-received", takeaway_ready: "takeaway-ready" };
const VENUE_COLUMNS = "id, name, slug, logo_url, cover_url, address, postal_code, city, phone, email, timezone, default_lang, email_design";
type VenueRow = { id: string; name: string; slug: string; logo_url: string | null; cover_url: string | null; address: string | null; postal_code: string | null; city: string | null; phone: string | null; email: string | null; timezone: string | null; default_lang: string | null; email_design: unknown };
export type SendOutcome = { sent: boolean; reason?: "disabled" | "no_email" | "not_ready" | "suppressed" | "failed" };

function venueOf(r: VenueRow): EmailVenue {
  const place = [r.address, [r.postal_code, r.city].filter(Boolean).join(" ")].map((s) => (s ?? "").trim()).filter(Boolean).join(", ");
  return { name: r.name, slug: r.slug, logoUrl: r.logo_url, coverUrl: r.cover_url, address: place, phone: r.phone, email: r.email, timezone: r.timezone };
}
const langOf = (r: VenueRow, asked?: EmailLang): EmailLang => asked ?? (r.default_lang === "en" ? "en" : "pt");
const replyTo = (design: EmailDesign, r: VenueRow) => design.reply_to || (validEmailAddress(r.email) ? r.email.trim() : "");

async function deliver(kind: EmailKind, to: string, key: string, r: VenueRow, design: EmailDesign, view: EmailView, attachments?: { filename: string; content: Uint8Array; content_type: string }[]): Promise<SendOutcome> {
  try {
    const reply = replyTo(design, r);
    const result = await sendTemplateEmail(TEMPLATE[kind], to, {
      templateData: { view },
      idempotencyKey: key,
      fromName: r.name,
      ...(reply ? { replyTo: reply } : {}),
      ...(attachments ? { attachments } : {}),
    });
    return result.sent ? { sent: true } : { sent: false, reason: "suppressed" };
  } catch (e) {
    console.error(`customer email ${kind} failed`, e instanceof Error ? e.message : e);
    return { sent: false, reason: "failed" };
  }
}

/** Confirmation for a reservation that is confirmed right now; safe to call from every path that may have confirmed it. */
export async function sendReservationConfirmation(id: string, lang?: EmailLang): Promise<SendOutcome> {
  const { data: res } = await supabaseAdmin.from("reservations").select("id, restaurant_id, starts_at, ends_at, party, name, email, status, source").eq("id", id).maybeSingle();
  if (!res || res.status !== "confirmed" || new Date(res.starts_at).getTime() < Date.now()) return { sent: false, reason: "not_ready" };
  if (!validEmailAddress(res.email)) return { sent: false, reason: "no_email" };
  const { data: venue } = await supabaseAdmin.from("restaurants").select(VENUE_COLUMNS).eq("id", res.restaurant_id).maybeSingle();
  if (!venue) return { sent: false, reason: "not_ready" };
  const r = venue as VenueRow, design = emailDesign(r.email_design);
  if (!design.emails.reservation.enabled || (isStaffBooking(res.source) && !design.staff_bookings)) return { sent: false, reason: "disabled" };
  const info = venueOf(r);
  const view = reservationView(design, info, { id: res.id, guestName: res.name, startsAt: res.starts_at, endsAt: res.ends_at, party: res.party }, langOf(r, lang));
  const ics = view.event
    ? buildIcs({ uid: res.id, title: view.event.title, start: new Date(view.event.start), end: new Date(view.event.end), ...(info.address ? { location: `${info.name}, ${info.address}` } : {}) })
    : null;
  return deliver("reservation", res.email.trim(), `reservation-confirmed-${res.id}`, r, design, view, ics ? [{ filename: langOf(r, lang) === "pt" ? "reserva.ics" : "booking.ics", content: new TextEncoder().encode(ics), content_type: "text/calendar" }] : undefined);
}

type OrderRow = { id: string; restaurant_id: string; order_type: string; status: string; customer_name: string | null; customer_email: string | null; items: unknown; total: number | string; created_at: string };
const ORDER_COLUMNS = "id, restaurant_id, order_type, status, customer_name, customer_email, items, total, created_at";

async function orderItems(o: OrderRow, photos: boolean): Promise<EmailOrderItem[]> {
  const lines = (Array.isArray(o.items) ? o.items : []) as { dish_id?: string; name?: string; qty?: number; price?: number; note?: string }[];
  const ids = lines.map((l) => l.dish_id).filter((v): v is string => typeof v === "string");
  const images = new Map<string, string>();
  if (photos && ids.length) {
    const { data } = await supabaseAdmin.from("dishes").select("id, image_url").eq("restaurant_id", o.restaurant_id).in("id", ids);
    for (const d of data ?? []) if (d.image_url) images.set(d.id, d.image_url);
  }
  return lines.map((l) => ({ name: String(l.name ?? ""), qty: Number(l.qty) || 1, price: Number(l.price) || 0, ...(l.note ? { note: String(l.note) } : {}), image: l.dish_id ? images.get(l.dish_id) ?? null : null }));
}

async function sendOrderEmail(kind: "takeaway_received" | "takeaway_ready", o: OrderRow, lang?: EmailLang): Promise<SendOutcome> {
  if (o.order_type !== "takeaway") return { sent: false, reason: "not_ready" };
  if (!validEmailAddress(o.customer_email)) return { sent: false, reason: "no_email" };
  const { data: venue } = await supabaseAdmin.from("restaurants").select(VENUE_COLUMNS).eq("id", o.restaurant_id).maybeSingle();
  if (!venue) return { sent: false, reason: "not_ready" };
  const r = venue as VenueRow, design = emailDesign(r.email_design);
  if (!design.emails[kind].enabled) return { sent: false, reason: "disabled" };
  const view = takeawayView(kind, design, venueOf(r), { id: o.id, customerName: o.customer_name, items: await orderItems(o, design.photos), total: Number(o.total) || 0 }, langOf(r, lang));
  return deliver(kind, o.customer_email.trim(), `${TEMPLATE[kind]}-${o.id}`, r, design, view);
}

/**
 * Stores the customer's email on the take-away order they just placed (once, shortly after placing it,
 * so a tracking code cannot be reused to write to other addresses) and sends "order received".
 */
export async function attachTakeawayEmail(tracking: string, email: string, lang?: EmailLang): Promise<SendOutcome> {
  if (!validEmailAddress(email)) return { sent: false, reason: "no_email" };
  const address = email.trim().toLowerCase();
  const { data } = await supabaseAdmin.from("table_orders").select(ORDER_COLUMNS).eq("tracking_token", tracking).eq("order_type", "takeaway").maybeSingle();
  const o = data as OrderRow | null;
  if (!o) return { sent: false, reason: "not_ready" };
  if (!o.customer_email) {
    if (Date.now() - new Date(o.created_at).getTime() > 15 * 60 * 1000) return { sent: false, reason: "not_ready" };
    const { error } = await supabaseAdmin.from("table_orders").update({ customer_email: address }).eq("id", o.id).is("customer_email", null);
    if (error) return { sent: false, reason: "failed" };
    o.customer_email = address;
  } else if (o.customer_email !== address) return { sent: false, reason: "not_ready" };
  if (o.status === "cancelled") return { sent: false, reason: "not_ready" };
  return sendOrderEmail("takeaway_received", o, lang);
}

/** "Ready for pickup" for a take-away order whose status is ready right now. */
export async function sendTakeawayReady(orderId: string): Promise<SendOutcome> {
  const { data } = await supabaseAdmin.from("table_orders").select(ORDER_COLUMNS).eq("id", orderId).maybeSingle();
  const o = data as OrderRow | null;
  if (!o || o.status !== "ready") return { sent: false, reason: "not_ready" };
  return sendOrderEmail("takeaway_ready", o);
}

/** The venue's real details with invented customer data, for the editor preview and test sends. */
export async function sampleFor(venueId: string, kind: EmailKind, design: EmailDesign, lang: EmailLang) {
  const { data: venue } = await supabaseAdmin.from("restaurants").select(VENUE_COLUMNS).eq("id", venueId).maybeSingle();
  if (!venue) return null;
  const r = venue as VenueRow;
  let products: EmailOrderItem[] = [];
  if (kind !== "reservation") {
    const { data } = await supabaseAdmin.from("dishes").select("name, price, promo_price, image_url").eq("restaurant_id", venueId).eq("archived", false).eq("available", true).order("position").limit(3);
    products = (data ?? []).map((d, i) => ({ name: d.name, qty: i === 0 ? 2 : 1, price: Number(d.promo_price ?? d.price) || 0, image: d.image_url }));
  }
  return { venue: r, view: sampleEmailView(kind, design, venueOf(r), lang, products) };
}

export async function renderCustomerEmail(view: EmailView) {
  return render(React.createElement(CustomerEmail, { view }));
}

export async function sendSample(venueId: string, kind: EmailKind, design: EmailDesign, lang: EmailLang, to: string): Promise<SendOutcome> {
  const sample = await sampleFor(venueId, kind, design, lang);
  if (!sample) return { sent: false, reason: "not_ready" };
  return deliver(kind, to, crypto.randomUUID(), sample.venue, design, sample.view);
}
