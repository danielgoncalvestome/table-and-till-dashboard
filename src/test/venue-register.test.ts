import { describe, expect, it } from 'vitest';
import { allocateRevenue, isActiveRegisterSubscription, missingTableIds, subscriptionRevenue, validDeviceCount, type PaidTransaction } from '@/lib/venue-register';
describe('venue register', () => {
 it('filters active subscriptions without including trials, expired or test subscriptions', () => {
  const now = Date.parse('2026-11-28T15:53:00Z');
  const sub = { environment: 'live', status: 'active', current_period_end: '2026-12-28T15:53:00Z' };
  expect(isActiveRegisterSubscription(sub, now)).toBe(true);
  expect(isActiveRegisterSubscription({ ...sub, status: 'trialing' }, now)).toBe(false);
  expect(isActiveRegisterSubscription({ ...sub, status: 'past_due' }, now)).toBe(false);
  expect(isActiveRegisterSubscription({ ...sub, environment: 'sandbox' }, now)).toBe(false);
  expect(isActiveRegisterSubscription({ ...sub, current_period_end: '2026-11-27T15:53:00Z' }, now)).toBe(false);
 });
 it('divides account monthly payments equally across spaces without losing cents', () => expect(allocateRevenue(1990, ['c','a','b'])).toEqual({a:664,b:663,c:663}));
 it('counts only actually completed subscription payments, across all months', () => {
  const base: PaidTransaction = { id: 'one', status: 'completed', subscription_id: 'sub', currency_code: 'EUR', details: { totals: { grand_total: '990' } } };
  expect(subscriptionRevenue([base, { ...base, id: 'two', details: { totals: { grand_total: '1990' } } }, { ...base, id: 'failed', status: 'past_due' }, { ...base, id: 'shop', subscription_id: null }, { ...base, id: 'other', subscription_id: 'other' }, base], new Set(['sub']))).toBe(2980);
 });
 it('creates links only for active tables without a link', () => expect(missingTableIds([{ id: '1', active: true }, { id: '2', active: true }, { id: '3', active: false }], [{ table_id: '1' }])).toEqual(['2']));
 it('requires a nonnegative whole device count', () => { expect(validDeviceCount(0)).toBe(true); expect(validDeviceCount(12)).toBe(true); expect(validDeviceCount(-1)).toBe(false); expect(validDeviceCount(1.5)).toBe(false); });
});
