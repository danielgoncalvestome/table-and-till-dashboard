/** Presentation only: availability remains authoritative in public_slots/public_book. */
export function availableTimes(slots: string[]) {
  return [...new Set(slots.filter(s => /^\d{2}:\d{2}/.test(s)))].sort();
}
export function configuredSuggestedTimes(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((time): time is string => typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time)))].sort();
}
export function suggestedAvailableTimes(slots: string[], configured: unknown) {
  const available = availableTimes(slots);
  const preferred = configuredSuggestedTimes(configured);
  return preferred.length ? available.filter(time => preferred.includes(time.slice(0, 5))) : available.slice(0, 6);
}
export function timeAtHour(slots: string[], hour: string, current: string) {
  const options = availableTimes(slots).filter(s => s.slice(0, 2) === hour);
  return options.find(s => s.slice(3, 5) === current.slice(3, 5)) ?? options[0] ?? "";
}
export function shiftedWeek(week: string, amount: number, min: string, max?: string) {
  const date = new Date(`${week}T12:00:00`);
  date.setDate(date.getDate() + amount);
  const next = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  if (next < min) return min;
  if (max && next > max) return week;
  return next;
}