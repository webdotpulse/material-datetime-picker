import Events from './events.js';
export type DateInput = import('./date-utils.js').DateInput;
export type PickerStyles = {
    /**
     * the `<dialog>` element
     */
    dialog: string;
    /**
     * the calendar panel
     */
    container: string;
    /**
     * the month navigation bar
     */
    month: string;
    /**
     * the previous month button
     */
    back: string;
    /**
     * the next month button
     */
    next: string;
    /**
     * the calendar `<table>`
     */
    dayTable: string;
    /**
     * the calendar `<thead>`
     */
    dayHead: string;
    /**
     * each weekday heading
     */
    dayHeadElem: string;
    /**
     * each calendar row
     */
    dayRow: string;
    /**
     * the calendar `<tbody>`
     */
    dayBody: string;
    /**
     * each day cell
     */
    dayBodyElem: string;
    /**
     * empty cells before/after the month
     */
    dayConcealed: string;
    /**
     * day cells rejected by `min`, `max` or `dateValidator`
     */
    dayDisabled: string;
    /**
     * the selected day cell
     */
    selectedDay: string;
    /**
     * each number on the clock face
     */
    clockNum: string;
};
export type PickerLabels = {
    /**
     * accessible name of the dialog
     */
    title: string;
    cancel: string;
    ok: string;
    previousMonth: string;
    nextMonth: string;
    showCalendar: string;
    showClock: string;
    hours: string;
    minutes: string;
    /**
     * accessible name of the AM/PM group
     */
    period: string;
    am?: string;
    pm?: string;
};
export type PickerOptions = {
    /**
     * initial value; defaults to the start of the current hour
     */
    default?: DateInput;
    /**
     * element that receives DOM events and, when closed, the formatted value
     * (the `value` of an `<input>`, or a `data-value` attribute otherwise)
     */
    el?: HTMLElement;
    /**
     * how the value is written to `el`
     */
    format?: Intl.DateTimeFormatOptions | ((date: Date) => string);
    /**
     * BCP 47 locale used for all text; defaults to the browser locale
     */
    locale?: string;
    /**
     * first day of the week, 0 (Sunday) to 6 (Saturday); defaults to the locale's
     */
    weekStart?: number;
    /**
     * `'h12'` for a 12-hour clock with AM/PM, `'h23'` for a
     * 24-hour clock; defaults to the locale's
     */
    hourCycle?: 'h12' | 'h23' | 'h11' | 'h24';
    /**
     * earliest selectable day
     */
    min?: DateInput;
    /**
     * latest selectable day
     */
    max?: DateInput;
    /**
     * return `false` to disable a day
     */
    dateValidator?: (date: Date) => boolean;
    /**
     * element the dialog is appended to; defaults to `document.body`
     */
    container?: HTMLElement;
    /**
     * cancel when the backdrop is clicked; defaults to `true`
     */
    closeOnBackdropClick?: boolean;
    styles?: Partial<PickerStyles>;
    labels?: Partial<PickerLabels>;
};
export type PickerEvent = 'open' | 'close' | 'submit' | 'cancel' | 'change' | 'change:date' | 'change:time';
/** @type {Readonly<PickerStyles>} */
export declare const defaultStyles: Readonly<PickerStyles>;
/** @type {Readonly<PickerLabels>} */
export declare const defaultLabels: Readonly<PickerLabels>;
export default class MaterialDatetimePicker extends Events {
    #private;
    /** @type {PickerOptions & { closeOnBackdropClick: boolean, styles: PickerStyles, labels: PickerLabels }} */
    options: PickerOptions & {
        closeOnBackdropClick: boolean;
        styles: PickerStyles;
        labels: PickerLabels;
    };
    /** Default CSS class names, see {@link PickerStyles}. */
    static defaultStyles: Readonly<PickerStyles>;
    /** Default (English) labels, see {@link PickerLabels}. */
    static defaultLabels: Readonly<PickerLabels>;
    /**
     * @param {PickerOptions} [options]
     */
    constructor(options?: PickerOptions);
    /** `true` while the dialog is open (and not in the middle of closing). */
    get isOpen(): boolean;
    /** The `<dialog>` element while the picker is open, otherwise `null`. */
    get dialog(): HTMLDialogElement | null;
    /**
     * Open the picker as a modal dialog.
     *
     * @returns {this}
     */
    open(): this;
    /**
     * Close the picker, keeping the current value. Resolves once the dialog has
     * been removed from the DOM.
     *
     * @returns {Promise<void>}
     */
    close(): Promise<void>;
    /**
     * Confirm the current value, fire `submit` and close.
     *
     * @returns {Promise<void>}
     */
    submit(): Promise<void>;
    /**
     * Restore the value from when the picker was opened, fire `cancel` and close.
     * Pressing Esc or clicking the backdrop does the same.
     *
     * @returns {Promise<void>}
     */
    cancel(): Promise<void>;
    /**
     * Remove the dialog immediately and drop every listener.
     */
    destroy(): void;
    /**
     * The selected date and time as a new `Date`.
     *
     * @returns {Date}
     */
    get(): Date;
    /**
     * Update the selected date and time. The value is rounded to the nearest
     * five minutes.
     *
     * @param {DateInput} value
     * @param {{ silent?: boolean }} [options] when `silent` is true no events are fired
     * @returns {this}
     */
    set(value: DateInput, { silent }?: {
        silent?: boolean;
    }): this;
}
export { MaterialDatetimePicker };
