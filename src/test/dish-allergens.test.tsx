import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DishDetail } from "@/components/menu/DishDetail";
import { I18nProvider } from "@/lib/i18n";

describe("allergen information without a confirmation workflow", () => {
  it("shows the selected allergens even when the legacy confirmation is false", () => {
    const dish = { id: "dish", name: "Produto", price: 5, available: true, description: "", ingredients: "", allergens: ["gluten", "milk"], allergens_verified: false, dietary: [], gallery: [], modifiers: [] };
    const html = renderToStaticMarkup(<I18nProvider><DishDetail dish={dish} data={{ r: { text_styles: {} }, ratings: [], recs: [], dishes: [dish] }} lang="pt" preview onOpen={() => {}} onRated={() => {}} onClose={() => {}} /></I18nProvider>);
    expect(html).toContain("Glúten · Leite");
    expect(html).not.toContain("por confirmar");
  });
});
