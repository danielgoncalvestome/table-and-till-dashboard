import { describe, expect, it } from "vitest";
import { FEATURED, FEATURED_NAME, featuredBlock, productsBlock, resetFeatured } from "@/lib/text-styles";

describe("recommended strip", () => {
  it("starts as a strip of 160px cards with 4:3 photos", () => {
    const b = featuredBlock({});
    expect(b).toMatchObject({ hidden: false, layout: "carousel", names: true });
    expect(b.vars).toEqual({ "--featured-w": "160px", "--featured-gap": "12px", "--featured-aspect": "4 / 3", "--featured-radius": "4px" });
  });
  it("reads its own settings", () => {
    const b = featuredBlock({ [FEATURED]: { productLayout: "grid3", scale: 150, gap: 20, aspect: "square", radius: 16, hidden: true }, [FEATURED_NAME]: { hidden: true } });
    expect(b).toMatchObject({ hidden: true, layout: "grid3", names: false });
    expect(b.vars).toEqual({ "--featured-w": "240px", "--featured-gap": "20px", "--featured-aspect": "1 / 1", "--featured-radius": "16px" });
  });
  it("is independent of the products block", () => {
    const products = { products: { scale: 120, aspect: "wide" as const, radius: 30 }, page: { productLayout: "grid2" as const, gap: 40 } };
    expect(featuredBlock(products)).toEqual(featuredBlock({}));
    expect(productsBlock({ [FEATURED]: { productLayout: "grid3", scale: 150, radius: 16 } })).toEqual(productsBlock({}));
  });
  it("resets only the strip", () => {
    const styles = { [FEATURED]: { scale: 150 }, [FEATURED_NAME]: { size: 20 }, featured: { color: "#ff0000" }, products: { scale: 120 }, dish: { size: 18 } };
    expect(resetFeatured(styles)).toEqual({ products: { scale: 120 }, dish: { size: 18 } });
  });
});
