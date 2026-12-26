// Every date in HireLane is shown in Asia/Kolkata, whatever timezone the browser is in,
// and always looks like "26 Dec 2026". Day arithmetic works on calendar days, not hours.

export const TIMEZONE = 'Asia/Kolkata';

const dayKeyFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const partsFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: TIMEZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function toDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "2026-12-26": the IST calendar day of a moment. This is also the format <input type="date"> uses. */
export function toDayKey(value) {
  const date = toDate(value);
  return date ? dayKeyFormat.format(date) : '';
}

export function todayKey() {
  return toDayKey(new Date());
}

/** "26 Dec 2026", or an em dash when there is no date. */
export function formatDate(value) {
  const date = value ? toDate(value) : null;
  if (!date) return '—';
  const parts = Object.fromEntries(partsFormat.formatToParts(date).map((part) => [part.type, part.value]));
  return `${parts.day} ${parts.month} ${parts.year}`;
}

/** Formats a day key like "2026-12-26" as "26 Dec 2026". */
export function formatDayKey(dayKey) {
  return /^\d{4}-\d{2}-\d{2}$/.test(dayKey ?? '') ? formatDate(`${dayKey}T12:00:00+05:30`) : '';
}

/** Whole calendar days from one day key to another (can be negative). */
export function daysBetween(fromKey, toKey) {
  return Math.round((Date.parse(`${toKey}T00:00:00Z`) - Date.parse(`${fromKey}T00:00:00Z`)) / 86400000);
}

/** Calendar days since a moment, in IST. Today is 0. */
export function daysSince(value) {
  return Math.max(0, daysBetween(toDayKey(value), todayKey()));
}

export function formatDays(count) {
  if (count === null || count === undefined) return '—';
  if (count === 0) return 'Today';
  return count === 1 ? '1 day' : `${count} days`;
}

/** How long an application has been in its current stage, in calendar days. */
export function daysInCurrentStage(application) {
  const last = application.stageHistory?.[application.stageHistory.length - 1];
  return last ? daysSince(last.changedAt) : null;
}
