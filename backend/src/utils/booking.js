const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DAYS = 90;
// Reservations in these states block the car for their dates.
const ACTIVE_STATUSES = ['pending', 'confirmed'];

// Partial days round up, and a booking is always billed for at least one day.
function countDays(start, end) {
  return Math.max(1, Math.ceil((end - start) / DAY_MS));
}

function calculatePrice(pricePerDay, start, end) {
  return countDays(start, end) * pricePerDay;
}

// Ranges are half-open: a car returned on the 13th can be picked up again on the 13th.
// The database query in the routes implements the same rule.
function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

// Returns { start, end } as Dates, or { error } with a message for the client.
function parseDateRange(startInput, endInput, now = new Date()) {
  const start = new Date(startInput);
  const end = new Date(endInput);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { error: 'startDate and endDate must be valid dates' };
  }
  if (end <= start) return { error: 'endDate must be after startDate' };

  const today = new Date(now);
  today.setUTCHours(0, 0, 0, 0);
  if (start < today) return { error: 'startDate cannot be in the past' };
  if (countDays(start, end) > MAX_DAYS) return { error: `A reservation cannot exceed ${MAX_DAYS} days` };

  return { start, end };
}

module.exports = { ACTIVE_STATUSES, MAX_DAYS, countDays, calculatePrice, rangesOverlap, parseDateRange };
