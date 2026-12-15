import { describe, expect, it } from "vitest";
import { customDailyTitle, activeDaily, dailyCategory, dailyTitle, withDailyTitle,
  activeDailyIds, dailyHistory, isDaily, lastServed, venueToday } from "@/lib/daily-dishes";

const days = [
  { dish_id: "bacalhau", day: "2026-12-13" },
  { dish_id: "bacalhau", day: "2026-12-10" },
  { dish_id: "vitela", day: "2026-12-14" },
  { dish_id: "sopa", day: "2026-12-12" },
];
const dishes = [
  { id: "bacalhau", category_id: null, name: "Bacalhau com natas" },
  { id: "vitela", category_id: null, name: "Vitela assada" },
  { id: "sopa", category_id: null, name: "Sopa do dia" },
  { id: "novo", category_id: null, name: "Arroz de pato" },
  { id: "bife", category_id: "carnes", name: "Bife" },
];

describe("daily dishes", () => {
  it("must be activated every day: yesterday's activation does not carry over", () => {
    expect([...activeDailyIds(days, "2026-12-14")]).toEqual(["vitela"]);
    expect(activeDailyIds(days, "2026-12-15").size).toBe(0);
  });
  it("keeps older dishes in the history, most recently served first", () => {
    const history = dailyHistory(dishes, days, "2026-12-14");
    expect(history.map((h) => h.dish.id)).toEqual(["bacalhau", "sopa", "novo"]);
    expect(history[0]?.last).toBe("2026-12-13");
    expect(history[0]?.times).toBe(2);
    expect(history[2]?.last).toBeNull();
  });
  it("leaves dishes that sit in a category out of the daily dishes", () => {
    expect(isDaily({ category_id: "carnes" })).toBe(false);
    expect(dailyHistory(dishes, days, "2026-12-14").some((h) => h.dish.id === "bife")).toBe(false);
  });
  it("reports the last day served before today", () => {
    expect(lastServed(days, "vitela", "2026-12-14")).toBeNull();
    expect(lastServed(days, "bacalhau", "2026-12-14")).toBe("2026-12-13");
  });
  it("lets the venue rename the section and falls back to the default name", () => {
    expect(dailyTitle({}, "pt")).toBe("Especiais do dia");
    const renamed = withDailyTitle({ "category:__daily": { color: "#111" }, page: { color: "#fff" } }, "  Menu do dia ");
    expect(dailyTitle(renamed, "pt")).toBe("Menu do dia");
    expect(dailyTitle(renamed, "en")).toBe("Menu do dia");
    expect(renamed["category:__daily"]).toEqual({ color: "#111", text: "Menu do dia" });
    expect(renamed["page"]).toEqual({ color: "#fff" });
    const reset = withDailyTitle(renamed, " ");
    expect(customDailyTitle(reset)).toBe("");
    expect(dailyTitle(reset, "en")).toBe("Daily specials");
  });
  it("uses the venue's calendar day", () => {
    const late = new Date("2026-12-14T23:30:00Z");
    expect(venueToday("Europe/Lisbon", late)).toBe("2026-12-14");
    expect(venueToday("Asia/Tokyo", late)).toBe("2026-12-15");
  });
  it("shows only today's activated daily dishes, as a category placed first", () => {
    const dishes = [{ id: "a", category_id: null }, { id: "b", category_id: null }, { id: "c", category_id: "sopas" }];
    expect(activeDaily(dishes, ["a", "c"]).map((d) => d.id)).toEqual(["a"]);
    expect(activeDaily(dishes, [])).toEqual([]);
    const cat = dailyCategory({ "category:__daily": { text: "Menu do dia" } }, "venue", "menu");
    expect(cat).toMatchObject({ id: "__daily", menu_id: "menu", name: "Menu do dia", position: -1 });
    expect(dailyCategory({}, "venue", "menu").name).toBe("Especiais do dia");
  });
});
