import { describe, expect, it } from "vitest";
import { VENUE_EMAIL_EVENTS, venueEmailAddress, venueEmailChoice, venueEmailEnabled } from "./venue-email-options";

describe("venue email notifications", () => {
  it("starts with support replies and notices on, and activity emails off", () => {
    const on = VENUE_EMAIL_EVENTS.filter((key) => venueEmailEnabled({}, key));
    expect(on).toEqual(["email_support", "email_notices"]);
  });
  for (const key of VENUE_EMAIL_EVENTS) it(`honours the venue's own choice for ${key}`, () => {
    expect(venueEmailEnabled({ [key]: true }, key)).toBe(true);
    expect(venueEmailEnabled({ [key]: false }, key)).toBe(false);
  });
  it("sends to the address the venue chose, else to the venue's contact email", () => {
    expect(venueEmailAddress({ email_to: " avisos@casa.pt " }, "geral@casa.pt")).toBe("avisos@casa.pt");
    expect(venueEmailAddress({}, "geral@casa.pt")).toBe("geral@casa.pt");
    expect(venueEmailAddress({ email_to: "" }, "geral@casa.pt")).toBe("geral@casa.pt");
  });
  it("has nowhere to send when neither address is valid", () => {
    expect(venueEmailChoice({ email_to: "not-an-email" })).toBe("");
    expect(venueEmailAddress({ email_to: "not-an-email" }, null)).toBeNull();
    expect(venueEmailAddress(null, "sem arroba")).toBeNull();
  });
});
