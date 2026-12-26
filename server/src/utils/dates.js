// All "which day is it?" logic lives here, so every date rule uses the same clock and timezone.
//
// Rule of thumb: dates are compared as CALENDAR DAYS in Asia/Kolkata, never by exact time.
// A day is written as a "day key" string like "2026-12-26" (these sort correctly as plain strings).

export const TIMEZONE = 'Asia/Kolkata';
const IST_OFFSET = '+05:30'; // India has no daylight saving, so the offset never changes.

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** The calendar day (in IST) that a moment falls on, e.g. "2026-12-27". */
export function toDayKey(date) {
  return dayFormatter.format(date);
}

const readableFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TIMEZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** How dates appear in messages shown to the user: "26 Dec 2026" (IST). */
export function formatReadable(date) {
  const parts = Object.fromEntries(readableFormatter.formatToParts(date).map((p) => [p.type, p.value]));
  return `${parts.day} ${parts.month} ${parts.year}`;
}

/** True if the string is a real calendar date, e.g. rejects "2026-02-30". */
function isRealDay(dayKey) {
  if (!DAY_KEY.test(dayKey)) return false;
  const d = new Date(`${dayKey}T12:00:00${IST_OFFSET}`);
  return !Number.isNaN(d.getTime()) && toDayKey(d) === dayKey;
}

/**
 * Turns user input into a day key, or returns null if it is not a valid date.
 * Accepts "YYYY-MM-DD", or a full ISO date-time (which is converted to its IST calendar day).
 */
export function parseDayInput(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (DAY_KEY.test(text)) return isRealDay(text) ? text : null;
  if (!/^\d{4}-\d{2}-\d{2}T/.test(text)) return null;
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : toDayKey(parsed);
}

/** True if the day is after today (in IST). Today itself is never "in the future". */
export function isFutureDay(dayKey, now) {
  return dayKey > toDayKey(now);
}

/**
 * The exact moment to store for a chosen day:
 *  - today      -> the current time (so same-day changes keep their real order)
 *  - any other  -> 12:00 noon IST on that day (safely inside the day, whatever timezone views it)
 */
export function dayToMoment(dayKey, now) {
  if (dayKey === toDayKey(now)) return new Date(now.getTime());
  return new Date(`${dayKey}T12:00:00${IST_OFFSET}`);
}

/** Same as above but always noon IST: used for plain date fields like nextFollowUpDate. */
export function dayToNoon(dayKey) {
  return new Date(`${dayKey}T12:00:00${IST_OFFSET}`);
}
