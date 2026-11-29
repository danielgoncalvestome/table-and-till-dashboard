import { describe, it, expect } from "vitest";
import { dayLoad } from "@/lib/reservation-calendar";
const day = new Date("2026-11-30T00:00:00").getTime();
const r = (party: number) => ({ id: "x", status: "confirmed", party, starts_at: new Date(day + 13 * 3600e3).toISOString(), ends_at: new Date(day + 15 * 3600e3).toISOString() }) as never;
describe("dayLoad", () => {
  it("closed when weekday not open", () => expect(dayLoad([], 10, day, 12, 23, 1, [2, 3])).toBe("closed"));
  it("free under 80%", () => expect(dayLoad([r(7)], 10, day, 12, 23, 1, [])).toBe("free"));
  it("busy at 80%+", () => expect(dayLoad([r(8)], 10, day, 12, 23, 1, [])).toBe("busy"));
  it("full at 100%", () => expect(dayLoad([r(10)], 10, day, 12, 23, 1, [])).toBe("full"));
});
