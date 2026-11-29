import { expect, it } from 'vitest';
import { walkInArrival } from '@/lib/walk-in';

it('always records a customer at the door as a seated walk-in starting now', () => {
  expect(walkInArrival(new Date('2026-11-28T23:56:00Z'))).toEqual({
    start: '2026-11-28T23:56:00.000Z', source: 'walk_in', status: 'seated',
  });
});