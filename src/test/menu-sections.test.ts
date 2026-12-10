import { describe, expect, it } from "vitest";
import { areaForItem, areaItems, coverGeometry, guidedItemStyle, reorderAreaItems } from "@/lib/menu-sections";
import { resolvedStyle } from "@/lib/text-styles";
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
