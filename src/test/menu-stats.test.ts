import { describe, expect, it } from "vitest";
import { dailyViews, peakIndex, ratingOverview, shares, trendPct } from "@/lib/menu-stats";

const view = (created_at: string) => ({ event_type: "menu_view", created_at });
const now = Date.parse("2026-12-04T15:00:00Z");

describe("menu statistics", () => {
  it("counts menu visits per day and compares with the period before", () => {
    const events = [view("2026-12-04T10:00:00Z"), view("2026-12-04T12:00:00Z"), view("2026-12-02T12:00:00Z"), view("2026-11-27T12:00:00Z"), { event_type: "dish_view", created_at: "2026-12-04T10:00:00Z" }];
    const week = dailyViews(events, 7, now);
    expect(week.days.map((d) => d.views)).toEqual([0, 0, 0, 0, 1, 0, 2]);
    expect(week.days.at(-1)?.date).toBe("2026-12-04");
    expect(week.total).toBe(3);
    expect(week.previous).toBe(1);
  });
  it("has no previous period when the history does not cover it", () => {
    expect(dailyViews([], 30, now).previous).toBeNull();
  });
  it("shows the change in percent only when there is something to compare with", () => {
    expect(trendPct(30, 20)).toBe(50);
    expect(trendPct(10, 20)).toBe(-50);
    expect(trendPct(10, 0)).toBeNull();
    expect(trendPct(10, null)).toBeNull();
  });
  it("finds the busiest slot, and none when all are empty", () => {
    expect(peakIndex([0, 3, 9, 2])).toBe(2);
    expect(peakIndex([0, 0])).toBeNull();
  });
  it("splits groups into shares and folds the tail into other", () => {
    expect(shares([["pt", 6], ["en", 3], ["es", 1]], 2)).toEqual([{ key: "pt", count: 6, pct: 60 }, { key: "en", count: 3, pct: 30 }, { key: "other", count: 1, pct: 10 }]);
    expect(shares([])).toEqual([]);
  });
  it("weights the overall rating by the number of ratings", () => {
    expect(ratingOverview([{ avg_stars: 5, total: 1 }, { avg_stars: 4, total: 3 }])).toEqual({ total: 4, avg: 4.25 });
    expect(ratingOverview([])).toEqual({ total: 0, avg: null });
  });
});
