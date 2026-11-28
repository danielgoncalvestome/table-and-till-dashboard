import { describe, expect, it } from 'vitest';
import { allocateRevenue, missingTableIds, subscriptionRevenue, validDeviceCount, type PaidTransaction } from '@/lib/venue-register';
describe('venue register', () => {
 it('divides account monthly payments equally across spaces without losing cents', () => expect(allocateRevenue(1990, ['c','a','b'])).toEqual({a:664,b:663,c:663}));
 it('counts only actually completed subscription payments, across all months', () => {
  const base: PaidTransaction = { id: 'one', status: 'completed', subscription_id: 'sub', currency_code: 'EUR', details: { totals: { grand_total: '990' } } };
  expect(subscriptionRevenue([base, { ...base, id: 'two', details: { totals: { grand_total: '1990' } } }, { ...base, id: 'failed', status: 'past_due' }, { ...base, id: 'shop', subscription_id: null }, { ...base, id: 'other', subscription_id: 'other' }, base], new Set(['sub']))).toBe(2980);
 });
 it('creates links only for active tables without a link', () => expect(missingTableIds([{ id: '1', active: true }, { id: '2', active: true }, { id: '3', active: false }], [{ table_id: '1' }])).toEqual(['2']));
 it('requires a nonnegative whole device count', () => { expect(validDeviceCount(0)).toBe(true); expect(validDeviceCount(12)).toBe(true); expect(validDeviceCount(-1)).toBe(false); expect(validDeviceCount(1.5)).toBe(false); });
});
