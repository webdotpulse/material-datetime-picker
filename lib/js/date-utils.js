//
// Small, dependency-free helpers for working with local (wall-clock) dates.
// All functions are pure and never mutate their arguments.
//

/** Granularity of the minute clock face. */
export const MINUTE_STEP = 5;

/**
 * Anything the picker accepts as a date: a `Date`, a millisecond timestamp,
 * a date string understood by `new Date()` (ISO 8601 recommended), or any
 * object exposing `toDate()` (moment, dayjs) or `toJSDate()` (Luxon).
 *
 * @typedef {Date | number | string | { toDate(): Date } | { toJSDate(): Date }} DateInput
 */

/**
 * Convert a {@link DateInput} into a new `Date` instance.
 *
 * @param {DateInput} value
 * @returns {Date}
 * @throws {TypeError} when the value cannot be converted into a valid date
 */
export function toDate(value) {
  let date;
  if (value instanceof Date || typeof value === 'number' || typeof value === 'string') {
    date = new Date(value);
  } else if (value && typeof value === 'object' && 'toDate' in value) {
    date = new Date(value.toDate());
  } else if (value && typeof value === 'object' && 'toJSDate' in value) {
    date = new Date(value.toJSDate());
  } else {
    date = new Date(Number.NaN);
  }

  if (Number.isNaN(date.getTime())) {
    throw new TypeError(`MaterialDatetimePicker: invalid date "${String(value)}"`);
  }
  return date;
}

/**
 * Round a date to the nearest `step` minutes and drop seconds/milliseconds.
 * Rounding up past :59 rolls over into the next hour (and day) as expected.
 *
 * @param {Date} date
 * @param {number} [step]
 * @returns {Date}
 */
export function quantize(date, step = MINUTE_STEP) {
  const result = new Date(date);
  result.setSeconds(0, 0);
  result.setMinutes(Math.round(result.getMinutes() / step) * step);
  return result;
}

/**
 * @param {Date} date
 * @returns {Date}
 */
export function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * @param {Date} date
 * @returns {Date}
 */
export function startOfHour(date) {
  const result = new Date(date);
  result.setMinutes(0, 0, 0);
  return result;
}

/**
 * @param {Date} date
 * @returns {Date}
 */
export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/**
 * @param {Date} date
 * @param {number} amount
 * @returns {Date}
 */
export function addDays(date, amount) {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

/**
 * Add calendar months, clamping the day so that e.g. Jan 31 + 1 month is the
 * last day of February rather than overflowing into March.
 *
 * @param {Date} date
 * @param {number} amount
 * @returns {Date}
 */
export function addMonths(date, amount) {
  const result = new Date(date);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + amount);
  result.setDate(Math.min(day, daysInMonth(result)));
  return result;
}

/**
 * @param {Date} date
 * @returns {number}
 */
export function daysInMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

/**
 * @param {Date} a
 * @param {Date} b
 * @returns {boolean}
 */
export function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * @param {Date} a
 * @param {Date} b
 * @returns {boolean}
 */
export function isSameMonth(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/**
 * Serialise the local calendar date as `YYYY-MM-DD` (no time zone shift).
 *
 * @param {Date} date
 * @returns {string}
 */
export function toDateKey(date) {
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Parse a `YYYY-MM-DD` key produced by {@link toDateKey} as a local date.
 *
 * @param {string} key
 * @returns {Date}
 */
export function fromDateKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Determine the first day of the week (0 = Sunday … 6 = Saturday) for a
 * locale using `Intl.Locale#getWeekInfo()` where available. Falls back to
 * Sunday in engines that do not expose week information.
 *
 * @param {string} locale
 * @returns {number}
 */
export function getFirstDayOfWeek(locale) {
  try {
    const intlLocale = /** @type {any} */ (new Intl.Locale(locale));
    const info =
      typeof intlLocale.getWeekInfo === 'function' ? intlLocale.getWeekInfo() : intlLocale.weekInfo;
    if (info && typeof info.firstDay === 'number') {
      // Intl uses 1 = Monday … 7 = Sunday
      return info.firstDay % 7;
    }
  } catch {
    // invalid or unsupported locale; use the default below
  }
  return 0;
}
