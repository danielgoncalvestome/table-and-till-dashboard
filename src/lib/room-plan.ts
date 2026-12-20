/** Pure rules for the room plan edited on top of Room Mode: tables and decorative objects share one draft. */
export type PlanItem = {
  id: string;
  kind: "table" | "decor";
  /** Table shape or object type. */
  type: string;
  label: string;
  seats: number;
  min: number;
  max: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  color: string | null;
  zoneId: string | null;
  online: boolean;
  active: boolean;
};
export type PlanTableRow = { id: string; label: string; seats: number; min_seats: number; max_seats: number; shape: string; x: number; y: number; w: number; h: number; rotation: number; color: string | null; zone_id: string | null; online: boolean; active: boolean };
export type PlanZoneRow = { id: string; decor: unknown };

export const TABLE_SHAPES = ["round", "square", "rect"] as const;
export const ROOM_OBJECTS = [
  { type: "wall", w: 200, h: 12 },
  { type: "door", w: 70, h: 12 },
  { type: "window", w: 100, h: 8 },
  { type: "bar", w: 220, h: 50 },
  { type: "pillar", w: 30, h: 30 },
  { type: "plant", w: 36, h: 36 },
  { type: "area", w: 240, h: 160 },
  { type: "label", w: 120, h: 30 },
] as const;
export type RoomObjectType = (typeof ROOM_OBJECTS)[number]["type"];
export const isRoomObject = (type: string): type is RoomObjectType => ROOM_OBJECTS.some((o) => o.type === type);
export const MIN_W = 20;
export const MIN_H = 8;
export const NEW_PREFIX = "new-";

const num = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const str = (v: unknown) => (typeof v === "string" ? v : null);

/** Objects saved on a zone; anything malformed is skipped. */
export function decorOf(zone: PlanZoneRow): PlanItem[] {
  if (!Array.isArray(zone.decor)) return [];
  return zone.decor.flatMap((raw: unknown): PlanItem[] => {
    if (!raw || typeof raw !== "object") return [];
    const d = raw as Record<string, unknown>;
    const id = str(d["id"]);
    if (!id) return [];
    return [{ id, kind: "decor", type: str(d["type"]) ?? "wall", label: str(d["label"]) ?? "", seats: 0, min: 0, max: 0, x: num(d["x"], 0), y: num(d["y"], 0), w: Math.max(MIN_W, num(d["w"], 40)), h: Math.max(MIN_H, num(d["h"], 12)), rotation: num(d["rotation"], 0), color: str(d["color"]), zoneId: zone.id, online: false, active: true }];
  });
}

export function planItems(tables: readonly PlanTableRow[], zones: readonly PlanZoneRow[]): PlanItem[] {
  // Tables never placed all share one spot: spread them so each can be grabbed.
  const stacked = tables.length > 1 && tables.every((t) => t.x === tables[0]?.x && t.y === tables[0]?.y);
  return [
    ...zones.flatMap(decorOf),
    ...tables.map((t, i): PlanItem => ({ id: t.id, kind: "table", type: t.shape, label: t.label, seats: t.seats, min: t.min_seats, max: t.max_seats, x: stacked ? 50 + (i % 4) * 150 : t.x, y: stacked ? 50 + Math.floor(i / 4) * 140 : t.y, w: t.w, h: t.h, rotation: t.rotation, color: t.color, zoneId: t.zone_id, online: t.online, active: t.active })),
  ];
}

export const snapTo = (v: number, snap: boolean) => (snap ? Math.round(v / 10) * 10 : Math.round(v));

export function moved(items: PlanItem[], ids: readonly string[], dx: number, dy: number, snap: boolean): PlanItem[] {
  return items.map((i) => (ids.includes(i.id) ? { ...i, x: snapTo(i.x + dx, snap), y: snapTo(i.y + dy, snap) } : i));
}

/** Resizes from the bottom-right corner; the pointer delta is read in the item's own rotated frame. */
export function resized(item: PlanItem, dx: number, dy: number, snap: boolean): PlanItem {
  const a = (-item.rotation * Math.PI) / 180;
  const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
  return { ...item, w: Math.max(MIN_W, snapTo(item.w + lx, snap)), h: Math.max(MIN_H, snapTo(item.h + ly, snap)) };
}

export const turned = (deg: number, snap: boolean) => (((snap ? Math.round(deg / 15) * 15 : Math.round(deg)) % 360) + 360) % 360;

/** Keeps minimum ≤ ideal ≤ maximum whichever of the three is edited. */
export function withSeats(item: PlanItem, key: "min" | "seats" | "max", value: number): PlanItem {
  const v = Math.min(99, Math.max(1, Math.round(Number.isFinite(value) ? value : 1)));
  if (key === "seats") return { ...item, seats: v, min: Math.min(item.min, v), max: Math.max(item.max, v) };
  if (key === "min") { const seats = Math.max(item.seats, v); return { ...item, min: v, seats, max: Math.max(item.max, seats) }; }
  const seats = Math.min(item.seats, v);
  return { ...item, max: v, seats, min: Math.min(item.min, seats) };
}

export function nextLabel(items: readonly PlanItem[]): string {
  const tables = items.filter((i) => i.kind === "table");
  const numbers = tables.map((t) => Number(t.label)).filter((n) => Number.isInteger(n));
  return String(numbers.length ? Math.max(...numbers) + 1 : tables.length + 1);
}

export type PlanBounds = { minX: number; minY: number; width: number; height: number };
export function planBounds(items: readonly Pick<PlanItem, "x" | "y" | "w" | "h">[]): PlanBounds {
  if (!items.length) return { minX: 0, minY: 0, width: 600, height: 400 };
  const minX = Math.min(...items.map((t) => t.x - 35)), minY = Math.min(...items.map((t) => t.y - 35));
  return { minX, minY, width: Math.max(160, ...items.map((t) => t.x + t.w + 35)) - minX, height: Math.max(120, ...items.map((t) => t.y + t.h + 35)) - minY };
}

const decorJson = (i: PlanItem) => ({ id: i.id, type: i.type, label: i.label, seats: 0, x: i.x, y: i.y, w: i.w, h: i.h, rotation: i.rotation, color: i.color });
export type DecorJson = ReturnType<typeof decorJson>;
export type PlanWrites = { insert: PlanItem[]; update: PlanItem[]; remove: string[]; decor: Record<string, DecorJson[]> };

/** What saving must write: only tables and zones that really changed. */
export function planWrites(before: readonly PlanItem[], after: readonly PlanItem[]): PlanWrites {
  const old = new Map(before.filter((i) => i.kind === "table").map((i) => [i.id, JSON.stringify(i)]));
  const tables = after.filter((i) => i.kind === "table");
  const kept = new Set(tables.map((t) => t.id));
  const decor: PlanWrites["decor"] = {};
  const list = (items: readonly PlanItem[], zone: string) => items.filter((i) => i.kind === "decor" && i.zoneId === zone).map(decorJson);
  for (const zone of new Set([...before, ...after].flatMap((i) => (i.kind === "decor" && i.zoneId ? [i.zoneId] : [])))) {
    const next = list(after, zone);
    if (JSON.stringify(list(before, zone)) !== JSON.stringify(next)) decor[zone] = next;
  }
  return {
    insert: tables.filter((t) => t.id.startsWith(NEW_PREFIX)),
    update: tables.filter((t) => !t.id.startsWith(NEW_PREFIX) && old.get(t.id) !== JSON.stringify(t)),
    remove: [...old.keys()].filter((id) => !kept.has(id)),
    decor,
  };
}

export const tableRow = (t: PlanItem) => ({ label: t.label.trim(), zone_id: t.zoneId, min_seats: t.min, seats: t.seats, max_seats: t.max, shape: t.type, x: Math.round(t.x), y: Math.round(t.y), w: Math.round(t.w), h: Math.round(t.h), rotation: Math.round(t.rotation), color: t.color, online: t.online, active: t.active });
