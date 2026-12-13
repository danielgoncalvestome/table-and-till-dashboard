import { describe, expect, it } from "vitest";
import { muteDeadline, notificationsMuted, notificationMuteUntil } from "./notification-mute";

describe("notification silence", () => {
  const now = Date.parse("2026-12-13T10:29:00Z");
  it("lasts exactly eight hours, then expires", () => {
    const until = muteDeadline("8h", "Europe/Lisbon", now);
    expect(until).toBe("2026-12-13T18:29:00.000Z");
    expect(notificationsMuted(until, Date.parse(until) - 1)).toBe(true);
    expect(notificationsMuted(until, Date.parse(until))).toBe(false);
  });
  it("today ends at the next venue midnight, including summer time", () => {
    expect(muteDeadline("today", "Europe/Lisbon", now)).toBe("2026-12-14T00:00:00.000Z");
    expect(muteDeadline("today", "Europe/Lisbon", Date.parse("2026-07-03T22:30:00Z"))).toBe("2026-07-03T23:00:00.000Z");
  });
  it("this week ends at the next Monday, even on Monday", () => {
    expect(muteDeadline("week", "Europe/Lisbon", now)).toBe("2026-12-14T00:00:00.000Z");
    expect(muteDeadline("week", "Europe/Lisbon", Date.parse("2026-12-14T10:00:00Z"))).toBe("2026-12-21T00:00:00.000Z");
  });
  it("indefinite silence stays on until explicitly resumed", () => {
    expect(muteDeadline("forever", "Europe/Lisbon", now)).toBe("forever");
    expect(notificationsMuted("forever", now + 365 * 86400000)).toBe(true);
    expect(notificationsMuted(null, now)).toBe(false);
  });
  it("ignores invalid and expired saved values without changing other preferences", () => {
    expect(notificationMuteUntil({ email_support: true, mute_until: "forever" })).toBe("forever");
    expect(notificationMuteUntil({ mute_until: false })).toBe(null);
    expect(notificationsMuted("invalid", now)).toBe(false);
    expect(notificationsMuted("2026-12-01T00:00:00Z", now)).toBe(false);
  });
});
