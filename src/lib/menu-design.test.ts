import { describe, expect, it } from "vitest";
import { recordDesign, undoDesign, redoDesign, revealMenuItems, type DesignHistory, type MenuDesign } from "./menu-design";

const design: MenuDesign = { primary_color: "", background_color: "", accent_color: "", font: "", template: "minimalist", logo_url: "", cover_url: "", cover_color: "", text_styles: {} };
const initial: DesignHistory = { past: [], current: { menu: design, reservas: design }, future: [] };
describe("visual menu editing history", () => {
  it("shows all hidden elements while preserving their positions and appearance", () => {
    const visible = revealMenuItems({ name: { hidden: true, x: 180 }, cover: { hidden: true, height: 160 } });
    expect(visible["name"]).toEqual({ hidden: false, x: 180 });
    expect(visible["cover"]).toEqual({ hidden: false, height: 160 });
  });
  it("undoes and redoes a change without altering the booking draft", () => {
    const edited = recordDesign(initial, { ...initial.current, menu: { ...design, text_styles: { name: { text: "Novo nome" } } } });
    expect(undoDesign(edited).current.menu.text_styles).toEqual({});
    expect(redoDesign(undoDesign(edited)).current.menu.text_styles["name"]?.text).toBe("Novo nome");
    expect(edited.current.reservas).toEqual(design);
  });
  it("coalesces a continuous gesture into one reversible change", () => {
    const one = recordDesign(initial, { ...initial.current, menu: { ...design, logo_url: "first" } });
    const two = recordDesign(one, { ...one.current, menu: { ...design, logo_url: "last" } }, true);
    expect(two.past).toHaveLength(1);
    expect(undoDesign(two).current.menu.logo_url).toBe("");
  });
  it("clears redo when a new edit branches off an undone change", () => {
    const edited = recordDesign(initial, { ...initial.current, menu: { ...design, logo_url: "first" } });
    const branch = recordDesign(undoDesign(edited), { ...initial.current, menu: { ...design, cover_url: "new" } });
    expect(branch.future).toEqual([]);
    expect(redoDesign(branch).current.menu.cover_url).toBe("new");
  });
});