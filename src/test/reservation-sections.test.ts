import { describe, expect, it } from "vitest";
import { isResSection, resSectionsFor } from "@/lib/reservation-sections";

describe("secções de reservas", () => {
  it("tem as sete secções por esta ordem", () => {
    expect(resSectionsFor(true).map(([k, l]) => `${k}:${l}`)).toEqual([
      "list:Reservas",
      "agenda:Agenda",
      "wait:Espera",
      "clients:Clientes",
      "stats:Estatísticas",
      "tables:Mesas e zonas",
      "settings:Regras",
    ]);
  });

  it("esconde Mesas e zonas a quem não pode editar a sala", () => {
    expect(resSectionsFor(false).map(([k]) => k)).toEqual([
      "list",
      "agenda",
      "wait",
      "clients",
      "stats",
      "settings",
    ]);
  });

  it("só aceita secções conhecidas", () => {
    expect(isResSection("wait")).toBe(true);
    expect(isResSection("nope")).toBe(false);
    expect(isResSection(undefined)).toBe(false);
  });
});
