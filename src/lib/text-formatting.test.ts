import { describe, expect, it } from "vitest";
import { menuText, textStyle } from "./text-styles";

describe("essential menu typography", () => {
  it("keeps page sections on the central background but preserves local element fills", () => {
    for (const id of ["page", "header", "footer", "products", "cover"]) {
      expect(textStyle({ [id]: { background: "#ff0000" } }, id).backgroundColor).toBeUndefined();
    }
    expect(textStyle({ card: { background: "#ffffff" } }, "card:1").backgroundColor).toBe("#ffffff");
    expect(textStyle({ "custom:button": { background: "#18352b" } }, "custom:button").backgroundColor).toBe("#18352b");
  });
  it("applies bold without changing the product text", () => {
    expect(textStyle({ dish: { weight: 700 } }, "dish:1").fontWeight).toBe(700);
    expect(textStyle({ dish: { weight: 400 } }, "dish:1").fontWeight).toBe(400);
  });
  it("applies and removes italic", () => {
    expect(textStyle({ dish: { italic: true } }, "dish:1").fontStyle).toBe("italic");
    expect(textStyle({ dish: { italic: false } }, "dish:1").fontStyle).toBe("normal");
  });
  it("keeps legacy uppercase and supports lowercase without rewriting content", () => {
    const styles = { dish: { text: "Café Jardim", lower: true, upper: false } };
    expect(textStyle(styles, "dish:1").textTransform).toBe("lowercase");
    expect(menuText(styles, "dish:1", "")).toBe("Café Jardim");
    expect(textStyle({ dish: { upper: true } }, "dish:1").textTransform).toBe("uppercase");
    expect(textStyle({ dish: { upper: false, lower: false } }, "dish:1").textTransform).toBe("none");
    expect(textStyle({}, "dish:1").textTransform).toBeUndefined();
  });
});