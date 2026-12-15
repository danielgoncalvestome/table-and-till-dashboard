import { describe, expect, it } from "vitest";
import { dishImages, moveImage, splitImages } from "@/lib/dish-images";

describe("dish images", () => {
  it("lists the main photo first, then the gallery", () => {
    expect(dishImages("a", ["b", "c"])).toEqual(["a", "b", "c"]);
    expect(dishImages(null, ["b"])).toEqual(["b"]);
    expect(dishImages("a", ["a", "b"])).toEqual(["a", "b"]);
  });
  it("saves the first image as the main photo", () => {
    expect(splitImages(["b", "a", "c"])).toEqual({ image_url: "b", gallery: ["a", "c"] });
    expect(splitImages([])).toEqual({ image_url: null, gallery: [] });
  });
  it("dragging an image to the front makes it the main photo", () => {
    const moved = moveImage(["a", "b", "c"], 2, 0);
    expect(moved).toEqual(["c", "a", "b"]);
    expect(splitImages(moved).image_url).toBe("c");
    expect(moveImage(["a", "b"], 0, 5)).toEqual(["a", "b"]);
  });
});
