import { describe, expect, it } from "vitest";
import { MENU_LANGS, needsTranslation, pickMenuLang, translatedText, translationValue, uiLang } from "@/lib/menu-langs";

const full = { en: "Soup", es: "Sopa", fr: "Soupe", de: "Suppe", it: "Zuppa" };

describe("menu languages", () => {
  it("offers Portuguese plus English, Spanish, French, German and Italian", () => expect([...MENU_LANGS]).toEqual(["pt", "en", "es", "fr", "de", "it"]));
  it("picks the saved language, then the browser's, then Portuguese", () => {
    expect(pickMenuLang("de", "fr-FR")).toBe("de");
    expect(pickMenuLang(null, "fr-FR")).toBe("fr");
    expect(pickMenuLang("xx", "ja-JP")).toBe("pt");
  });
  it("falls back to English for interface texts", () => { expect(uiLang("pt")).toBe("pt"); expect(uiLang("it")).toBe("en"); });
  it("asks for a translation when the text is new, changed or incomplete", () => {
    expect(needsTranslation("Sopa do dia", {})).toBe(true);
    expect(needsTranslation("Sopa do dia", { en: "Soup of the day" })).toBe(true);
    expect(needsTranslation("Sopa do dia", { ...full, _src: "Sopa" })).toBe(true);
    expect(needsTranslation("Sopa", { ...full, _src: "Sopa" })).toBe(false);
    expect(needsTranslation("  ", {})).toBe(false);
    expect(needsTranslation(null, {})).toBe(false);
  });
  it("stores a translation only when every language came back", () => {
    expect(translationValue("Sopa", full)).toEqual({ ...full, _src: "Sopa" });
    expect(translationValue("Sopa", { ...full, it: " " })).toBeNull();
  });
  it("shows the translation only while it matches the current wording", () => {
    expect(translatedText("Sopa", { ...full, _src: "Sopa" }, "de")).toBe("Suppe");
    expect(translatedText("Caldo verde", { ...full, _src: "Sopa" }, "de")).toBe("Caldo verde");
    expect(translatedText("Sopa", {}, "es")).toBe("Sopa");
    expect(translatedText("Sopa", { ...full, _src: "Sopa" }, "pt")).toBe("Sopa");
  });
});
