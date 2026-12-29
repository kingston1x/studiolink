import test from 'node:test';
import assert from 'node:assert';
import { onHour, slotsFor } from './lib.js';
test('rejects stray seconds and milliseconds', () => {
  assert(onHour(new Date('2030-01-01T10:00:00Z')));
  assert(!onHour(new Date('2030-01-01T10:00:30Z')));
  assert(!onHour(new Date('2030-01-01T10:00:00.001Z')));
});
test('overlapping bookings share a slot', () => {
  const a = slotsFor(new Date('2030-01-01T10:00Z'), 2), b = slotsFor(new Date('2030-01-01T11:00Z'), 1);
  assert(a.some(s => b.includes(s)));
});
