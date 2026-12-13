import { alertInstant } from "./notification-rules";

export type MuteDuration = "8h" | "today" | "week" | "forever";
export type MuteUntil = string | null;
export function notificationMuteUntil(options: unknown): MuteUntil {
  if (!options || typeof options !== "object" || Array.isArray(options)) return null;
  const value = (options as Record<string, unknown>)["mute_until"];
  return typeof value === "string" ? value : null;
}
export function notificationsMuted(until: MuteUntil, now = Date.now()): boolean {
  return until === "forever" || (until !== null && Date.parse(until) > now);
}
/** Today ends at venue midnight; this week ends at the next Monday, never in device time. */
export function muteDeadline(duration: MuteDuration, timezone: string, now = Date.now()): string {
  if (duration === "forever") return "forever";
  if (duration === "8h") return new Date(now + 8 * 60 * 60 * 1000).toISOString();
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const day = new Date(`${date}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + (duration === "today" ? 1 : 7 - ((day.getUTCDay() + 6) % 7)));
  const result = alertInstant(day.toISOString().slice(0, 10), "00:00", timezone);
  if (!result) throw new Error("Invalid notification timezone");
  return result;
}
export const MUTE_COPY = {
  pt: { title: "Silenciar notificações", resume: "Reativar notificações", description: "Pausa os avisos no ecrã e o som dos pedidos neste espaço. As notificações continuam na lista e os emails não são alterados.", duration: { "8h": "8h", today: "Hoje", week: "Esta semana", forever: "Até desativar novamente" }, active: "Notificações silenciadas", until: "Até", failed: "Não foi possível guardar. Tente novamente." },
  en: { title: "Mute notifications", resume: "Resume notifications", description: "Pauses popups and order sounds for this venue. Notifications stay in the list and emails are unchanged.", duration: { "8h": "8h", today: "Today", week: "This week", forever: "Until turned off again" }, active: "Notifications muted", until: "Until", failed: "Could not save. Please try again." },
} as const;
