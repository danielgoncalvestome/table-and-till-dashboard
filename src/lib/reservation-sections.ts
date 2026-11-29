// Sections of the reservations workspace. Shared by the page and the workspace bar.
export const RES_SECTIONS = [
  ["list", "Reservas"],
  ["agenda", "Agenda"],
  ["wait", "Espera"],
  ["clients", "Clientes"],
  ["stats", "Estatísticas"],
  ["tables", "Mesas e zonas"],
  ["confirmations", "Por confirmar"],
] as const;

export type ResSection = (typeof RES_SECTIONS)[number][0];

export const isResSection = (value: unknown): value is ResSection =>
  RES_SECTIONS.some(([key]) => key === value);

// "Mesas e zonas" is structural: only people who may edit the room see it.
export function resSectionsFor(canEditRoom: boolean, manualConfirmation = true, simple = false): readonly (typeof RES_SECTIONS)[number][] {
  return RES_SECTIONS.filter(([key]) => (key !== "tables" || (canEditRoom && !simple)) && (key !== "confirmations" || manualConfirmation));
}
