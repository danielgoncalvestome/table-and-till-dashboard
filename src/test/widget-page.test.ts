import { describe, expect, it } from "vitest";
import { pageNumbers, widgetPage } from "@/lib/widget-page";

describe("widget list arrows", () => {
  it("keeps every item accessible through bounded pages instead of scroll", () => {
    const visited = Array.from({ length: 5 }, (_, i) => widgetPage(15, 3, i))
      .flatMap(({ start, end }) => Array.from({ length: end - start }, (_, i) => start + i));
    expect(visited).toEqual(Array.from({ length: 15 }, (_, i) => i));
    expect(widgetPage(15, 3, 4)).toEqual({ page: 4, pages: 5, start: 12, end: 15 });
  });
  it("clamps the current page after items disappear or the widget changes size", () => {
    expect(widgetPage(2, 4, 10)).toEqual({ page: 0, pages: 1, start: 0, end: 2 });
    expect(widgetPage(0, 0, -1)).toEqual({ page: 0, pages: 1, start: 0, end: 0 });
  });
});

describe("widget page selector", () => {
  it("lists every page when there are few", () => {
    expect(pageNumbers(1, 0)).toEqual([0]);
    expect(pageNumbers(5, 2)).toEqual([0, 1, 2, 3, 4]);
  });
  it("keeps first, last and the pages around the current one when there are many", () => {
    expect(pageNumbers(10, 0)).toEqual([0, 1, 2, 3, null, 9]);
    expect(pageNumbers(10, 5)).toEqual([0, null, 4, 5, 6, null, 9]);
    expect(pageNumbers(10, 9)).toEqual([0, null, 6, 7, 8, 9]);
  });
});
