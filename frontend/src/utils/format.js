const DAY_MS = 24 * 60 * 60 * 1000;

export const money = (value) => `$${Number(value).toLocaleString('en-US')}`;

// Local calendar date as YYYY-MM-DD, the format <input type="date"> uses.
function toInputDate(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const addDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toInputDate(date);
};

// Mirrors the backend rule: partial days round up, with a minimum of one day.
export function countDays(startDate, endDate) {
  const diff = new Date(endDate) - new Date(startDate);
  return Math.max(1, Math.ceil(diff / DAY_MS));
}

// Dates come back as UTC midnight, so format in UTC to avoid showing the previous day.
export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
