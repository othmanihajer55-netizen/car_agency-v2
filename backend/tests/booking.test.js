const { test } = require('node:test');
const assert = require('node:assert/strict');
const { countDays, calculatePrice, rangesOverlap, parseDateRange } = require('../src/utils/booking');

test('countDays rounds partial days up and never returns less than one', () => {
  assert.equal(countDays(new Date('2026-12-01'), new Date('2026-12-04')), 3);
  assert.equal(countDays(new Date('2026-12-01T10:00Z'), new Date('2026-12-01T18:00Z')), 1);
});

test('calculatePrice multiplies the billed days by the daily rate', () => {
  assert.equal(calculatePrice(79, new Date('2026-12-01'), new Date('2026-12-04')), 237);
});

test('rangesOverlap treats the end date as exclusive', () => {
  const d = (value) => new Date(value);
  assert.equal(rangesOverlap(d('2026-12-01'), d('2026-12-05'), d('2026-12-03'), d('2026-12-07')), true);
  assert.equal(rangesOverlap(d('2026-12-01'), d('2026-12-05'), d('2026-12-05'), d('2026-12-07')), false);
});

test('parseDateRange rejects invalid, reversed, past and overly long ranges', () => {
  const now = new Date('2026-11-29T09:00:00Z');
  assert.match(parseDateRange('not-a-date', '2026-12-01', now).error, /valid dates/);
  assert.match(parseDateRange('2026-12-05', '2026-12-01', now).error, /after/);
  assert.match(parseDateRange('2026-11-20', '2026-11-25', now).error, /past/);
  assert.match(parseDateRange('2026-12-01', '2027-06-01', now).error, /exceed/);

  const ok = parseDateRange('2026-12-01', '2026-12-03', now);
  assert.equal(ok.error, undefined);
  assert.equal(ok.start.toISOString(), '2026-12-01T00:00:00.000Z');
});
