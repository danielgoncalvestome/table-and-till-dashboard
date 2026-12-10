import { describe, expect, it } from "vitest";
import { colourSuggestions, recordColour } from "./colour-suggestions";

describe("shared colour suggestions", () => {
  const design = { primary_color: "#111111", background_color: "#EEEEEE", accent_color: "#c9ac5c", text_styles: { name: { color: "#123456" }, price: { color: "#123456", background: "#abcdef" } } };
  it("starts with the current design colours, then the most used ones", () => {
    expect(colourSuggestions(design).slice(0, 5)).toEqual(["#111111", "#eeeeee", "#c9ac5c", "#123456", "#abcdef"]);
  });
  it("ranks colours picked often before ahead of rarely used ones", () => {
    const history = recordColour(recordColour(recordColour({}, "#FF00FF"), "#ff00ff"), "#ff00ff");
    expect(history).toEqual({ "#ff00ff": 3 });
    expect(colourSuggestions(design, history)[3]).toBe("#ff00ff");
  });
  it("always offers twelve distinct colours and ignores invalid ones", () => {
    const list = colourSuggestions({ primary_color: "red", text_styles: null }, { nope: 4 });
    expect(list).toHaveLength(12);
    expect(new Set(list).size).toBe(12);
    expect(list[0]).toBe("#000000");
  });
});
