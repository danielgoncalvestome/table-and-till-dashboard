import { describe, expect, it } from "vitest";
import { EMAIL_DEFAULTS, emailDesign, fillTokens, isStaffBooking, readableOn, takeawayEmailsOn } from "./email-design";
import { reservationView, takeawayView } from "./customer-email-view";

const venue = { name: "Casa do Largo", slug: "casa-do-largo", address: "Largo do Carmo 12, Lisboa", phone: "+351 210 000 000", email: "ola@casadolargo.pt", timezone: "Europe/Lisbon", logoUrl: "https://x/logo.png", coverUrl: "https://x/cover.jpg" };
const booking = { id: "4821c0de-0000-4000-8000-000000000000", guestName: "Maria", startsAt: "2026-12-12T20:30:00Z", party: 4 };
const order = { id: "7f3a91c2-0000-4000-8000-000000000000", customerName: "Maria", total: 18.2, items: [{ name: "Tosta", qty: 2, price: 7.5, image: "https://x/tosta.jpg" }, { name: "Sumo", qty: 1, price: 3.2 }] };

describe("email design", () => {
  it("every email is on by default, with every button", () => {
    const d = emailDesign(null);
    expect(d).toEqual(EMAIL_DEFAULTS);
    expect(d.emails.reservation.enabled && d.emails.takeaway_received.enabled && d.emails.takeaway_ready.enabled).toBe(true);
    expect(d.emails.reservation.actions).toEqual({ calendar: true, directions: true, call: true, menu: true, manage: true });
  });
  it("ignores invalid stored values and bounds texts", () => {
    const d = emailDesign({ accent: "red", font: "comic", reply_to: "not-an-email", emails: { reservation: { enabled: false, subject: "x".repeat(500), actions: { calendar: false, hack: true } } } });
    expect(d.accent).toBe("#111111");
    expect(d.font).toBe("system");
    expect(d.reply_to).toBe("");
    expect(d.emails.reservation.enabled).toBe(false);
    expect(d.emails.reservation.subject).toHaveLength(120);
    expect(d.emails.reservation.actions).toEqual({ calendar: false, directions: true, call: true, menu: true, manage: true });
  });
  it("fills the automatic fields, with or without accents, and tidies an empty name", () => {
    expect(fillTokens("Olá {nome}, mesa em {espaço} às {hora}", { nome: "Maria", espaco: "Casa", hora: "20:30" })).toBe("Olá Maria, mesa em Casa às 20:30");
    expect(fillTokens("Até breve, {nome}.", { nome: "" })).toBe("Até breve.");
    expect(fillTokens("Código {outro}", {})).toBe("Código {outro}");
  });
  it("picks a readable label colour for the button", () => {
    expect(readableOn("#111111")).toBe("#ffffff");
    expect(readableOn("#f6f3ec")).toBe("#111111");
  });
  it("only online bookings count as made by the customer", () => {
    expect(isStaffBooking("online")).toBe(false);
    expect(isStaffBooking("staff")).toBe(true);
    expect(isStaffBooking("walk_in")).toBe(true);
  });
  it("the take-away checkout asks for an email only while a take-away email is on", () => {
    expect(takeawayEmailsOn({})).toBe(true);
    expect(takeawayEmailsOn({ emails: { takeaway_received: { enabled: false } } })).toBe(true);
    expect(takeawayEmailsOn({ emails: { takeaway_received: { enabled: false }, takeaway_ready: { enabled: false } } })).toBe(false);
  });
});

describe("customer email content", () => {
  it("a reservation shows date, time, guests and reference in the venue's timezone", () => {
    const v = reservationView(EMAIL_DEFAULTS, venue, booking, "pt");
    expect(v.subject).toBe("Reserva confirmada · Casa do Largo · Sábado, 12 de dezembro, 20:30");
    expect(v.title).toBe("Até breve, Maria.");
    expect(v.rows.map((r) => r.value)).toEqual(["Sábado, 12 de dezembro", "20:30", "4 pessoas", "Largo do Carmo 12, Lisboa", "R-4821"]);
    expect(v.primary?.href).toContain("calendar.google.com");
    expect(v.actions.map((a) => a.icon)).toEqual(["directions", "phone", "menu", "edit"]);
    expect(v.coverUrl).toBeUndefined();
    expect(v.logoUrl).toBe("https://x/logo.png");
  });
  it("uses the venue's own texts and hides the buttons it switched off", () => {
    const d = emailDesign({ cover: true, logo: false, emails: { reservation: { subject: "{espaco}: mesa para {pessoas}", message: "Tolerância de 15 minutos.", actions: { calendar: false, manage: false } } } });
    const v = reservationView(d, venue, booking, "pt");
    expect(v.subject).toBe("Casa do Largo: mesa para 4");
    expect(v.message).toBe("Tolerância de 15 minutos.");
    expect(v.primary).toBeUndefined();
    expect(v.actions.map((a) => a.icon)).toEqual(["directions", "phone", "menu"]);
    expect(v.coverUrl).toBe("https://x/cover.jpg");
    expect(v.logoUrl).toBeUndefined();
  });
  it("buttons that need a missing detail do not appear", () => {
    const v = reservationView(EMAIL_DEFAULTS, { name: "Casa", slug: "casa" }, booking, "en");
    expect(v.actions.map((a) => a.icon)).toEqual(["menu"]);
    expect(v.title).toBe("See you soon, Maria.");
  });
  it("a take-away order lists items with line totals and the order total", () => {
    const v = takeawayView("takeaway_received", EMAIL_DEFAULTS, venue, order, "pt");
    expect(v.items?.map((i) => `${i.qty}× ${i.name} ${i.price.replace(/\s/g, " ")}`)).toEqual(["2× Tosta 15,00 €", "1× Sumo 3,20 €"]);
    expect(v.total?.value.replace(/\s/g, " ")).toBe("18,20 €");
    expect(v.rows[0]).toEqual({ icon: "hash", label: "Referência", value: "7F3A91C2" });
    expect(v.items?.[0]?.image).toBe("https://x/tosta.jpg");
    expect(v.primary).toBeUndefined();
  });
  it("the ready email leads with directions, and photos can be switched off", () => {
    const v = takeawayView("takeaway_ready", emailDesign({ photos: false }), venue, order, "pt");
    expect(v.primary?.icon).toBe("directions");
    expect(v.actions.map((a) => a.icon)).toEqual(["phone", "menu"]);
    expect(v.items?.[0]?.image).toBeUndefined();
    expect(v.subject).toBe("O seu pedido está pronto · Casa do Largo");
  });
});
