import { describe, expect, it } from "vitest";
import { areaForItem, areaItems, coverGeometry, detailBackdrop, detailGallery, detailHeader, detailItemStyle, detailRating, guidedItemStyle, itemAlign, navMode, openCategory, reorderAreaItems, sectionItemStyle } from "@/lib/menu-sections";
import { resolvedStyle, textStyle } from "@/lib/text-styles";
import type { TextStyles } from "@/lib/text-styles";

describe("guided menu sections", () => {
  it("keeps logo in cover, quick actions in header and every product part in one block", () => {
    expect(areaForItem("logo", {})).toBe("cover");
    expect(areaForItem("contacts", {})).toBe("header");
    for (const id of ["card:p", "image:p", "dish:p", "price:p", "section:c", "category:c"]) expect(areaForItem(id, {})).toBe("products");
  });
  it("maps old top and bottom custom blocks without duplicating or discarding them", () => {
    const styles: TextStyles = { "custom:a": { element: "text", placement: "top" }, "custom:b": { element: "text", placement: "bottom" } };
    expect(areaItems(styles, "header")).toContain("custom:a");
    expect(areaItems(styles, "header")).not.toContain("custom:b");
    expect(areaItems(styles, "footer")).toContain("custom:b");
  });
  it("uses the explicit destination when moving an old block to another section", () => {
    expect(areaForItem("custom:a", { "custom:a": { element: "text", placement: "top", section: "footer" } })).toBe("footer");
  });
  it("reorders header elements without moving them freely or changing their styling", () => {
    const styles: TextStyles = { search: { color: "#123456", width: 70 } };
    const next = reorderAreaItems(styles, "header", "contacts", "search");
    const list = areaItems(next, "header");
    expect(list.indexOf("contacts")).toBeLessThan(list.indexOf("search"));
    expect(next["search"]).toMatchObject({ color: "#123456", width: 70 });
    expect(styles["contacts"]).toBeUndefined();
  });
  it("does not reorder products, the cover, or elements from another section", () => {
    const styles: TextStyles = {};
    expect(reorderAreaItems(styles, "products", "card:a", "card:b")).toBe(styles);
    expect(reorderAreaItems(styles, "cover", "cover", "logo")).toBe(styles);
    expect(reorderAreaItems(styles, "header", "contacts", "footer_info")).toBe(styles);
  });
  it("makes cover pinning optional, clamps geometry and uses a preset logo position", () => {
    expect(coverGeometry({}).sticky).toBe(false);
    expect(coverGeometry({ cover: { height: 250, sticky: true }, logo: { width: 40, anchor: "bottom-right" } })).toEqual({ height: 250, sticky: true, logoSize: 40, logoPosition: "bottom-right" });
    expect(coverGeometry({ cover: { height: 9999 }, logo: { width: 9999 } })).toMatchObject({ height: 400, logoSize: 80, logoPosition: "center" });
  });
  it("ignores legacy free positions and per-product sizes, preserving product content", () => {
    const out = resolvedStyle({ dish: { size: 16 }, "dish:a": { x: 50, y: 90, width: 10, height: 70, size: 40, text: "Produto" } }, "dish:a");
    expect(out).toEqual({ size: 16, text: "Produto" });
    expect(resolvedStyle({ logo: { x: 50, y: 90, width: 40 } }, "logo")).toEqual({ width: 40 });
  });
  it("fits item size into the section and applies a predefined alignment", () => {
    expect(guidedItemStyle({ width: 60, align: "right", x: 900 })).toEqual({ width: "60%", alignSelf: "flex-end" });
    expect(guidedItemStyle({ width: 500 })).toMatchObject({ width: "100%" });
  });
});

describe("header and footer elements", () => {
  it("opens the menu with every category unless the venue chose one at a time", () => {
    expect(navMode({})).toBe("all");
    expect(navMode({ nav: { navMode: "single" } })).toBe("single");
    // Without the category bar nobody could change category, so they all show.
    expect(navMode({ nav: { navMode: "single", hidden: true } })).toBe("all");
    expect(openCategory(["a", "b"], null)).toBe("a");
    expect(openCategory(["a", "b"], "b")).toBe("b");
    expect(openCategory(["a", "b"], "gone")).toBe("a");
  });
  it("puts a built-in element's fill, padding and corners on its wrapper, never on the text inside", () => {
    const styles: TextStyles = { nav: { background: "#00aa00", spacing: 12, radius: 20, scale: 150, align: "center", width: 40 } };
    expect(sectionItemStyle("nav", styles["nav"])).toEqual({ width: "100%", zoom: 1.5, backgroundColor: "#00aa00", borderRadius: 20, padding: 12 });
    const link = textStyle(styles, "nav:1");
    expect(link.backgroundColor).toBeUndefined(); expect(link.padding).toBeUndefined(); expect(link.borderRadius).toBeUndefined();
    expect(itemAlign("nav", styles["nav"])).toBe("center");
    expect(itemAlign("languages", {})).toBe("right");
    expect(itemAlign("nav", {})).toBeUndefined();
    // Boxes the venue added keep a width instead of a scale.
    expect(sectionItemStyle("custom:1", { element: "button", width: 40, align: "right" })).toEqual({ width: "40%", alignSelf: "flex-end" });
  });
});

describe("guided product page", () => {
  it("lists the product header elements in order, with the venue's own elements last", () => {
    const styles: TextStyles = { "custom:n": { element: "notice", section: "detail", order: 1000 }, "custom:h": { element: "text", section: "header" } };
    expect(areaItems(styles, "detail_header")).toEqual(["detail_title", "detail_price", "detail_description", "detail_rating", "custom:n"]);
    expect(areaItems(styles, "header")).not.toContain("custom:n");
    expect(areaItems(styles, "footer")).not.toContain("custom:n");
    expect(areaForItem("custom:n", styles)).toBe("detail_header");
  });
  it("reorders product header elements without touching their styling", () => {
    const next = reorderAreaItems({ detail_price: { color: "#123456" } }, "detail_header", "detail_rating", "detail_title");
    expect(areaItems(next, "detail_header")[0]).toBe("detail_rating");
    expect(next["detail_price"]).toMatchObject({ color: "#123456" });
  });
  it("shows the header before the photos unless the venue hides or moves it", () => {
    expect(detailHeader({})).toMatchObject({ hidden: false, below: false });
    expect(detailHeader({ detail_header: { hidden: true, placement: "bottom" } })).toMatchObject({ hidden: true, below: true });
  });
  it("defaults the gallery to a featured photo with thumbnails and bounds its geometry", () => {
    expect(detailGallery({})).toMatchObject({ layout: "featured", ratio: "4 / 3", fit: "cover", hidden: false });
    expect(detailGallery({ detail_gallery: { gallery: "stack" } }).ratio).toBe("");
    expect(detailGallery({ detail_gallery: { gallery: "grid", aspect: "wide", radius: 90, gap: -4 } })).toMatchObject({ layout: "grid", ratio: "16 / 9", radius: 32, gap: 0 });
    expect(detailGallery({ detail_gallery: { aspect: "auto" } }).ratio).toBe("");
  });
  it("puts the first photo behind the header only when asked, and takes it out of the gallery", () => {
    const photos = ["a.jpg", "b.jpg"];
    expect(detailBackdrop({}, photos)).toEqual({ image: "", photos });
    expect(detailBackdrop({ detail_header: { imageUrl: "up.jpg" } }, photos)).toEqual({ image: "up.jpg", photos });
    expect(detailBackdrop({ detail_header: { imageUrl: "up.jpg", photoBg: true } }, photos)).toEqual({ image: "a.jpg", photos: ["b.jpg"] });
    // No photo to use: fall back to the uploaded image.
    expect(detailBackdrop({ detail_header: { imageUrl: "up.jpg", photoBg: true } }, [])).toEqual({ image: "up.jpg", photos: [] });
    expect(detailBackdrop({ detail_header: { photoBg: true, hidden: true } }, photos)).toEqual({ image: "", photos });
  });
  it("scales header texts with their size setting and keeps a width for boxes", () => {
    expect(detailItemStyle({})).toMatchObject({ fontSize: "100%" });
    expect(detailItemStyle({ scale: 150 })).toMatchObject({ fontSize: "150%" });
    expect(detailItemStyle({ scale: 900 })).toMatchObject({ fontSize: "200%" });
    expect(detailItemStyle({ element: "image", width: 60 })).toMatchObject({ width: "60%" });
    // A chosen letter size grows with the same percentage.
    expect(textStyle({ detail_title: { size: 20, scale: 150 } }, "detail_title").fontSize).toBe("30px");
  });
  it("keeps one rating element: stars to rate beside the average unless the venue chooses otherwise", () => {
    expect(areaItems({ detail_rate: { order: 0 } }, "detail_header")).not.toContain("detail_rate");
    expect(detailRating({})).toEqual({ model: "inline", buttons: true, starColor: "" });
    expect(detailRating({ detail_rating: { rating: "badge", rateButtons: false, starColor: "#ff0000" } })).toEqual({ model: "badge", buttons: false, starColor: "#ff0000" });
  });
});
