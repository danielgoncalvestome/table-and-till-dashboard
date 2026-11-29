import { describe, expect, it } from "vitest";
import { isResSection, resSectionsFor } from "@/lib/reservation-sections";

describe("secções de reservas", () => {
  it("tem as sete secções por esta ordem", () => {
    expect(resSectionsFor(true).map(([k]) => k)).toEqual([
      "list",
      "agenda",
      "wait",
      "clients",
      "stats",
      "tables",
      "confirmations",
    ]);
  });

  it("esconde Mesas e zonas a quem não pode editar a sala", () => {
    expect(resSectionsFor(false).map(([k]) => k)).toEqual([
      "list",
      "agenda",
      "wait",
      "clients",
      "stats",
      "confirmations",
    ]);
  });

  it("esconde confirmações quando a confirmação manual está desligada", () => {
    expect(resSectionsFor(true, false).map(([key]) => key)).not.toContain("confirmations");
  });

  it("só aceita secções conhecidas", () => {
    expect(isResSection("wait")).toBe(true);
    expect(isResSection("nope")).toBe(false);
    expect(isResSection(undefined)).toBe(false);
  });
});
