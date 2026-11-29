import { describe,expect,it } from 'vitest';
import { normalizeHoursEntries,formatHoursEntry,DAY_NAMES } from '@/lib/venue-hours';
describe('structured opening hours',()=>{
 it('keeps valid entries with sorted unique days',()=>expect(normalizeHoursEntries([{days:[5,1,1,3],open:'09:00',close:'18:00'}])).toEqual([{days:[1,3,5],open:'09:00',close:'18:00'}]));
 it('drops entries with bad days or times',()=>{expect(normalizeHoursEntries([{days:[0,8],open:'09:00',close:'18:00'}])).toEqual([]);expect(normalizeHoursEntries([{days:[1],open:'9:00',close:'18:00'}])).toEqual([]);expect(normalizeHoursEntries([{days:[1],open:'09:00',close:'24:00'}])).toEqual([]);});
 it('accepts the entries wrapper and rejects junk',()=>{expect(normalizeHoursEntries({entries:[{days:[6],open:'10:00',close:'14:00'}]})).toEqual([{days:[6],open:'10:00',close:'14:00'}]);expect(normalizeHoursEntries('x')).toEqual([]);expect(normalizeHoursEntries(null)).toEqual([]);});
 it('formats an entry with localized day names',()=>{expect(formatHoursEntry({days:[1,2],open:'09:00',close:'18:00'},DAY_NAMES.pt)).toBe('Segunda, Terça: 09:00–18:00');expect(formatHoursEntry({days:[7],open:'10:00',close:'14:00'},DAY_NAMES.en)).toBe('Sunday: 10:00–14:00');});
});

import { emptyWeek, entriesFromWeek, weekFromEntries, normalizeHolidayHours, applyDaysToWeek } from '@/lib/venue-hours';
describe('weekly schedule', () => {
 it('groups days with the same hours and skips closed days', () => {
  const w = emptyWeek();
  w.days[0] = { closed: false, open: '09:00', close: '18:00' };
  w.days[1] = { closed: false, open: '09:00', close: '18:00' };
  w.days[5] = { closed: false, open: '10:00', close: '14:00' };
  w.days[6] = { closed: true, open: '10:00', close: '14:00' };
  expect(entriesFromWeek(w)).toEqual([{ days: [1, 2], open: '09:00', close: '18:00' }, { days: [6], open: '10:00', close: '14:00' }]);
 });
 it('round-trips entries and holiday choice', () => {
  const w = weekFromEntries([{ days: [3], open: '12:00', close: '23:00' }], { mode: 'closed' });
  expect(w.days[2]).toEqual({ closed: false, open: '12:00', close: '23:00' });
  expect(w.days[0]?.closed).toBe(true);
  expect(w.holidays.mode).toBe('closed');
 });
 it('custom holidays need both times', () => {
  expect(normalizeHolidayHours({ mode: 'custom', open: '10:00' }).mode).toBe('normal');
  expect(normalizeHolidayHours({ mode: 'custom', open: '10:00', close: '15:00' })).toEqual({ mode: 'custom', open: '10:00', close: '15:00' });
 });
 it('applies quick-picked hours to the chosen days only', () => {
  const w = applyDaysToWeek(emptyWeek(), [0, 1], '09:00', '18:00');
  expect(w.days[0]).toEqual({ closed: false, open: '09:00', close: '18:00' });
  expect(w.days[1]).toEqual({ closed: false, open: '09:00', close: '18:00' });
  expect(w.days[2]?.closed).toBe(true);
 });
 it('re-picking a day replaces its hours and reopens it', () => {
  const once = applyDaysToWeek(emptyWeek(), [0], '09:00', '18:00');
  const twice = applyDaysToWeek(once, [0], '12:00', '23:00');
  expect(twice.days[0]).toEqual({ closed: false, open: '12:00', close: '23:00' });
  expect(once.days[0]?.open).toBe('09:00');
 });
 it('ignores incomplete picks and no days', () => {
  const w = emptyWeek();
  expect(applyDaysToWeek(w, [0], '09:00', '')).toBe(w);
  expect(applyDaysToWeek(w, [], '09:00', '18:00')).toBe(w);
 });
});
