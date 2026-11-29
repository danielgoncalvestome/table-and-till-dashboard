import { describe, expect, it } from 'vitest';
import { bookingTimes, recommendedTable, tableAvailability } from '@/lib/reservation-availability';

const start = Date.parse('2026-11-28T19:00:00Z');
const tables = [
  { id: 'a', zone_id: 'room', active: true, min_seats: 1, seats: 4, max_seats: 4, position: 0 },
  { id: 'b', zone_id: 'room', active: true, min_seats: 2, seats: 2, max_seats: 2, position: 1 },
];
const zones = [{ id: 'room', active: true }];
const reservation = { id: 'r', table_id: 'a', status: 'confirmed', source: 'staff', starts_at: '2026-11-28T18:00:00Z', ends_at: '2026-11-28T18:50:00Z', party: 2 };

describe('advisory reservation availability', () => {
  it('shows a table blocked while the existing 15 minute buffer still overlaps', () => {
    const result = tableAvailability(tables, zones, [reservation], start, 90, 15, 2);
    expect(result.find(x => x.table.id === 'a')?.available).toBe(false);
    expect(result.find(x => x.table.id === 'b')?.available).toBe(true);
  });
  it('ignores cancelled reservations', () => {
    expect(tableAvailability(tables, zones, [{ ...reservation, status: 'cancelled' }], start, 90, 15, 2).every(x => x.available)).toBe(true);
  });
  it('shows both minimum and maximum seat limits', () => {
    expect(tableAvailability(tables, zones, [], start, 90, 15, 1).find(x => x.table.id === 'b')?.fits).toBe(false);
    expect(tableAvailability(tables, zones, [], start, 90, 15, 5).every(x => !x.fits)).toBe(true);
  });
  it('excludes inactive rooms and tables', () => {
    expect(tableAvailability(tables, [{ id: 'room', active: false }], [], start, 90, 15, 2)).toEqual([]);
    expect(tableAvailability([{ ...tables[0], id: 'inactive', zone_id: null, active: false, min_seats: 1, max_seats: 4, seats: 4, position: 0 }], zones, [], start, 90, 15, 2)).toEqual([]);
  });
  it('recommends the smallest fitting table', () => {
    expect(recommendedTable(tableAvailability(tables, zones, [], start, 90, 15, 2), 2)?.table.id).toBe('b');
  });
  it('offers half-hour choices inside the venue booking window', () => {
    expect(bookingTimes('19:00', '20:00')).toEqual(['19:00', '19:30', '20:00']);
  });
});