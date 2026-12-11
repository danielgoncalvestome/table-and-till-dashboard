// Fire-and-forget triggers for the venue's own email notifications. The server decides from the stored
// row and the venue's choices whether anything is sent, so an extra call is harmless.
import { notifyVenueOrder, notifyVenueReservation, notifyVenueSupport } from "./venue-emails.functions";

const quiet = (p: Promise<unknown>) => { void p.catch(() => { /* the action itself already succeeded */ }); };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** After a guest books online (pending or confirmed). */
export function emailVenueReservation(id: unknown) {
  if (typeof id === "string" && UUID.test(id)) quiet(notifyVenueReservation({ data: { id } }));
}
/** After a customer sends a table or take-away order. */
export function emailVenueOrder(id: unknown) {
  if (typeof id === "string" && UUID.test(id)) quiet(notifyVenueOrder({ data: { id } }));
}
/** After the support team replies to a venue. */
export function emailVenueSupport(restaurantId: string) {
  quiet(notifyVenueSupport({ data: { restaurantId } }));
}
