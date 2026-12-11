import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { realAccountEmail } from "@/lib/account-rules";
import { sendAdminNotice, sendNoticeSample, sendVenueOrderNotice, sendVenueReservationNotice, sendVenueSupportNotice, sendVenueTest } from "./venue-emails.server";

const id = z.object({ id: z.string().uuid() });

/**
 * Called after a guest books online. Public on purpose: it only writes to the venue's own stored address,
 * only about a booking made in the last minutes, and once per booking.
 */
export const notifyVenueReservation = createServerFn({ method: "POST" })
  .inputValidator((d) => id.parse(d))
  .handler(async ({ data }) => ({ sent: (await sendVenueReservationNotice(data.id)).sent }));

/** Called after a customer sends an order; same guarantees as above, once per order. */
export const notifyVenueOrder = createServerFn({ method: "POST" })
  .inputValidator((d) => id.parse(d))
  .handler(async ({ data }) => ({ sent: (await sendVenueOrderNotice(data.id)).sent }));

type Rpc = { rpc: (fn: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null }> };
const isAdmin = async (supabase: Rpc, userId: string) => (await supabase.rpc("has_role", { _user_id: userId, _role: "admin" })).data === true;

/** The support team replied to a venue. */
export const notifyVenueSupport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ restaurantId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    if (!(await isAdmin(context.supabase, context.userId))) throw new Error("Forbidden");
    return { sent: (await sendVenueSupportNotice(data.restaurantId)).sent };
  });

/** A sample to the venue's stored address, for whoever manages its settings. */
export const sendVenueTestEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ venueId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: member } = await context.supabase.rpc("is_member", { _restaurant_id: data.venueId });
    if (member !== true) throw new Error("Sem acesso a este espaço");
    const result = await sendVenueTest(data.venueId);
    return { sent: result.sent, to: result.to ?? null, reason: result.reason ?? null };
  });

const notice = z.object({ title: z.string().trim().min(1).max(120), body: z.string().trim().min(1).max(4000) });

/** The administration's own copy of a notice before it goes out. */
export const sendVenueNoticeTest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => notice.parse(d))
  .handler(async ({ data, context }) => {
    if (!(await isAdmin(context.supabase, context.userId))) throw new Error("Forbidden");
    const to = realAccountEmail(typeof context.claims["email"] === "string" ? context.claims["email"] : null);
    if (!to) return { sent: false, to: null };
    return { sent: (await sendNoticeSample(data, to)).sent, to };
  });

/** A service notice by email from the administration to all venues or the chosen ones. */
export const sendVenueNotice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => notice.extend({ all: z.boolean(), ids: z.array(z.string().uuid()).max(300), panel: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    if (!(await isAdmin(context.supabase, context.userId))) throw new Error("Forbidden");
    return sendAdminNotice(data, context.userId);
  });
