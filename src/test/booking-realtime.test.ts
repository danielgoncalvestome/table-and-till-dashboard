import { describe, expect, it } from "vitest";
import { bookingQueryKeys, bookingTopic } from "@/lib/booking-realtime";

describe("booking realtime invalidation", () => {
  it("refreshes public booking information and available slots", () => {
    const keys = bookingQueryKeys("casa-do-largo");
    expect(keys).toContainEqual(["book-info", "casa-do-largo"]);
    expect(keys).toContainEqual(["slots", "casa-do-largo"]);
    expect(keys).not.toContainEqual(["reservations", "restaurant-id"]);
  });

  it("refreshes every dashboard reservation and availability cache", () => {
    const keys = bookingQueryKeys("casa-do-largo", "restaurant-id");
    for (const key of ["reservations", "reservations-range", "booking-availability", "pending-reservations", "res-intel", "an-res", "waitlist", "tables", "zones"]) {
      expect(keys).toContainEqual([key, "restaurant-id"]);
    }
  });

  it("does not refetch unrelated orders when a reservation changes", () => {
    expect(bookingQueryKeys("casa-do-largo", "restaurant-id")).not.toContainEqual(["orders", "restaurant-id"]);
  });

  it("uses one shared private topic per restaurant", () => {
    expect(bookingTopic("casa-do-largo")).toBe("booking:casa-do-largo");
  });
});
