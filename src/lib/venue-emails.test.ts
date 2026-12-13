import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ rows: {} as Record<string, Record<string, unknown>[]>, send: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: (table: string) => {
    let rows = state.rows[table] ?? [];
    const q = {
      select: () => q,
      limit: (n: number) => { rows = rows.slice(0, n); return q; },
      eq: (key: string, value: unknown) => { rows = rows.filter((r) => r[key] === value); return q; },
      in: (key: string, values: unknown[]) => { rows = rows.filter((r) => values.includes(r[key])); return q; },
      maybeSingle: async () => ({ data: rows[0] ?? null }),
      then: (resolve: (v: { data: Record<string, unknown>[] }) => unknown) => Promise.resolve(resolve({ data: rows })),
    };
    return q;
  } },
}));
vi.mock("./email-templates/send-email", () => ({ sendTemplateEmail: state.send }));
import { sendVenueOrderNotice, sendVenueReservationNotice } from "./venue-emails.server";

beforeEach(() => {
  state.send.mockReset().mockResolvedValue({ sent: true });
  state.rows = {
    restaurants: [{ id: "venue", name: "Casa", email: "geral@casa.pt", default_lang: "pt", timezone: "Europe/Lisbon" }],
    venue_notification_preferences: [{ restaurant_id: "venue", options: { email_to: "avisos@casa.pt", email_reservation_pending: true, email_reservation_confirmed: true, email_table_orders: true, email_takeaway_orders: true } }],
    reservations: [{ id: "booking", restaurant_id: "venue", source: "online", status: "pending", name: "Ana", party: 2, starts_at: new Date(Date.now() + 86400000).toISOString(), created_at: new Date().toISOString() }],
    table_orders: [{ id: "order", restaurant_id: "venue", order_type: "table", status: "new", table_label: "Mesa 2", items: [{ name: "Sopa", qty: 2 }], total: 5, created_at: new Date().toISOString() }],
  };
});

describe("state-driven email to the venue", () => {
  for (const status of ["pending", "confirmed"]) it(`notifies an online booking in ${status} and uses the stored address`, async () => {
    state.rows["reservations"]![0]!["status"] = status;
    expect((await sendVenueReservationNotice("booking")).sent).toBe(true);
    expect(state.send).toHaveBeenCalledWith("venue-reservation", "avisos@casa.pt", expect.objectContaining({ idempotencyKey: "venue-reservation-booking" }));
  });
  it("does not notify a reservation entered by staff", async () => {
    state.rows["reservations"]![0]!["source"] = "staff";
    expect(await sendVenueReservationNotice("booking")).toEqual({ sent: false, reason: "not_ready" });
    expect(state.send).not.toHaveBeenCalled();
  });
  it("does not replay old online bookings", async () => {
    state.rows["reservations"]![0]!["created_at"] = new Date(Date.now() - 3600000).toISOString();
    expect(await sendVenueReservationNotice("booking")).toEqual({ sent: false, reason: "not_ready" });
    expect(state.send).not.toHaveBeenCalled();
  });
  for (const type of ["table", "takeaway"]) it(`respects the email choice for ${type} orders independently`, async () => {
    state.rows["table_orders"]![0]!["order_type"] = type;
    const key = type === "table" ? "email_table_orders" : "email_takeaway_orders";
    state.rows["venue_notification_preferences"]![0]!["options"] = { [key]: false };
    expect(await sendVenueOrderNotice("order")).toEqual({ sent: false, reason: "disabled" });
    expect(state.send).not.toHaveBeenCalled();
    state.rows["venue_notification_preferences"]![0]!["options"] = { [key]: true };
    expect((await sendVenueOrderNotice("order")).sent).toBe(true);
    expect(state.send).toHaveBeenCalledWith("venue-order", "geral@casa.pt", expect.objectContaining({ idempotencyKey: "venue-order-order" }));
  });
  it("keeps the same key when a trigger repeats, for the email service to deduplicate", async () => {
    await sendVenueOrderNotice("order");
    await sendVenueOrderNotice("order");
    expect(state.send.mock.calls.map((call) => call[2].idempotencyKey)).toEqual(["venue-order-order", "venue-order-order"]);
  });
  it("treats a suppressed recipient as a normal non-send", async () => {
    state.send.mockResolvedValue({ sent: false, reason: "recipient_suppressed" });
    expect(await sendVenueOrderNotice("order")).toMatchObject({ sent: false, reason: "suppressed" });
    expect(state.send).toHaveBeenCalledTimes(1);
  });
});
