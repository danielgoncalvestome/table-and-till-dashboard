import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MenuExperiences } from "@/components/menu/MenuExperiences";
import type { LayoutProps } from "@/components/menu/MenuLayouts";
import { applyMenuTemplate, type MenuDesign } from "@/lib/menu-design";
import { layoutOf } from "@/lib/menu";

afterEach(cleanup);
const items = [
  { id: "one", name: "Tosta", description: "Abacate", price: 7.8, available: true, dietary: ["vegetarian"] },
  { id: "two", name: "Café", description: "Arábica", price: 2.4, available: false },
];
function props(layout: LayoutProps["layout"] = "stories"): LayoutProps {
  return { layout, r: { name: "Exemplo", text_styles: {} }, lang: "pt", cats: [{ id: "food", name: "Comida" }, { id: "drink", name: "Bebidas" }], featured: [], dishesOf: (id) => id === "food" ? [items[0]] : [items[1]], q: "", setQ: vi.fn(), qtyOf: () => 0, add: vi.fn(), remove: vi.fn(), open: vi.fn(), ratingOf: () => undefined, langSwitch: null, contacts: null, menuTabs: null, u: { search: "Pesquisar no menu", featured: "Recomendados", sold: "Esgotado", none: "Sem resultados." } };
}
describe("interactive menu models", () => {
  it.each(["stories", "deck"] as const)("%s has manual bounded navigation, without advancing on add", (layout) => {
    const p = props(layout); render(<MenuExperiences {...p} />);
    expect(screen.getByRole("button", { name: "Produto anterior" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar Tosta" }));
    expect(p.add).toHaveBeenCalledOnce();
    expect(p.add).toHaveBeenCalledWith(items[0]);
    expect(screen.getByRole("status")).toHaveTextContent("1 / 2");
    fireEvent.click(screen.getByRole("button", { name: "Produto seguinte" }));
    expect(screen.getByRole("heading", { name: "Café" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Produto seguinte" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Adicionar Café" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Comida" }));
    expect(screen.getByRole("status")).toHaveTextContent("1 / 1");
  });
  it.each(["newspaper", "bento"] as const)("%s opens real products and filters categories", (layout) => {
    const p = props(layout); render(<MenuExperiences {...p} />);
    fireEvent.click(screen.getByRole("button", { name: /Tosta Abacate/ }));
    expect(p.open).toHaveBeenCalledWith(items[0]);
    fireEvent.click(screen.getByRole("button", { name: "Bebidas" }));
    expect(screen.queryByRole("heading", { name: "Tosta" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Café" })).toBeVisible();
  });
  it("keeps edited text and empty results", () => {
    const p = props(); p.r.text_styles = { dish: { text: "Nome editado" } };
    const { rerender } = render(<MenuExperiences {...p} />);
    expect(screen.getByRole("heading", { name: "Nome editado" })).toBeVisible();
    rerender(<MenuExperiences {...p} dishesOf={() => []} />);
    expect(screen.getByText("Sem resultados.")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Produto seguinte" })).not.toBeInTheDocument();
  });
  it("switches models without losing content edits, removing the old grid override", () => {
    const design: MenuDesign = { primary_color: "", background_color: "", accent_color: "", font: "system", template: "minimalist", logo_url: "logo", cover_url: "cover", cover_color: "", text_styles: { page: { productLayout: "grid3", gap: 24 }, dish: { size: 19 }, "custom:one": { text: "Texto meu" } } };
    for (const [id, layout] of [["historias", "stories"], ["jornal", "newspaper"], ["cartas", "deck"], ["mosaico", "bento"]]) {
      const next = applyMenuTemplate(design, id!);
      expect(layoutOf(next.template)).toBe(layout);
      expect(next.text_styles["page"]).toEqual({ gap: 24 });
      expect(next.text_styles["dish"]).toEqual({ size: 19 });
      expect(next.text_styles["custom:one"]?.text).toBe("Texto meu");
      expect(next.logo_url).toBe("logo");
      expect(next.cover_url).toBe("cover");
    }
    expect(design.text_styles["page"]?.productLayout).toBe("grid3");
  });
});