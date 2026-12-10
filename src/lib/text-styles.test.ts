import { describe, expect, it } from "vitest";
import { canHideMenuElement, menuOffset, resolvedStyle, textStyle } from "./text-styles";

describe("menu element visibility and free movement", () => {
  it("allows hiding optional items but never item blocks or names", () => {
    expect(canHideMenuElement("name")).toBe(true);
    expect(canHideMenuElement("cover")).toBe(true);
    expect(canHideMenuElement("nav:starter")).toBe(true);
    expect(canHideMenuElement("dish:1")).toBe(false);
    expect(canHideMenuElement("card:1")).toBe(false);
    expect(canHideMenuElement("detail_page")).toBe(false);
    expect(textStyle({ "card:1": { hidden: true } }, "card:1").display).not.toBe("none");
    expect(textStyle({ name: { hidden: true } }, "name").display).toBe("none");
  });
  it("preserves dragged positions beyond the old 96px limit in either direction", () => {
    expect(menuOffset(520)).toBe(520);
    expect(menuOffset(-340)).toBe(-340);
    expect(textStyle({ bk_title: { x: 520, y: -340 } }, "bk_title").transform).toBe("translate(var(--menu-safe-x, 520px), -340px)");
    // The product page is guided too: an old free position on its header never applies.
    expect(textStyle({ detail_title: { x: 520, y: -340 } }, "detail_title").transform).toBeUndefined();
    // Menu sections are guided: a free position saved on a menu item never applies.
    expect(textStyle({ nav: { x: 520, y: -340 } }, "nav").transform).toBeUndefined();
  });
  it("inherits collapsed visibility and allows an individual item to override it", () => {
    expect(resolvedStyle({ nav: { collapsed: true }, "nav:1": { collapsed: false } }, "nav:1").collapsed).toBe(false);
    expect(resolvedStyle({ nav: { collapsed: true } }, "nav:2").collapsed).toBe(true);
  });
  it("gives product header elements no background of their own, except notices and buttons", () => {
    expect(textStyle({ detail_title: { background: "#ff0000" } }, "detail_title").backgroundColor).toBeUndefined();
    expect(textStyle({ "custom:t": { element: "text", section: "detail", background: "#ff0000" } }, "custom:t").backgroundColor).toBeUndefined();
    expect(textStyle({ "custom:n": { element: "notice", section: "detail", background: "#ff0000" } }, "custom:n").backgroundColor).toBe("#ff0000");
    expect(textStyle({ detail_header: { background: "#ff0000" } }, "detail_header").backgroundColor).toBe("#ff0000");
    expect(textStyle({ "custom:t": { element: "text", section: "header", background: "#ff0000" } }, "custom:t").backgroundColor).toBe("#ff0000");
  });
});
