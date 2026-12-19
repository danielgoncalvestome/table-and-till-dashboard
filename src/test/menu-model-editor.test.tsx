import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MenuVisualEditor } from "@/components/menu/MenuVisualEditor";
import type { MenuDesign } from "@/lib/menu-design";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe("menu model picker", () => {
  it("makes all four models available from the floating Models window", () => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    const f: MenuDesign = { template: "minimalist", primary_color: "#18352B", background_color: "#F6F3EC", accent_color: "#8FA68E", font: "serif", logo_url: "", cover_url: "", cover_color: "", text_styles: { page: { productLayout: "grid3" }, dish: { size: 22 } } };
    const change = vi.fn();
    render(<MenuVisualEditor f={f} editing onChange={change} onUpload={async () => ""} uploading={false}><div data-menu-section="products" /></MenuVisualEditor>);
    fireEvent.click(screen.getByRole("button", { name: "Modelos" }));
    const picker = within(screen.getByRole("complementary", { name: "Paletas" }));
    for (const [name, id] of [["Histórias", "historias"], ["Jornal", "jornal"], ["Cartas", "cartas"], ["Mosaico", "mosaico"]]) {
      fireEvent.click(picker.getByRole("button", { name: name! }));
      const result = change.mock.lastCall?.[0] as MenuDesign;
      expect(result.template).toBe(id);
      expect(result.text_styles["dish"]?.size).toBe(22);
      expect(result.text_styles["page"]?.productLayout).toBeUndefined();
    }
  });
});