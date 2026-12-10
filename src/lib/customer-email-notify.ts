// Fire-and-forget triggers for customer emails. The server decides from the stored data whether
// anything is sent, so calling these after an action that did not confirm anything is harmless.
import { notifyReservation, notifyTakeawayPlaced, notifyTakeawayReady } from "./customer-emails.functions";

type Lang = "pt" | "en";
const quiet = (p: Promise<unknown>) => { void p.catch(() => { /* the action itself already succeeded */ }); };

/** After any path that may leave a reservation confirmed: online booking, approval, a booking made by the team. */
export function emailReservationConfirmed(id: string | null | undefined, lang?: Lang) {
  if (id) quiet(notifyReservation({ data: { id, ...(lang ? { lang } : {}) } }));
}
/** After the customer places a take-away order and left an email. */
export function emailTakeawayPlaced(tracking: string, email: string, lang: Lang) {
  if (email.trim()) quiet(notifyTakeawayPlaced({ data: { tracking, email: email.trim(), lang } }));
}
/** After the team marks an order as ready. */
export function emailTakeawayReady(id: string) {
  quiet(notifyTakeawayReady({ data: { id } }));
}
