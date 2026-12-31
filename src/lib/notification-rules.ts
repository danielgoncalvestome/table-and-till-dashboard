export const INSIGHT_INTERVAL = 30 * 60 * 1000;
export const HISTORY_RETENTION = 7 * 24 * 60 * 60 * 1000;

/** Only identified venue events belong in history; action feedback is transient. */
export function persistentNotification(id: string | number) {
  return typeof id === "string" && /^(?:[^:]+:)?(?:reservation|order|upcoming|late-reservation|late-order|waitlist|unavailable|scheduled|contacts|support|announcement|intelligence|statistics):/.test(id);
}

/** Pinned entries never expire; clearing also preserves them. */
export function retainedHistory<T extends { id: string | number; at: number }>(items: T[], pinned: (string | number)[], now: number, clear = false) {
  return items.filter((item) => pinned.includes(item.id) || (!clear && item.at > now - HISTORY_RETENTION));
}

/** Retire obsolete reminders and save receipts, including entries from an older session. */
export function retiredNotification(id: string | number, title: unknown, type?: string) {
  if (/(^|:)allergens:/.test(String(id))) return true;
  if (type && type !== "success") return false;
  return typeof title === "string" && /^(guardad[oa]s?|saved|(?:modelo|preços|planta) guardad[oa]s?)\.?$/i.test(title.trim());
}

export function insightAllowed(enabled: boolean, last: number | null, now: number) {
  return enabled && (last === null || now - last >= INSIGHT_INTERVAL);
}

/** Notifications about the same subject share a group: its destination, or the kind of alert when it leads nowhere. */
export function notificationGroup(id: string, to?: string) {
  if (to) return to;
  if (id.startsWith("scheduled:")) return "team";
  if (id.startsWith("contacts:")) return "contacts";
  return "system";
}

/** Stack notifications of the same group together, keeping the newest group and the newest item first. */
export function groupNotifications<T extends { group: string }>(items: T[]) {
  const groups: { group: string; items: T[] }[] = [];
  for (const item of items) {
    const found = groups.find((g) => g.group === item.group);
    if (found) found.items.push(item);
    else groups.push({ group: item.group, items: [item] });
  }
  return groups;
}

/** History order: pinned notifications first, most recently pinned on top, the rest in their own order. */
export function sortPinned<T extends { id: string | number }>(items: T[], pinned: (string | number)[]) {
  const rank = (item: T) => { const index = pinned.indexOf(item.id); return index < 0 ? pinned.length : index; };
  return items.map((item, index) => ({ item, index })).sort((a, b) => rank(a.item) - rank(b.item) || a.index - b.index).map((x) => x.item);
}

/** Convert the venue's wall clock to UTC, independent of the device timezone. */
export function alertInstant(date: string, time: string, timezone = "Europe/Lisbon") {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const target = Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(target)) return null;
  const formatter = new Intl.DateTimeFormat("sv-SE", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  let instant = target;
  for (let i = 0; i < 3; i++) {
    const parts = formatter.formatToParts(new Date(instant));
    const value = (key: string) => parts.find((p) => p.type === key)?.value;
    const wall = `${value("year")}-${value("month")}-${value("day")}T${value("hour")}:${value("minute")}:00Z`;
    instant += target - Date.parse(wall);
  }
  const parts = formatter.formatToParts(new Date(instant));
  const value = (key: string) => parts.find((p) => p.type === key)?.value;
  if (`${value("year")}-${value("month")}-${value("day")}` !== date || `${value("hour")}:${value("minute")}` !== time) return null;
  return new Date(instant).toISOString();
}

export function validAlert(message: string, scheduledAt: string | null, now = Date.now()) {
  return message.trim().length > 0 && message.trim().length <= 500 && scheduledAt !== null && Date.parse(scheduledAt) > now;
}
/** Horizontal touch gesture only; preserve normal vertical scrolling. */
export function notificationSwipe(dx: number, dy: number, width: number) {
  return Math.abs(dx) >= Math.max(64, width * .25) && Math.abs(dx) > Math.abs(dy) * 1.5;
}
/** Clearing one notification never removes a pinned entry. */
export function removeNotification<T extends { id: string | number }>(items: T[], id: string | number, pinned: (string | number)[]) {
  return pinned.includes(id) ? items : items.filter(item => item.id !== id);
}
