/**
 * Turns a venue's email design plus one reservation or take-away order into the
 * plain description the email template draws. Pure, so the layout rules are testable.
 */
import { googleCalendarUrl, mapsUrl, outlookCalendarUrl, type CalendarEvent } from "./calendar-links";
import { emailFontCss, fillTokens, readableOn, type EmailAction, type EmailDesign, type EmailKind } from "./email-design";

export const SITE_URL = "https://crumb.pt";
export type EmailLang = "pt" | "en";
export type EmailIcon = "calendar" | "clock" | "users" | "pin" | "hash" | "phone" | "menu" | "edit" | "bag" | "receipt" | "directions" | "user" | "calendar-add" | "check";

export type EmailVenue = { name: string; slug: string; logoUrl?: string | null; coverUrl?: string | null; address?: string | null; phone?: string | null; email?: string | null; timezone?: string | null };
export type EmailReservation = { id: string; guestName?: string | null; startsAt: string; endsAt?: string | null; party: number };
export type EmailOrderItem = { name: string; qty: number; price: number; note?: string; image?: string | null };
export type EmailOrder = { id: string; customerName?: string | null; items: EmailOrderItem[]; total: number };

export type EmailView = {
  kind: EmailKind;
  lang: EmailLang;
  subject: string;
  preview: string;
  venue: string;
  logoUrl?: string;
  coverUrl?: string;
  style: { accent: string; accentText: string; text: string; card: string; font: string };
  badge: string;
  title: string;
  intro: string;
  rows: { icon: EmailIcon; label: string; value: string }[];
  items?: { name: string; qty: number; price: string; note?: string; image?: string }[];
  total?: { label: string; value: string };
  message: string;
  primary?: { icon: "calendar-add" | "directions"; label: string; href: string; alts: { label: string; href: string }[]; note?: string };
  actions: { icon: EmailIcon; label: string; href: string }[];
  help: string;
  phone?: string;
  footer: string;
  /** Machine-readable booking, so mail apps can show the event natively. */
  event?: { reference: string; guest: string; title: string; start: string; end: string; address: string };
};

const COPY = {
  pt: {
    venue: "o nosso espaço",
    reservation: { badge: "Reserva confirmada", subject: "Reserva confirmada · {espaco} · {data}, {hora}", title: "Até breve, {nome}.", intro: "A sua mesa em {espaco} está garantida." },
    takeaway_received: { badge: "Pedido recebido", subject: "Pedido recebido · {espaco}", title: "Obrigado, {nome}.", intro: "Recebemos o seu pedido take-away e já estamos a tratar dele." },
    takeaway_ready: { badge: "Pronto para recolha", subject: "O seu pedido está pronto · {espaco}", title: "Está pronto, {nome}.", intro: "Já pode vir buscar o seu pedido a {espaco}." },
    date: "Data", time: "Hora", party: "Pessoas", where: "Morada", ref: "Referência", name: "Nome", pickup: "Recolha", total: "Total", payOnPickup: "Pagamento na recolha",
    people: (n: number) => (n === 1 ? "1 pessoa" : `${n} pessoas`),
    calendar: "Adicionar ao calendário", google: "Google Agenda", outlook: "Outlook", apple: "Apple: abra o anexo deste email",
    directions: "Como chegar", call: "Ligar", menu: "Ver o menu", manage: "Alterar ou cancelar",
    helpBooking: "Vai atrasar-se ou precisa de alterar algo? Responda a este email", helpOrder: "Alguma dúvida sobre o pedido? Responda a este email", orCall: "ou ligue",
    event: (v: string) => `Reserva · ${v}`,
    mailSubject: (ref: string) => `Alterar ou cancelar reserva ${ref}`,
  },
  en: {
    venue: "our venue",
    reservation: { badge: "Booking confirmed", subject: "Booking confirmed · {espaco} · {data}, {hora}", title: "See you soon, {nome}.", intro: "Your table at {espaco} is confirmed." },
    takeaway_received: { badge: "Order received", subject: "Order received · {espaco}", title: "Thank you, {nome}.", intro: "We have your take-away order and are already working on it." },
    takeaway_ready: { badge: "Ready for pickup", subject: "Your order is ready · {espaco}", title: "It's ready, {nome}.", intro: "You can now collect your order at {espaco}." },
    date: "Date", time: "Time", party: "Guests", where: "Address", ref: "Reference", name: "Name", pickup: "Pickup", total: "Total", payOnPickup: "Pay on collection",
    people: (n: number) => (n === 1 ? "1 guest" : `${n} guests`),
    calendar: "Add to calendar", google: "Google Calendar", outlook: "Outlook", apple: "Apple: open the file attached to this email",
    directions: "Directions", call: "Call", menu: "View the menu", manage: "Change or cancel",
    helpBooking: "Running late or need to change something? Reply to this email", helpOrder: "Any question about your order? Reply to this email", orCall: "or call",
    event: (v: string) => `Booking · ${v}`,
    mailSubject: (ref: string) => `Change or cancel booking ${ref}`,
  },
} as const;

/** The wording used when the venue leaves a text empty; the editor shows it as the placeholder. */
export const defaultEmailText = (kind: EmailKind, lang: EmailLang) => COPY[lang][kind];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const tel = (phone: string) => `tel:${phone.replace(/[^+\d]/g, "")}`;
export const reservationRef = (id: string) => `R-${id.replace(/-/g, "").slice(0, 4).toUpperCase()}`;
export const orderRef = (id: string) => id.slice(0, 8).toUpperCase();

export function formatWhen(iso: string, tz: string, lang: EmailLang) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "", time: "", start: null as Date | null };
  const locale = lang === "pt" ? "pt-PT" : "en-GB";
  const date = cap(new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: tz }).format(d));
  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz }).format(d);
  return { date, time, start: d };
}
export const formatMoney = (n: number, lang: EmailLang) => new Intl.NumberFormat(lang === "pt" ? "pt-PT" : "en-GB", { style: "currency", currency: "EUR" }).format(n);

function base(kind: EmailKind, design: EmailDesign, venue: EmailVenue, lang: EmailLang, values: Record<string, string>) {
  const c = COPY[lang], d = c[kind], s = design.emails[kind];
  const name = venue.name.trim() || c.venue;
  const all = { ...values, espaco: name };
  const on = (a: EmailAction) => s.actions[a] !== false;
  const address = venue.address?.trim() ?? "", phone = venue.phone?.trim() ?? "";
  const actions: EmailView["actions"] = [];
  const directions = address && on("directions") ? mapsUrl(`${name}, ${address}`) : "";
  return {
    c, name, address, phone, on, actions, directions,
    view: {
      kind, lang,
      subject: fillTokens(s.subject.trim() || d.subject, all),
      venue: name,
      ...(design.logo && venue.logoUrl ? { logoUrl: venue.logoUrl } : {}),
      ...(design.cover && venue.coverUrl ? { coverUrl: venue.coverUrl } : {}),
      style: { accent: design.accent, accentText: readableOn(design.accent), text: design.text, card: design.card, font: emailFontCss(design.font) },
      badge: d.badge,
      title: fillTokens(s.title.trim() || d.title, all),
      intro: fillTokens(s.intro.trim() || d.intro, all),
      message: fillTokens(s.message, all),
      ...(phone ? { phone } : {}),
      footer: [name, address].filter(Boolean).join(" · "),
    },
  };
}

export function reservationView(design: EmailDesign, venue: EmailVenue, r: EmailReservation, lang: EmailLang): EmailView {
  const tz = venue.timezone || "Europe/Lisbon";
  const { date, time, start } = formatWhen(r.startsAt, tz, lang);
  const ref = reservationRef(r.id), guest = r.guestName?.trim() ?? "";
  const b = base("reservation", design, venue, lang, { nome: guest, data: date, hora: time, pessoas: String(r.party), referencia: ref });
  const { c, name, address, phone, on, actions } = b;
  const endParsed = r.endsAt ? new Date(r.endsAt) : null;
  const end = endParsed && !Number.isNaN(endParsed.getTime()) ? endParsed : start ? new Date(start.getTime() + 90 * 60 * 1000) : null;
  const event: CalendarEvent | null = start && end ? { uid: r.id, title: c.event(name), start, end, ...(address ? { location: `${name}, ${address}` } : {}), description: c.people(r.party) } : null;
  const rows: EmailView["rows"] = [];
  if (date) rows.push({ icon: "calendar", label: c.date, value: date });
  if (time) rows.push({ icon: "clock", label: c.time, value: time });
  rows.push({ icon: "users", label: c.party, value: c.people(r.party) });
  if (address) rows.push({ icon: "pin", label: c.where, value: address });
  rows.push({ icon: "hash", label: c.ref, value: ref });
  if (b.directions) actions.push({ icon: "directions", label: c.directions, href: b.directions });
  if (phone && on("call")) actions.push({ icon: "phone", label: c.call, href: tel(phone) });
  if (on("menu")) actions.push({ icon: "menu", label: c.menu, href: `${SITE_URL}/r/${venue.slug}` });
  if (venue.email && on("manage")) actions.push({ icon: "edit", label: c.manage, href: `mailto:${venue.email}?subject=${encodeURIComponent(c.mailSubject(ref))}` });
  return {
    ...b.view,
    preview: [b.view.badge, name, [date, time].filter(Boolean).join(", ")].filter(Boolean).join(" · "),
    rows, actions, help: c.helpBooking,
    ...(event && on("calendar") ? { primary: { icon: "calendar-add" as const, label: c.calendar, href: googleCalendarUrl(event), alts: [{ label: c.google, href: googleCalendarUrl(event) }, { label: c.outlook, href: outlookCalendarUrl(event) }], note: c.apple } } : {}),
    ...(event ? { event: { reference: ref, guest, title: event.title, start: event.start.toISOString(), end: event.end.toISOString(), address } } : {}),
  };
}

export function takeawayView(kind: "takeaway_received" | "takeaway_ready", design: EmailDesign, venue: EmailVenue, o: EmailOrder, lang: EmailLang): EmailView {
  const ref = orderRef(o.id), customer = o.customerName?.trim() ?? "", total = formatMoney(o.total, lang);
  const b = base(kind, design, venue, lang, { nome: customer, referencia: ref, total });
  const { c, name, address, phone, on, actions } = b;
  const rows: EmailView["rows"] = [{ icon: "hash", label: c.ref, value: ref }];
  if (customer) rows.push({ icon: "user", label: c.name, value: customer });
  if (address) rows.push({ icon: "pin", label: c.pickup, value: address });
  rows.push({ icon: "receipt", label: c.total, value: `${total} · ${c.payOnPickup}` });
  // "Ready" leads with the way there; "received" keeps every button secondary.
  const lead = kind === "takeaway_ready" && b.directions;
  if (b.directions && !lead) actions.push({ icon: "directions", label: c.directions, href: b.directions });
  if (phone && on("call")) actions.push({ icon: "phone", label: c.call, href: tel(phone) });
  if (on("menu")) actions.push({ icon: "menu", label: c.menu, href: `${SITE_URL}/r/${venue.slug}` });
  return {
    ...b.view,
    preview: [b.view.badge, name, ref].join(" · "),
    rows, actions, help: c.helpOrder,
    items: o.items.map((i) => ({ name: i.name, qty: i.qty, price: formatMoney(i.price * i.qty, lang), ...(i.note ? { note: i.note } : {}), ...(design.photos && i.image ? { image: i.image } : {}) })),
    total: { label: c.total, value: total },
    ...(lead ? { primary: { icon: "directions" as const, label: c.directions, href: b.directions, alts: [] } } : {}),
  };
}

/** Invented customer data for previews and test sends; the venue's own details stay real. */
export function sampleEmailView(kind: EmailKind, design: EmailDesign, venue: EmailVenue, lang: EmailLang, products: EmailOrderItem[] = [], now: Date = new Date()): EmailView {
  if (kind === "reservation") {
    const start = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    start.setUTCHours(20, 30, 0, 0);
    return reservationView(design, venue, { id: "4821c0de-0000-4000-8000-000000000000", guestName: lang === "pt" ? "Maria" : "Mary", startsAt: start.toISOString(), endsAt: new Date(start.getTime() + 90 * 60 * 1000).toISOString(), party: 4 }, lang);
  }
  const items = products.length ? products : lang === "pt"
    ? [{ name: "Tosta de abacate", qty: 2, price: 7.5 }, { name: "Sumo de laranja natural", qty: 1, price: 3.2 }]
    : [{ name: "Avocado toast", qty: 2, price: 7.5 }, { name: "Fresh orange juice", qty: 1, price: 3.2 }];
  const total = Math.round(items.reduce((a, i) => a + i.price * i.qty, 0) * 100) / 100;
  return takeawayView(kind, design, venue, { id: "7f3a91c2-0000-4000-8000-000000000000", customerName: lang === "pt" ? "Maria" : "Mary", items, total }, lang);
}
