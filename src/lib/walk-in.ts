/** Walk-in arrivals always start now and are seated immediately. */
export function walkInArrival(now = new Date()) {
  return { start: now.toISOString(), source: 'walk_in' as const, status: 'seated' as const };
}