import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { realAccountEmail } from "@/lib/account-rules";
import { EMAIL_KINDS, emailDesign, validEmailAddress } from "@/lib/email-design";
import { attachTakeawayEmail, renderCustomerEmail, sampleFor, sendReservationConfirmation, sendSample, sendTakeawayReady } from "./customer-emails.server";

const lang = z.enum(["pt", "en"]).optional();

/**
 * Called after any action that may have confirmed a reservation (online booking, approval, a booking made by the team).
 * Public on purpose: it only ever writes to the address stored on that reservation, and only while it is confirmed.
 */
export const notifyReservation = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().uuid(), lang }).parse(d))
  .handler(async ({ data }) => sendReservationConfirmation(data.id, data.lang));

/** The take-away checkout's own confirmation: keeps the customer's email on the order they just placed and confirms it. */
export const notifyTakeawayPlaced = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ tracking: z.string().uuid(), email: z.string().trim().email().max(254), lang }).parse(d))
  .handler(async ({ data }) => attachTakeawayEmail(data.tracking, data.email, data.lang));

/** The team marked a take-away order as ready. */
export const notifyTakeawayReady = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    // RLS decides: only members of the venue can see the order.
    const { data: order } = await context.supabase.from("table_orders").select("id").eq("id", data.id).maybeSingle();
    if (!order) return { sent: false, reason: "not_ready" as const };
    return sendTakeawayReady(order.id);
  });

const draft = z.object({ venueId: z.string().uuid(), kind: z.enum(EMAIL_KINDS), lang: z.enum(["pt", "en"]), design: z.unknown() });
async function member(supabase: { rpc: (fn: "is_member", args: { _restaurant_id: string }) => PromiseLike<{ data: boolean | null }> }, venueId: string) {
  return (await supabase.rpc("is_member", { _restaurant_id: venueId })).data === true;
}

/** The exact HTML a customer would receive, drawn from the unsaved design in the editor. */
export const previewCustomerEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => draft.parse(d))
  .handler(async ({ data, context }) => {
    if (!(await member(context.supabase, data.venueId))) throw new Error("Sem acesso a este espaço");
    const sample = await sampleFor(data.venueId, data.kind, emailDesign(data.design), data.lang);
    if (!sample) throw new Error("Espaço não encontrado");
    return { subject: sample.view.subject, from: sample.view.venue, html: await renderCustomerEmail(sample.view) };
  });

/** Sends the draft with invented customer data to the signed-in person (or the venue's contact email). */
export const sendTestCustomerEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => draft.parse(d))
  .handler(async ({ data, context }) => {
    if (!(await member(context.supabase, data.venueId))) throw new Error("Sem acesso a este espaço");
    const account = realAccountEmail(typeof context.claims["email"] === "string" ? context.claims["email"] : null);
    let to = account;
    if (!to) {
      const { data: venue } = await context.supabase.from("restaurants").select("email").eq("id", data.venueId).maybeSingle();
      if (validEmailAddress(venue?.email)) to = venue.email.trim();
    }
    if (!to) return { sent: false, to: null };
    const result = await sendSample(data.venueId, data.kind, emailDesign(data.design), data.lang, to);
    return { sent: result.sent, to };
  });
