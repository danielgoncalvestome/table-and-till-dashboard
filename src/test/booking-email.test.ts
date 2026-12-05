import { describe, expect, it } from "vitest";
import { validBookingEmail } from "@/lib/booking-rules";

describe("online booking email", () => {
  it("is required", () => {
    expect(validBookingEmail("")).toBe(false);
    expect(validBookingEmail("   ")).toBe(false);
  });
  it("must be in email format", () => {
    expect(validBookingEmail("miguel@exemplo.pt")).toBe(true);
    expect(validBookingEmail(" ana.silva+mesa@mail.example.com ")).toBe(true);
    for (const bad of ["miguel", "miguel@", "@exemplo.pt", "miguel@exemplo", "miguel @exemplo.pt", "a@b@c.pt", "miguel@exemplo."]) expect(validBookingEmail(bad)).toBe(false);
  });
});
