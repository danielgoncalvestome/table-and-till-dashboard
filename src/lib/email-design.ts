/**
 * Customer email settings stored in restaurants.email_design.
 * Pure and client-safe: shared by the Design editor, Settings and the server sender.
 */
export const EMAIL_KINDS = ["reservation", "takeaway_received", "takeaway_ready"] as const;
export type EmailKind = (typeof EMAIL_KINDS)[number];
export const isEmailKind = (v: unknown): v is EmailKind => (EMAIL_KINDS as readonly unknown[]).includes(v);

export type EmailAction = "calendar" | "directions" | "call" | "menu" | "manage";
/** Buttons each email can show, in display order. */
export const EMAIL_ACTIONS: Record<EmailKind, readonly EmailAction[]> = {
  reservation: ["calendar", "directions", "call", "menu", "manage"],
  takeaway_received: ["directions", "call", "menu"],
  takeaway_ready: ["directions", "call", "menu"],
};

/** Only font stacks every mail app has; web fonts do not load in email. */
export const EMAIL_FONTS = [
  { id: "system", pt: "Moderna", en: "Modern", css: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" },
  { id: "serif", pt: "Clássica", en: "Classic", css: "Georgia, 'Times New Roman', Times, serif" },
  { id: "humanist", pt: "Suave", en: "Soft", css: "'Trebuchet MS', 'Lucida Grande', Verdana, sans-serif" },
  { id: "mono", pt: "Máquina de escrever", en: "Typewriter", css: "'Courier New', Courier, monospace" },
] as const;
export type EmailFont = (typeof EMAIL_FONTS)[number]["id"];
export const emailFontCss = (id: string) => (EMAIL_FONTS.find((f) => f.id === id) ?? EMAIL_FONTS[0]).css;

/** Words the venue can type in its texts; the sender swaps them for the real values. */
export const EMAIL_TOKENS: Record<EmailKind, readonly string[]> = {
  reservation: ["nome", "espaco", "data", "hora", "pessoas", "referencia"],
  takeaway_received: ["nome", "espaco", "referencia", "total"],
  takeaway_ready: ["nome", "espaco", "referencia", "total"],
};

export type EmailSettings = {
  enabled: boolean;
  /** Empty texts use the default wording in the customer's language. */
  subject: string;
  title: string;
  intro: string;
  message: string;
  actions: Partial<Record<EmailAction, boolean>>;
};
export type EmailDesign = {
  accent: string;
  text: string;
  card: string;
  font: EmailFont;
  logo: boolean;
  cover: boolean;
  /** Product photos in take-away emails. */
  photos: boolean;
  /** Where customer replies go; empty uses the venue's contact email. */
  reply_to: string;
  /** Also confirm bookings the team creates, when they carry an email. */
  staff_bookings: boolean;
  emails: Record<EmailKind, EmailSettings>;
};

export const EMAIL_LIMITS = { subject: 120, title: 80, intro: 240, message: 600 } as const;
const HEX = /^#[\da-f]{6}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const validEmailAddress = (v: unknown): v is string => typeof v === "string" && v.length <= 254 && EMAIL.test(v.trim());

const blank = (kind: EmailKind): EmailSettings => ({
  enabled: true,
  subject: "",
  title: "",
  intro: "",
  message: "",
  actions: Object.fromEntries(EMAIL_ACTIONS[kind].map((a) => [a, true])),
});
export const EMAIL_DEFAULTS: EmailDesign = {
  accent: "#111111",
  text: "#111111",
  card: "#f5f5f7",
  font: "system",
  logo: true,
  cover: false,
  photos: true,
  reply_to: "",
  staff_bookings: true,
  emails: { reservation: blank("reservation"), takeaway_received: blank("takeaway_received"), takeaway_ready: blank("takeaway_ready") },
};

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const colour = (v: unknown, fallback: string) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : fallback);
const flag = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);

/** Reads stored JSON into a complete, bounded design; unknown or invalid fields fall back to the defaults. */
export function emailDesign(raw: unknown): EmailDesign {
  const o = obj(raw), d = EMAIL_DEFAULTS, stored = obj(o["emails"]);
  const emails = {} as Record<EmailKind, EmailSettings>;
  for (const kind of EMAIL_KINDS) {
    const e = obj(stored[kind]), actions = obj(e["actions"]);
    emails[kind] = {
      enabled: flag(e["enabled"], true),
      subject: text(e["subject"], EMAIL_LIMITS.subject),
      title: text(e["title"], EMAIL_LIMITS.title),
      intro: text(e["intro"], EMAIL_LIMITS.intro),
      message: text(e["message"], EMAIL_LIMITS.message),
      actions: Object.fromEntries(EMAIL_ACTIONS[kind].map((a) => [a, flag(actions[a], true)])),
    };
  }
  const reply = text(o["reply_to"], 254).trim();
  return {
    accent: colour(o["accent"], d.accent),
    text: colour(o["text"], d.text),
    card: colour(o["card"], d.card),
    font: EMAIL_FONTS.some((f) => f.id === o["font"]) ? (o["font"] as EmailFont) : d.font,
    logo: flag(o["logo"], d.logo),
    cover: flag(o["cover"], d.cover),
    photos: flag(o["photos"], d.photos),
    reply_to: validEmailAddress(reply) ? reply : "",
    staff_bookings: flag(o["staff_bookings"], d.staff_bookings),
    emails,
  };
}

/** Swaps {nome}, {data}… for their values; unknown words stay as typed, and an empty value leaves no stray comma. */
export function fillTokens(template: string, values: Record<string, string>): string {
  return template
    .replace(/\{([a-zçãéê]+)\}/gi, (all, key: string) => {
      const k = key.toLowerCase().replace("ç", "c").replace("ê", "e").replace("ã", "a").replace("é", "e");
      return k in values ? (values[k] ?? "") : all;
    })
    .replace(/\s*,\s*([.!?])/g, "$1")
    .replace(/\s+([.!?,])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/** Black or white, whichever reads better on the colour (button label on the accent). */
export function readableOn(hex: string): "#ffffff" | "#111111" {
  if (!HEX.test(hex)) return "#ffffff";
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? "#111111" : "#ffffff";
}

/** Booking sources created by the team rather than by the customer online. */
export const isStaffBooking = (source: string | null | undefined) => source !== "online";

/** Whether the take-away checkout should ask for an email at all. */
export const takeawayEmailsOn = (raw: unknown) => {
  const d = emailDesign(raw);
  return d.emails.takeaway_received.enabled || d.emails.takeaway_ready.enabled;
};
