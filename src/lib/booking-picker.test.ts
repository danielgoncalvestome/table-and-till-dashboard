import { describe, expect, it } from 'vitest';
import { availableTimes, shiftedWeek, timeAtHour } from './booking-picker';

describe('booking picker availability', () => {
  it('offers only the hours and minutes returned by availability for that day and party', () => {
    const slots = ['19:00:00', '19:30:00', '20:30:00'];
    expect(timeAtHour(slots, '20', '19:00:00')).toBe('20:30:00');
    expect(timeAtHour(slots, '21', '19:00:00')).toBe('');
    expect(availableTimes(slots)).toEqual(slots);
  });
  it('moves the calendar by one week without crossing booking dates', () => {
    expect(shiftedWeek('2026-11-29', 7, '2026-11-29')).toBe('2026-12-06');
    expect(shiftedWeek('2026-12-06', -7, '2026-12-01')).toBe('2026-12-01');
    expect(shiftedWeek('2026-12-06', 7, '2026-11-29', '2026-12-10')).toBe('2026-12-06');
  });
});