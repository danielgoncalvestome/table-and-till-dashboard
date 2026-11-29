import type { Json } from '@/integrations/supabase/types';

export type BookingRules = { open?: string; close?: string; duration?: number; buffer?: number; notice?: number; advance?: number; tolerance?: number; timezone?: string; closed_days?: number[] };
export function bookingRules(value: Json): BookingRules {
  if (!value || Array.isArray(value) || typeof value !== 'object') return {};
  const rules: BookingRules = {};
  for (const key of ['open', 'close', 'timezone'] as const) {
    const v = value[key]; if (typeof v === 'string' && v.trim()) rules[key] = v;
  }
  for (const key of ['duration', 'buffer', 'notice', 'advance', 'tolerance'] as const) {
    const v = value[key]; if (typeof v === 'number' && Number.isInteger(v) && v >= 0) rules[key] = v;
  }
  if (Array.isArray(value['closed_days'])) rules.closed_days = value['closed_days'].filter((v): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 6);
  return rules;
}

/** Compatibility projection: zero means no extra interval, infinity means no limit. Never persisted as defaults. */
export function effectiveBookingRules(value: Json) {
  const r = bookingRules(value);
  return { booking_open: r.open ?? '', booking_close: r.close ?? '', meal_minutes: r.duration ?? 0, buffer_minutes: r.buffer ?? 0, min_notice_minutes: r.notice ?? 0, max_days_ahead: r.advance ?? Infinity, late_tolerance_minutes: r.tolerance ?? Infinity, closed_days: r.closed_days ?? [] };
}

/** No duration: keep the table until venue-local midnight, or until staff complete the reservation. */
export function reservationEnd(start: number, duration: number, timezone: string) {
  if (duration > 0) return start + duration * 60000;
  const format = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const parts = (ms: number) => Object.fromEntries(format.formatToParts(ms).map(p => [p.type, p.value]));
  const p = parts(start);
  const midnight = Date.UTC(Number(p['year']), Number(p['month']) - 1, Number(p['day']) + 1);
  let end = midnight;
  for (let i = 0; i < 3; i++) {
    const e = parts(end);
    const local = Date.UTC(Number(e['year']), Number(e['month']) - 1, Number(e['day']), Number(e['hour']), Number(e['minute']), Number(e['second']));
    end += midnight - local;
  }
  return end;
}

export const onlineBookingStatus = (manual = true) => manual ? 'pending' : 'confirmed';

export const isSimpleBooking = (venue: { booking_simple_mode?: boolean }) => venue.booking_simple_mode === true;
export const validBookingParty = (party: number, simple: boolean, standardLimit: number) => Number.isInteger(party) && party >= 1 && (simple || party <= standardLimit);
export const bookingWidgetVisible = (id: string, simple: boolean) => !simple || !['floor', 'occupancy', 'curve', 'freeing'].includes(id);
export const bookingActionVisible = (id: string, simple: boolean) => !simple || !['release', 'block-table', 'pause-room'].includes(id);