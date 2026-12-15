import { describe, expect, it } from "vitest";
import { dishFacts, parsePromo, promoPercent, quickCopy } from "@/lib/dish-quick";

describe("quick promotion", () => {
  it("accepts only a price above zero and below the regular price", () => {
    expect(parsePromo("8,50", 10)).toBe(8.5);
    expect(parsePromo(" 7.999 ", 10)).toBe(8);
    expect(parsePromo("10", 10)).toBeNull();
    expect(parsePromo("12", 10)).toBeNull();
    expect(parsePromo("0", 10)).toBeNull();
    expect(parsePromo("", 10)).toBeNull();
    expect(parsePromo("abc", 10)).toBeNull();
  });
  it("reports the discount as a whole percentage", () => {
    expect(promoPercent(10, 8.5)).toBe(15);
    expect(promoPercent(10, null)).toBeNull();
    expect(promoPercent(10, 10)).toBeNull();
    expect(promoPercent(0, 0)).toBeNull();
  });
});

describe("product facts", () => {
  const base = { archived: false, image_url: "a", gallery: [], allergens: [], modifiers: [], combo: null };
  const c = quickCopy("pt");
  it("shows nothing for a plain product with one photo", () => { expect(dishFacts(base, c)).toEqual([]); });
  it("lists what the product has and what it lacks", () => {
    expect(dishFacts({ ...base, archived: true, image_url: null, allergens: ["gluten"], combo: { enabled: true, basePrice: 5, steps: [{ id: "s", name: "Bebida", items: [{ dishId: "d", extra: 0 }] }] } }, c)).toEqual(["Arquivado", "Sem fotografia", "1 alergénio", "Combo"]);
    expect(dishFacts({ ...base, gallery: ["b", "c"], allergens: ["a", "b"], modifiers: [{ id: "g", name: "Molho", options: [{ id: "o", name: "Picante", price: 0 }] }] }, c)).toEqual(["3 fotografias", "2 alergénios", "1 grupo de opções"]);
  });
});
