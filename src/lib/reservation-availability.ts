import { reservationEnd } from './booking-rules';
import { isBlocking, overlaps, type CalRes, type CalTable } from './reservation-calendar';

export type AvailabilityTable = CalTable & { min_seats: number; zone_id: string | null; position: number };
export type AvailabilityZone = { id: string; active: boolean };

/** Advisory presentation only: staff_book remains the atomic booking authority. */
export function tableAvailability<T extends AvailabilityTable>(tables: T[], zones: AvailabilityZone[], reservations: CalRes[], start: number, duration: number, buffer: number, party: number, timezone = 'Europe/Lisbon') {
  const end = reservationEnd(start, duration, timezone);
  return tables.filter(t => t.active && (!t.zone_id || zones.some(z => z.id === t.zone_id && z.active))).map(table => {
    const conflicts = reservations.filter(x => x.table_id === table.id && isBlocking(x.status) && overlaps(start, end, Date.parse(x.starts_at), Date.parse(x.ends_at), buffer));
    const fits = party >= table.min_seats && party <= table.max_seats;
    return { table, conflicts, fits, available: fits && !conflicts.length, occupied: !!conflicts.length };
  });
}

export function bookingTimes(open: string, close: string, step = 30) {
  const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const from = open ? toMinutes(open) : 0, to = close ? toMinutes(close) : 1439;
  if (!Number.isFinite(from) || !Number.isFinite(to) || step <= 0) return [];
  const times: string[] = [];
  for (let m = from; m <= to; m += step) times.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  return times;
}

export function recommendedTable<T extends { available: boolean; table: AvailabilityTable }>(tables: T[], party: number) {
  return tables.filter(t => t.available).sort((a, b) => (a.table.seats - party) - (b.table.seats - party) || a.table.max_seats - b.table.max_seats || a.table.position - b.table.position)[0];
}