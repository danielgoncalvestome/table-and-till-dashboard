import { describe, expect, it } from "vitest";
import { menuText, textStyle } from "./text-styles";

describe("essential menu typography", () => {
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