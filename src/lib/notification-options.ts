import type { Json } from "@/integrations/supabase/types";

export const NOTIFICATION_SECTIONS = {
  general: ["enabled", "popups"],
  reservations: ["reservation_pending", "reservation_confirmed", "reservation_seated", "reservation_completed", "reservation_cancelled", "reservation_no_show", "upcoming", "late_reservation", "waitlist"],
  orders: ["table_orders", "takeaway_orders", "order_preparing", "order_ready", "order_delivered", "order_cancelled", "late_order"],
  menus: ["allergens", "unavailable", "intelligence_enabled", "statistics_enabled"],
  messages: ["scheduled", "announcements", "support", "contacts"],
  system: ["success", "errors", "information"],
} as const;
export type NotificationOption = typeof NOTIFICATION_SECTIONS[keyof typeof NOTIFICATION_SECTIONS][number];
export type NotificationPreferences = { intelligence_enabled: boolean; statistics_enabled: boolean; options: Json };
export function optionEnabled(prefs: NotificationPreferences | undefined, key: NotificationOption): boolean {
  if (!prefs) return true;
  if (key === "intelligence_enabled" || key === "statistics_enabled") return prefs[key];
  const options = prefs.options;
  return !(options && typeof options === "object" && !Array.isArray(options) && options[key] === false);
}
export function notificationEnabled(prefs: NotificationPreferences | undefined, key: NotificationOption) {
  return optionEnabled(prefs, "enabled") && optionEnabled(prefs, key);
}
export function eventOption(id: string): NotificationOption {
  if (id.startsWith("reservation:")) {
    const status = id.split(":").at(-1);
    const key = `reservation_${status}`;
    return NOTIFICATION_SECTIONS.reservations.find((option) => option === key) ?? "reservation_confirmed";
  }
  if (id.startsWith("order:")) {
    const status = id.split(":").at(-1);
    const key = `order_${status}`;
    return NOTIFICATION_SECTIONS.orders.find((option) => option === key) ?? "table_orders";
  }
  if (id.startsWith("late-reservation:")) return "late_reservation";
  if (id.startsWith("late-order:")) return "late_order";
  if (id.startsWith("intelligence:")) return "intelligence_enabled";
  if (id.startsWith("statistics:")) return "statistics_enabled";
  const prefix = id.split(":")[0];
  if (prefix === "announcement") return "announcements";
  if (prefix === "upcoming" || prefix === "waitlist" || prefix === "allergens" || prefix === "unavailable" || prefix === "scheduled" || prefix === "contacts") return prefix;
  return "information";
}
export function feedbackOption(type?: string): NotificationOption {
  return type === "error" ? "errors" : type === "success" ? "success" : "information";
}