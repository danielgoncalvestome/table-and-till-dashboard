import { describe, expect, it } from "vitest";
import { alertInstant, insightAllowed, validAlert } from "./notification-rules";

describe("venue notifications", () => {
  it("disabled intelligence/statistics never sends a suggestion", () => {
    expect(insightAllowed(false, null, 0)).toBe(false);
    expect(insightAllowed(false, 0, 3600000)).toBe(false);
  });
  it("spaces occasional suggestions by thirty minutes", () => {
    expect(insightAllowed(true, 0, 1799999)).toBe(false);
    expect(insightAllowed(true, 0, 1800000)).toBe(true);
  });
  it("converts a scheduled hour in Lisbon, including summer time", () => {
    expect(alertInstant("2026-12-03", "19:00")).toBe("2026-12-03T19:00:00.000Z");
    expect(alertInstant("2026-07-03", "19:00")).toBe("2026-07-03T18:00:00.000Z");
  });
  it("requires future time and alert text", () => {
    const now = Date.parse("2026-12-03T18:00:00Z");
    expect(validAlert("Reunião da equipa", "2026-12-03T19:00:00Z", now)).toBe(true);
    expect(validAlert("", "2026-12-03T19:00:00Z", now)).toBe(false);
    expect(validAlert("Reunião", "2026-12-03T17:00:00Z", now)).toBe(false);
  });
});