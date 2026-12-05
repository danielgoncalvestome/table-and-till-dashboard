import {
  CalendarPlus,
  ChefHat,
  DoorOpen,
  BrushCleaning,
  UtensilsCrossed,
  UserPlus,
  ShieldOff,
  Pause,
  Maximize2,
  type LucideIcon,
} from "lucide-react";
export const MAX_DOCK_ACTIONS = 6;
export const DOCK_ACTION_IDS = [
  "new-order",
  "new-reservation",
  "seat",
  "release",
  "new-dish",
  "waitlist",
  "block-table",
  "pause-room",
  "room-mode",
] as const;
export type DockActionId = (typeof DOCK_ACTION_IDS)[number];
export type DockAction = {
  id: DockActionId;
  label: string;
  icon: LucideIcon;
  color: string;
  plus: boolean;
  permission: "orders" | "reservations" | "menus" | "room_edit";
};
export const DOCK_ACTIONS: DockAction[] = [
  {
    id: "new-order",
    label: "Criar pedido rápido",
    icon: ChefHat,
    color: "var(--dock-orders)",
    plus: true,
    permission: "orders",
  },
  {
    id: "new-reservation",
    label: "Nova reserva",
    icon: CalendarPlus,
    color: "var(--dock-reservations)",
    plus: true,
    permission: "reservations",
  },
  {
    id: "seat",
    label: "Sentar clientes",
    icon: DoorOpen,
    color: "var(--dock-room)",
    plus: true,
    permission: "reservations",
  },
  {
    id: "release",
    label: "Libertar mesa",
    icon: BrushCleaning,
    color: "var(--dock-room)",
    plus: false,
    permission: "reservations",
  },
  {
    id: "new-dish",
    label: "Adicionar produto",
    icon: UtensilsCrossed,
    color: "var(--dock-menu)",
    plus: true,
    permission: "menus",
  },
  {
    id: "waitlist",
    label: "Adicionar à espera",
    icon: UserPlus,
    color: "var(--dock-intelligence)",
    plus: true,
    permission: "reservations",
  },
  {
    id: "block-table",
    label: "Pausar reservas da mesa",
    icon: ShieldOff,
    color: "var(--dock-room)",
    plus: false,
    permission: "room_edit",
  },
  {
    id: "pause-room",
    label: "Pausar reservas da sala",
    icon: Pause,
    color: "var(--dock-room)",
    plus: false,
    permission: "room_edit",
  },
  {
    id: "room-mode",
    label: "Modo Sala",
    icon: Maximize2,
    color: "var(--dock-room)",
    plus: false,
    permission: "reservations",
  },
];
export const DEFAULT_DOCK_ACTIONS: DockActionId[] = ["new-order", "new-reservation", "seat"];
export function normalizeDockActions(v: unknown): DockActionId[] {
  if (!Array.isArray(v)) return [...DEFAULT_DOCK_ACTIONS];
  const valid = v.filter(
    (x): x is DockActionId =>
      typeof x === "string" && (DOCK_ACTION_IDS as readonly string[]).includes(x),
  );
  return valid.length
    ? [...new Set(valid)].slice(0, MAX_DOCK_ACTIONS)
    : v.length
      ? [...DEFAULT_DOCK_ACTIONS]
      : [];
}
export function toggleDockAction(current: DockActionId[], id: DockActionId): DockActionId[] {
  return current.includes(id)
    ? current.filter((x) => x !== id)
    : current.length >= MAX_DOCK_ACTIONS
      ? current
      : [...current, id];
}
