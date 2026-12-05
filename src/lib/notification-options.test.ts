import { describe, expect, it } from "vitest";
import { eventOption, feedbackOption, NOTIFICATION_SECTIONS, notificationEnabled, optionEnabled } from "./notification-options";

const defaults = { intelligence_enabled: true, statistics_enabled: true, options: {} };
describe("complete notification preferences", () => {
  for (const key of Object.values(NOTIFICATION_SECTIONS).flat()) {
    it(`defaults ${key} to enabled and honours its switch`, () => {
      expect(optionEnabled(defaults, key)).toBe(true);
      const disabled = key === "intelligence_enabled" || key === "statistics_enabled" ? { ...defaults, [key]: false } : { ...defaults, options: { [key]: false } };
      expect(optionEnabled(disabled, key)).toBe(false);
      expect(notificationEnabled({ ...defaults, options: { enabled: false } }, key)).toBe(false);
    });
  }
  it("keeps event notifications enabled when only floating notices are disabled", () => {
    const prefs = { ...defaults, options: { popups: false } };
    expect(optionEnabled(prefs, "popups")).toBe(false);
    expect(notificationEnabled(prefs, "reservation_pending")).toBe(true);
  });
  const cases = { "upcoming:1": "upcoming", "late-reservation:1": "late_reservation", "late-order:1": "late_order", "waitlist:1": "waitlist", "allergens:1": "allergens", "unavailable:1": "unavailable", "scheduled:1": "scheduled", "contacts:2": "contacts", "announcement:1": "announcements", "intelligence:1": "intelligence_enabled", "statistics:1": "statistics_enabled", "reservation:1:pending": "reservation_pending", "reservation:1:confirmed": "reservation_confirmed", "reservation:1:seated": "reservation_seated", "reservation:1:completed": "reservation_completed", "reservation:1:cancelled": "reservation_cancelled", "reservation:1:no_show": "reservation_no_show", "order:1:preparing": "order_preparing", "order:1:ready": "order_ready", "order:1:delivered": "order_delivered", "order:1:cancelled": "order_cancelled" };
  for (const [id, key] of Object.entries(cases)) it(`routes ${id} to its own preference`, () => { expect(eventOption(id)).toBe(key); });
  it("classifies direct action feedback independently", () => {
    expect(feedbackOption("error")).toBe("errors");
    expect(feedbackOption("success")).toBe("success");
    expect(feedbackOption("warning")).toBe("information");
  });
});