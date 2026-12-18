export type PickerStyles = import('./index.js').PickerStyles;
export type PickerLabels = import('./index.js').PickerLabels;
/**
 * @param {unknown} value
 * @returns {string}
 */
export declare function escapeHtml(value: unknown): string;
/**
 * Tagged template that escapes every interpolated value unless it was
 * produced by another `html` call (wrapped in {@link SafeHtml}).
 *
 * @param {TemplateStringsArray} strings
 * @param {...unknown} values
 * @returns {SafeHtml}
 */
export declare function html(strings: TemplateStringsArray, ...values: unknown[]): SafeHtml;
export declare class SafeHtml {
    value: string;
    /** @param {string} value */
    constructor(value: string);
    toString(): string;
}
export type ClockOption = {
    value: number;
    label: string;
    /**
     * 0 to 11, clockwise from 12 o'clock
     */
    position: number;
    /**
     * shown on the inner ring (24-hour clock)
     */
    inner?: boolean;
};
/**
 * The static skeleton of the picker dialog. Dynamic parts (header text, the
 * calendar grid and the clock state) are filled in by the picker.
 *
 * @param {object} params
 * @param {string} params.id
 * @param {string | undefined} params.lang
 * @param {boolean} params.lightDismiss
 * @param {PickerStyles} params.styles
 * @param {PickerLabels & { am: string, pm: string }} params.labels
 * @param {Array<{ narrow: string, long: string }>} params.weekdays ordered from the first day of the week
 * @param {'h12' | 'h23'} params.hourCycle
 * @param {ClockOption[]} params.hourOptions
 * @param {ClockOption[]} params.minuteOptions
 * @returns {string}
 */
export declare function dialogTemplate({ id, lang, lightDismiss, styles, labels, weekdays, hourCycle, hourOptions, minuteOptions }: {
    id: string;
    lang: string | undefined;
    lightDismiss: boolean;
    styles: PickerStyles;
    labels: PickerLabels & {
        am: string;
        pm: string;
    };
    weekdays: Array<{
        narrow: string;
        long: string;
    }>;
    hourCycle: 'h12' | 'h23';
    hourOptions: ClockOption[];
    minuteOptions: ClockOption[];
}): string;
/**
 * Render the `<tbody>` rows for the month containing `viewMonth`.
 *
 * Implements the WAI-ARIA date grid pattern: one roving `tabindex="0"` cell
 * (the focused date), `aria-selected` on the chosen date and
 * `aria-disabled` on dates rejected by the validator.
 *
 * @param {object} params
 * @param {Date} params.viewMonth
 * @param {Date} params.selected
 * @param {Date} params.focused
 * @param {Date} params.today
 * @param {number} params.weekStart
 * @param {(date: Date) => boolean} params.isDisabled
 * @param {(date: Date) => string} params.formatDay
 * @param {(date: Date) => string} params.formatFullDate
 * @param {PickerStyles} params.styles
 * @returns {string}
 */
export declare function calendarRowsTemplate({ viewMonth, selected, focused, today, weekStart, isDisabled, formatDay, formatFullDate, styles }: {
    viewMonth: Date;
    selected: Date;
    focused: Date;
    today: Date;
    weekStart: number;
    isDisabled: (date: Date) => boolean;
    formatDay: (date: Date) => string;
    formatFullDate: (date: Date) => string;
    styles: PickerStyles;
}): string;
