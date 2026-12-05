export const INSIGHT_INTERVAL = 30 * 60 * 1000;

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