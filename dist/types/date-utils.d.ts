/** Granularity of the minute clock face. */
export declare const MINUTE_STEP = 5;
export type DateInput = Date | number | string | {
    toDate(): Date;
} | {
    toJSDate(): Date;
};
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
export declare function toDate(value: DateInput): Date;
/**
 * Round a date to the nearest `step` minutes and drop seconds/milliseconds.
 * Rounding up past :59 rolls over into the next hour (and day) as expected.
 *
 * @param {Date} date
 * @param {number} [step]
 * @returns {Date}
 */
export declare function quantize(date: Date, step?: number): Date;
/**
 * @param {Date} date
 * @returns {Date}
 */
export declare function startOfDay(date: Date): Date;
/**
 * @param {Date} date
 * @returns {Date}
 */
export declare function startOfHour(date: Date): Date;
/**
 * @param {Date} date
 * @returns {Date}
 */
export declare function startOfMonth(date: Date): Date;
/**
 * @param {Date} date
 * @param {number} amount
 * @returns {Date}
 */
export declare function addDays(date: Date, amount: number): Date;
/**
 * Add calendar months, clamping the day so that e.g. Jan 31 + 1 month is the
 * last day of February rather than overflowing into March.
 *
 * @param {Date} date
 * @param {number} amount
 * @returns {Date}
 */
export declare function addMonths(date: Date, amount: number): Date;
/**
 * @param {Date} date
 * @returns {number}
 */
export declare function daysInMonth(date: Date): number;
/**
 * @param {Date} a
 * @param {Date} b
 * @returns {boolean}
 */
export declare function isSameDay(a: Date, b: Date): boolean;
/**
 * @param {Date} a
 * @param {Date} b
 * @returns {boolean}
 */
export declare function isSameMonth(a: Date, b: Date): boolean;
/**
 * Serialise the local calendar date as `YYYY-MM-DD` (no time zone shift).
 *
 * @param {Date} date
 * @returns {string}
 */
export declare function toDateKey(date: Date): string;
/**
 * Parse a `YYYY-MM-DD` key produced by {@link toDateKey} as a local date.
 *
 * @param {string} key
 * @returns {Date}
 */
export declare function fromDateKey(key: string): Date;
/**
 * Determine the first day of the week (0 = Sunday … 6 = Saturday) for a
 * locale using `Intl.Locale#getWeekInfo()` where available. Falls back to
 * Sunday in engines that do not expose week information.
 *
 * @param {string} locale
 * @returns {number}
 */
export declare function getFirstDayOfWeek(locale: string): number;
