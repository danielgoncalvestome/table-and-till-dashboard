import { describe, expect, it } from 'vitest';
import { bookingRules, effectiveBookingRules, onlineBookingStatus, reservationEnd } from './booking-rules';
import { tableAvailability } from './reservation-availability';
import { isSimpleBooking, validBookingParty, bookingActionVisible, bookingWidgetVisible } from './booking-rules';
import { resSectionsFor } from './reservation-sections';

describe('optional reservation rules', () => {
  it('leaves simple booking disabled by default', () => { expect(isSimpleBooking({})).toBe(false); expect(isSimpleBooking({ booking_simple_mode: false })).toBe(false); });
  it('enables simple booking only by explicit choice', () => { expect(isSimpleBooking({ booking_simple_mode: true })).toBe(true); });
  it('does not limit simple bookings by group size', () => { expect(validBookingParty(100, true, 30)).toBe(true); expect(validBookingParty(100, false, 30)).toBe(false); expect(validBookingParty(0, true, 30)).toBe(false); });
  it('hides table setup in simple mode but retains confirmations', () => { expect(resSectionsFor(true, true, true).map(([key]) => key)).not.toContain('tables'); expect(resSectionsFor(true, true, true).map(([key]) => key)).toContain('confirmations'); expect(resSectionsFor(true, true, false).map(([key]) => key)).toContain('tables'); });
  it('hides table operations but retains booking creation in simple mode', () => { expect(bookingActionVisible('release', true)).toBe(false); expect(bookingActionVisible('block-table', true)).toBe(false); expect(bookingActionVisible('pause-room', true)).toBe(false); expect(bookingActionVisible('new-reservation', true)).toBe(true); expect(bookingActionVisible('release', false)).toBe(true); });
  it('hides table occupancy widgets without hiding arrivals', () => { expect(bookingWidgetVisible('floor', true)).toBe(false); expect(bookingWidgetVisible('occupancy', true)).toBe(false); expect(bookingWidgetVisible('curve', true)).toBe(false); expect(bookingWidgetVisible('arrivals', true)).toBe(true); expect(bookingWidgetVisible('floor', false)).toBe(true); });
  it('keeps all unchosen rules empty rather than assigning values', () => {
    expect(bookingRules({})).toEqual({});
    expect(effectiveBookingRules({})).toEqual({ booking_open: '', booking_close: '', meal_minutes: 0, buffer_minutes: 0, min_notice_minutes: 0, max_days_ahead: Infinity, late_tolerance_minutes: Infinity, closed_days: [] });
  });
  it('keeps explicitly selected zero notice instead of treating it as unset', () => {
    expect(bookingRules({ notice: 0, advance: 4 })).toEqual({ notice: 0, advance: 4 });
  });
  it('requires venue confirmation by default', () => { expect(onlineBookingStatus()).toBe('pending'); });
  it('confirms automatically only when the option is disabled', () => { expect(onlineBookingStatus(false)).toBe('confirmed'); });
  it('without a duration reserves through venue-local end of day', () => {
    expect(new Date(reservationEnd(Date.parse('2026-07-10T18:00:00Z'), 0, 'Europe/Lisbon')).toISOString()).toBe('2026-07-10T23:00:00.000Z');
  });
  it('respects midnight across daylight-saving changes', () => {
    expect(new Date(reservationEnd(Date.parse('2026-03-29T00:30:00Z'), 0, 'Europe/Lisbon')).toISOString()).toBe('2026-03-29T23:00:00.000Z');
  });
  it('uses the selected duration when one is chosen', () => {
    expect(reservationEnd(Date.parse('2026-11-30T12:00:00Z'), 45, 'Europe/Lisbon')).toBe(Date.parse('2026-11-30T12:45:00Z'));
  });
  it('releases a table as soon as the team completes the booking', () => {
    const tables = [{ id: 't', seats: 4, max_seats: 4, min_seats: 1, zone_id: null, position: 0, active: true }];
    const booking = { id: 'r', table_id: 't', status: 'pending', source: 'online', starts_at: '2026-11-30T12:00:00Z', ends_at: '2026-12-01T00:00:00Z', party: 2 };
    expect(tableAvailability(tables, [], [booking], Date.parse('2026-11-30T14:00:00Z'), 0, 0, 2)[0]?.available).toBe(false);
    expect(tableAvailability(tables, [], [{ ...booking, status: 'completed' }], Date.parse('2026-11-30T14:00:00Z'), 0, 0, 2)[0]?.available).toBe(true);
  });
});