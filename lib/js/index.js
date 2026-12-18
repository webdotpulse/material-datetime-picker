import Events from './events.js';
import {
  MINUTE_STEP,
  addDays,
  addMonths,
  fromDateKey,
  getFirstDayOfWeek,
  isSameDay,
  quantize,
  startOfDay,
  startOfHour,
  startOfMonth,
  toDate
} from './date-utils.js';
import { nextRotation, positionFromPoint, resolveHourCycle } from './clock.js';
import { calendarRowsTemplate, dialogTemplate } from './templates.js';

/** @typedef {import('./date-utils.js').DateInput} DateInput */

/**
 * CSS class names used by the picker. Override any of them through the
 * `styles` option to integrate with your own stylesheet.
 *
 * @typedef {object} PickerStyles
 * @property {string} dialog the `<dialog>` element
 * @property {string} container the calendar panel
 * @property {string} month the month navigation bar
 * @property {string} back the previous month button
 * @property {string} next the next month button
 * @property {string} dayTable the calendar `<table>`
 * @property {string} dayHead the calendar `<thead>`
 * @property {string} dayHeadElem each weekday heading
 * @property {string} dayRow each calendar row
 * @property {string} dayBody the calendar `<tbody>`
 * @property {string} dayBodyElem each day cell
 * @property {string} dayConcealed empty cells before/after the month
 * @property {string} dayDisabled day cells rejected by `min`, `max` or `dateValidator`
 * @property {string} selectedDay the selected day cell
 * @property {string} clockNum each number on the clock face
 */

/**
 * Text used by the picker, for localisation. `am` and `pm` default to the
 * locale's day period names.
 *
 * @typedef {object} PickerLabels
 * @property {string} title accessible name of the dialog
 * @property {string} cancel
 * @property {string} ok
 * @property {string} previousMonth
 * @property {string} nextMonth
 * @property {string} showCalendar
 * @property {string} showClock
 * @property {string} hours
 * @property {string} minutes
 * @property {string} period accessible name of the AM/PM group
 * @property {string} [am]
 * @property {string} [pm]
 */

/**
 * @typedef {object} PickerOptions
 * @property {DateInput} [default] initial value; defaults to the start of the current hour
 * @property {HTMLElement} [el] element that receives DOM events and, when closed, the formatted value
 *   (the `value` of an `<input>`, or a `data-value` attribute otherwise)
 * @property {Intl.DateTimeFormatOptions | ((date: Date) => string)} [format] how the value is written to `el`
 * @property {string} [locale] BCP 47 locale used for all text; defaults to the browser locale
 * @property {number} [weekStart] first day of the week, 0 (Sunday) to 6 (Saturday); defaults to the locale's
 * @property {'h12' | 'h23' | 'h11' | 'h24'} [hourCycle] `'h12'` for a 12-hour clock with AM/PM, `'h23'` for a
 *   24-hour clock; defaults to the locale's
 * @property {DateInput} [min] earliest selectable day
 * @property {DateInput} [max] latest selectable day
 * @property {(date: Date) => boolean} [dateValidator] return `false` to disable a day
 * @property {HTMLElement} [container] element the dialog is appended to; defaults to `document.body`
 * @property {boolean} [closeOnBackdropClick] cancel when the backdrop is clicked; defaults to `true`
 * @property {Partial<PickerStyles>} [styles]
 * @property {Partial<PickerLabels>} [labels]
 */

/**
 * @typedef {'open' | 'close' | 'submit' | 'cancel' | 'change' | 'change:date' | 'change:time'} PickerEvent
 */

const PREFIX = 'c-datepicker';

/** @type {Readonly<PickerStyles>} */
export const defaultStyles = Object.freeze({
  dialog: PREFIX,
  container: `${PREFIX}__calendar`,
  month: `${PREFIX}__month`,
  back: `${PREFIX}__back`,
  next: `${PREFIX}__next`,
  dayTable: `${PREFIX}__days`,
  dayHead: `${PREFIX}__days-head`,
  dayHeadElem: `${PREFIX}__day-head`,
  dayRow: `${PREFIX}__days-row`,
  dayBody: `${PREFIX}__days-body`,
  dayBodyElem: `${PREFIX}__day-body`,
  dayConcealed: `${PREFIX}__day--concealed`,
  dayDisabled: `${PREFIX}__day--disabled`,
  selectedDay: `${PREFIX}__day--selected`,
  clockNum: `${PREFIX}__clock__num`
});

/** @type {Readonly<PickerLabels>} */
export const defaultLabels = Object.freeze({
  title: 'Choose date and time',
  cancel: 'Cancel',
  ok: 'OK',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  showCalendar: 'Show calendar',
  showClock: 'Show clock',
  hours: 'Hours',
  minutes: 'Minutes',
  period: 'AM or PM'
});

let instanceCount = 0;

export default class MaterialDatetimePicker extends Events {
  /** Default CSS class names, see {@link PickerStyles}. */
  static defaultStyles = defaultStyles;
  /** Default (English) labels, see {@link PickerLabels}. */
  static defaultLabels = defaultLabels;

  /** @type {Date} */
  #value;
  /** value when the dialog was opened, restored on cancel */
  /** @type {Date} */
  #committed;
  /** first day of the month shown in the calendar */
  /** @type {Date} */
  #viewMonth;
  /** day holding the roving tabindex in the calendar grid */
  /** @type {Date} */
  #focusDate;
  /** @type {'calendar' | 'clock'} */
  #view = 'calendar';
  /** @type {'hours' | 'minutes'} */
  #face = 'hours';
  /** @type {HTMLDialogElement | null} */
  #dialog = null;
  /** @type {AbortController | null} */
  #abort = null;
  #closing = false;
  /** the last rotation of each clock hand, unwrapped so it animates the short way round */
  #handRotation = {
    hours: /** @type {number | null} */ (null),
    minutes: /** @type {number | null} */ (null)
  };
  /** pointer currently dragging the clock hand */
  /** @type {number | null} */
  #dragPointer = null;
  /** swallow the click that follows a pointer interaction handled by the dial */
  #suppressClick = false;
  #id;
  #locale;
  /** @type {'h12' | 'h23'} */
  #hourCycle;
  #weekStart;
  #fmt;
  /** @type {Date | null} */
  #min;
  /** @type {Date | null} */
  #max;

  /**
   * @param {PickerOptions} [options]
   */
  constructor(options = {}) {
    super();
    if (typeof options.format === 'string') {
      throw new TypeError(
        'MaterialDatetimePicker: moment format strings are no longer supported. ' +
          'Pass Intl.DateTimeFormat options or a function instead.'
      );
    }

    /** @type {PickerOptions & { closeOnBackdropClick: boolean, styles: PickerStyles, labels: PickerLabels }} */
    this.options = {
      format: { dateStyle: 'short' },
      closeOnBackdropClick: true,
      ...options,
      styles: { ...defaultStyles, ...options.styles },
      labels: { ...defaultLabels, ...options.labels }
    };

    instanceCount += 1;
    this.#id = `${PREFIX}-${instanceCount}`;
    this.#locale = new Intl.DateTimeFormat(options.locale).resolvedOptions().locale;
    this.#weekStart = options.weekStart ?? getFirstDayOfWeek(this.#locale);
    this.#hourCycle = resolveHourCycle(options.hourCycle, this.#locale);
    this.#fmt = createFormatters(
      this.#locale,
      this.options.format,
      options.hourCycle == null ? undefined : this.#hourCycle
    );
    this.#min = options.min == null ? null : startOfDay(toDate(options.min));
    this.#max = options.max == null ? null : startOfDay(toDate(options.max));

    this.#value = quantize(
      options.default == null ? startOfHour(new Date()) : toDate(options.default)
    );
    this.#committed = new Date(this.#value);
    this.#viewMonth = startOfMonth(this.#value);
    this.#focusDate = startOfDay(this.#value);

    // mirror every event as a DOM CustomEvent on `el`
    this.on('*', (/** @type {string} */ eventName, /** @type {Date | undefined} */ value) => {
      this.options.el?.dispatchEvent(
        new CustomEvent(eventName, { detail: { value: value && new Date(value), picker: this } })
      );
    });
  }

  /** `true` while the dialog is open (and not in the middle of closing). */
  get isOpen() {
    return this.#dialog !== null && !this.#closing;
  }

  /** The `<dialog>` element while the picker is open, otherwise `null`. */
  get dialog() {
    return this.#dialog;
  }

  /**
   * Open the picker as a modal dialog.
   *
   * @returns {this}
   */
  open() {
    if (this.isOpen) return this;
    if (this.#dialog) this.#teardown(); // re-opened while the close animation was running

    this.#committed = new Date(this.#value);
    this.#viewMonth = startOfMonth(this.#value);
    this.#focusDate = startOfDay(this.#value);
    this.#view = 'calendar';
    this.#face = 'hours';
    this.#handRotation = { hours: null, minutes: null };

    const container = this.options.container ?? document.body;
    const template = document.createElement('template');
    template.innerHTML = dialogTemplate({
      id: this.#id,
      lang: this.options.locale && this.#locale,
      lightDismiss: this.options.closeOnBackdropClick,
      styles: this.options.styles,
      labels: {
        ...this.options.labels,
        am: this.options.labels.am ?? this.#fmt.am,
        pm: this.options.labels.pm ?? this.#fmt.pm
      },
      weekdays: this.#fmt.weekdays(this.#weekStart),
      hourCycle: this.#hourCycle,
      hourOptions: this.#hourOptions(),
      minuteOptions: Array.from({ length: 12 }, (_, i) => ({
        value: i * MINUTE_STEP,
        label: this.#fmt.twoDigits(i * MINUTE_STEP),
        position: i
      }))
    });
    const dialog = /** @type {HTMLDialogElement} */ (template.content.firstElementChild);
    // positions are applied through the CSSOM so the markup has no inline styles
    for (const item of dialog.querySelectorAll('[data-pos]')) {
      /** @type {HTMLElement} */ (item).style.setProperty(
        '--i',
        String(item.getAttribute('data-pos'))
      );
    }
    container.append(dialog);
    this.#dialog = dialog;
    this.#closing = false;

    this.#bindEvents(dialog);
    this.#render();
    dialog.showModal();
    this.#focusDefault();

    this.trigger('open', this.get());
    return this;
  }

  /**
   * Close the picker, keeping the current value. Resolves once the dialog has
   * been removed from the DOM.
   *
   * @returns {Promise<void>}
   */
  async close() {
    const dialog = this.#dialog;
    if (!dialog || this.#closing) return;
    this.#closing = true;
    this.#syncElement();

    if (!supportsTopLayerExitTransition()) {
      // play the exit transition while the dialog is still in the top layer
      dialog.setAttribute('data-closing', '');
      await settleAnimations(dialog);
      dialog.removeAttribute('data-closing');
    }
    if (dialog.open) dialog.close();
    await settleAnimations(dialog);

    if (this.#dialog === dialog) {
      this.#teardown();
      this.trigger('close', this.get());
    }
  }

  /**
   * Confirm the current value, fire `submit` and close.
   *
   * @returns {Promise<void>}
   */
  submit() {
    if (!this.isOpen) return Promise.resolve();
    this.#committed = new Date(this.#value);
    this.trigger('submit', this.get());
    return this.close();
  }

  /**
   * Restore the value from when the picker was opened, fire `cancel` and close.
   * Pressing Esc or clicking the backdrop does the same.
   *
   * @returns {Promise<void>}
   */
  cancel() {
    if (!this.isOpen) return Promise.resolve();
    this.set(this.#committed);
    this.trigger('cancel', this.get());
    return this.close();
  }

  /**
   * Remove the dialog immediately and drop every listener.
   */
  destroy() {
    if (this.#dialog?.open) this.#dialog.close();
    this.#teardown();
    this.off();
  }

  /**
   * The selected date and time as a new `Date`.
   *
   * @returns {Date}
   */
  get() {
    return new Date(this.#value);
  }

  /**
   * Update the selected date and time. The value is rounded to the nearest
   * five minutes.
   *
   * @param {DateInput} value
   * @param {{ silent?: boolean }} [options] when `silent` is true no events are fired
   * @returns {this}
   */
  set(value, { silent = false } = {}) {
    const next = quantize(toDate(value));
    const prev = this.#value;

    const events = [];
    if (!isSameDay(prev, next)) events.push('change:date');
    if (prev.getHours() !== next.getHours() || prev.getMinutes() !== next.getMinutes()) {
      events.push('change:time');
    }

    this.#value = next;
    if (events.includes('change:date')) {
      this.#viewMonth = startOfMonth(next);
      this.#focusDate = startOfDay(next);
    }

    if (this.isOpen) {
      this.#render();
    } else {
      this.#syncElement();
    }

    if (events.length && !silent) {
      this.trigger(['change', ...events].join(' '), this.get());
    }
    return this;
  }

  // ---------------------------------------------------------------------------
  // Events
  // ---------------------------------------------------------------------------

  /**
   * Hour radios in keyboard order. A 12-hour clock has 12 o'clock (value 0)
   * then 1 to 11. A 24-hour clock has 0 to 23: 1 to 12 on the outer ring and
   * 00, 13 to 23 on the inner ring.
   *
   * @returns {import('./templates.js').ClockOption[]}
   */
  #hourOptions() {
    if (this.#hourCycle === 'h12') {
      return Array.from({ length: 12 }, (_, i) => ({
        value: i,
        label: this.#fmt.number(i === 0 ? 12 : i),
        position: i
      }));
    }
    return Array.from({ length: 24 }, (_, hour) => ({
      value: hour,
      label: hour === 0 ? this.#fmt.twoDigits(0) : this.#fmt.number(hour),
      position: hour % 12,
      inner: hour === 0 || hour > 12
    }));
  }

  /**
   * @param {HTMLDialogElement} dialog
   */
  #bindEvents(dialog) {
    this.#abort = new AbortController();
    const { signal } = this.#abort;

    dialog.addEventListener('click', (e) => this.#onClick(e), { signal });
    dialog.addEventListener('keydown', (e) => this.#onKeydown(e), { signal });
    dialog.addEventListener('change', (e) => this.#onChange(e), { signal });
    this.#bindDial(dialog, signal);

    // Esc, the Android back gesture and (with closedby="any") backdrop clicks
    dialog.addEventListener(
      'cancel',
      (e) => {
        e.preventDefault();
        this.cancel();
      },
      { signal }
    );
    // the browser may close the dialog without a cancelable `cancel` event
    dialog.addEventListener(
      'close',
      () => {
        if (!this.#closing) this.cancel();
      },
      { signal }
    );

    // light dismiss for browsers without <dialog closedby> (Safari)
    if (this.options.closeOnBackdropClick && !('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => (pressedOutside = isOutside(e, dialog)), {
        signal
      });
      dialog.addEventListener(
        'pointerup',
        (e) => {
          if (pressedOutside && isOutside(e, dialog)) this.cancel();
          pressedOutside = false;
        },
        { signal }
      );
    }
  }

  /**
   * Pointer support for the clock: press or drag anywhere on the dial and the
   * hand follows, snapping to the nearest number. Releasing on the hours face
   * moves on to the minutes. Keyboard users get native radio groups.
   *
   * @param {HTMLDialogElement} dialog
   * @param {AbortSignal} signal
   */
  #bindDial(dialog, signal) {
    const dial = /** @type {HTMLElement} */ (dialog.querySelector('.c-datepicker__clock-dial'));
    const end = (/** @type {PointerEvent} */ e, /** @type {boolean} */ commit) => {
      if (this.#dragPointer !== e.pointerId) return;
      this.#dragPointer = null;
      delete dial.dataset.dragging;
      if (!commit) return;
      if (this.#face === 'hours') this.#showView('clock', 'minutes');
      this.#focusDefault({ focusVisible: false });
    };

    dial.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0 || this.#dragPointer !== null) return;
        // stop the press from moving focus or selecting text; focus is set on release
        e.preventDefault();
        this.#suppressClick = true;
        this.#dragPointer = e.pointerId;
        dial.dataset.dragging = '';
        try {
          dial.setPointerCapture(e.pointerId);
        } catch {
          // not supported (or synthetic pointer): pointerup still bubbles to the dial
        }
        this.#pickFromPointer(e, dial);
      },
      { signal }
    );
    dial.addEventListener(
      'pointermove',
      (e) => {
        if (this.#dragPointer === e.pointerId) this.#pickFromPointer(e, dial);
      },
      { signal }
    );
    dial.addEventListener('pointerup', (e) => end(e, true), { signal });
    dial.addEventListener('pointercancel', (e) => end(e, false), { signal });
    dial.addEventListener('lostpointercapture', (e) => end(e, false), { signal });

    // the click synthesised after a handled press would toggle a radio again
    dialog.addEventListener(
      'click',
      (e) => {
        if (!this.#suppressClick) return;
        this.#suppressClick = false;
        if (e.target instanceof Node && dial.contains(e.target)) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      { capture: true, signal }
    );
    dialog.addEventListener('keydown', () => (this.#suppressClick = false), {
      capture: true,
      signal
    });
  }

  /**
   * Select the clock number under (or nearest in angle to) a pointer.
   *
   * @param {PointerEvent} e
   * @param {HTMLElement} dial
   */
  #pickFromPointer(e, dial) {
    // a press directly on a number picks that number, whatever the geometry
    const hit =
      e.type === 'pointerdown' && e.target instanceof Element
        ? e.target.closest('.c-datepicker__clock-item')
        : null;
    let input = hit?.querySelector('input') ?? null;

    if (!input) {
      const face = this.#$(`.js-clock-${this.#face}`);
      const rect = dial.getBoundingClientRect();
      if (!rect.width) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const { position, distance } = positionFromPoint(e.clientX - cx, e.clientY - cy);
      // the very centre has no meaningful angle
      if (distance < rect.width * 0.08) return;

      // on a 24-hour clock two numbers share each angle: take the nearer ring
      let best = Infinity;
      for (const item of face.querySelectorAll(
        `.c-datepicker__clock-item[data-pos="${position}"]`
      )) {
        const label = /** @type {HTMLElement} */ (item.querySelector('label'));
        const r = label.getBoundingClientRect();
        const ringDistance = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy);
        const score = Math.abs(ringDistance - distance);
        if (score < best) {
          best = score;
          input = item.querySelector('input');
        }
      }
    }

    if (!input || input.checked) return;
    const face = /** @type {HTMLElement} */ (input.closest('[data-face]')).dataset.face;
    this.#applyClockValue(/** @type {'hours' | 'minutes'} */ (face), Number(input.value));
  }

  /**
   * @param {'hours' | 'minutes'} face
   * @param {number} value radio value
   */
  #applyClockValue(face, value) {
    if (face === 'minutes') this.#setTime({ minutes: value });
    else if (this.#hourCycle === 'h12') this.#setHour12(value);
    else this.#setTime({ hours: value });
  }

  /**
   * @param {MouseEvent} e
   */
  #onClick(e) {
    const target = /** @type {Element} */ (e.target);

    const day = target.closest('td[data-date]');
    if (day instanceof HTMLElement) {
      this.#selectDay(fromDateKey(/** @type {string} */ (day.dataset.date)));
      return;
    }

    const action = target.closest('[data-action]');
    if (!(action instanceof HTMLElement)) return;
    switch (action.dataset.action) {
      case 'show-calendar':
        this.#showView('calendar');
        break;
      case 'show-clock':
        this.#showView('clock');
        break;
      case 'show-hours':
        this.#showView('clock', 'hours');
        break;
      case 'show-minutes':
        this.#showView('clock', 'minutes');
        break;
      case 'prev-month':
        this.#moveFocus(addMonths(this.#focusDate, -1), { focus: false });
        break;
      case 'next-month':
        this.#moveFocus(addMonths(this.#focusDate, 1), { focus: false });
        break;
      case 'cancel':
        this.cancel();
        break;
      case 'ok':
        this.submit();
        break;
      default:
    }
  }

  /**
   * @param {Event} e
   */
  #onChange(e) {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'radio') return;
    switch (input.name) {
      case `${this.#id}-hours`:
        this.#applyClockValue('hours', Number(input.value));
        break;
      case `${this.#id}-minutes`:
        this.#applyClockValue('minutes', Number(input.value));
        break;
      case `${this.#id}-period`:
        this.#setPeriod(/** @type {'am' | 'pm'} */ (input.value));
        break;
      default:
    }
  }

  /**
   * Keyboard support for the calendar grid, following the WAI-ARIA date
   * picker dialog pattern.
   *
   * @param {KeyboardEvent} e
   */
  #onKeydown(e) {
    const target = /** @type {Element} */ (e.target);

    // Enter on an hour moves on to the minutes
    if (
      e.key === 'Enter' &&
      target instanceof HTMLInputElement &&
      target.name === `${this.#id}-hours`
    ) {
      e.preventDefault();
      this.#showView('clock', 'minutes');
      return;
    }

    if (!(target instanceof HTMLElement) || !target.matches('td[data-date]')) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;

    const current = this.#focusDate;
    /** @type {Date | null} */
    let next;
    switch (e.key) {
      case 'ArrowLeft':
        next = addDays(current, -1);
        break;
      case 'ArrowRight':
        next = addDays(current, 1);
        break;
      case 'ArrowUp':
        next = addDays(current, -7);
        break;
      case 'ArrowDown':
        next = addDays(current, 7);
        break;
      case 'Home':
        next = addDays(current, -((current.getDay() - this.#weekStart + 7) % 7));
        break;
      case 'End':
        next = addDays(current, 6 - ((current.getDay() - this.#weekStart + 7) % 7));
        break;
      case 'PageUp':
        next = addMonths(current, e.shiftKey ? -12 : -1);
        break;
      case 'PageDown':
        next = addMonths(current, e.shiftKey ? 12 : 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        this.#selectDay(current);
        return;
      default:
        return;
    }
    e.preventDefault();
    this.#moveFocus(next);
  }

  // ---------------------------------------------------------------------------
  // State changes from the UI
  // ---------------------------------------------------------------------------

  /**
   * @param {Date} day
   */
  #selectDay(day) {
    if (this.#isDisabled(day)) return;
    const next = new Date(this.#value);
    next.setFullYear(day.getFullYear(), day.getMonth(), day.getDate());
    this.#focusDate = startOfDay(day);
    this.set(next);
  }

  /**
   * @param {number} hour12 0 (12 o'clock) to 11
   */
  #setHour12(hour12) {
    const isPm = this.#value.getHours() >= 12;
    this.#setTime({ hours: hour12 + (isPm ? 12 : 0) });
  }

  /**
   * @param {'am' | 'pm'} period
   */
  #setPeriod(period) {
    const hours = this.#value.getHours();
    if (period === 'pm' && hours < 12) this.#setTime({ hours: hours + 12 });
    if (period === 'am' && hours >= 12) this.#setTime({ hours: hours - 12 });
  }

  /**
   * @param {{ hours?: number, minutes?: number }} time
   */
  #setTime({ hours = this.#value.getHours(), minutes = this.#value.getMinutes() }) {
    const next = new Date(this.#value);
    next.setHours(hours, minutes);
    this.set(next);
  }

  /**
   * Move the calendar's roving focus, changing month when needed.
   *
   * @param {Date} date
   * @param {{ focus?: boolean }} [options] move DOM focus to the new cell
   */
  #moveFocus(date, { focus = true } = {}) {
    this.#focusDate = startOfDay(date);
    this.#viewMonth = startOfMonth(date);
    this.#renderCalendar();
    if (focus) this.#focusedCell()?.focus();
  }

  /**
   * @param {'calendar' | 'clock'} view
   * @param {'hours' | 'minutes'} [face]
   */
  #showView(view, face = this.#face) {
    this.#view = view;
    this.#face = face;
    this.#renderView();
    // keep focus inside the dialog when the focused element was just hidden
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.#dialog?.contains(active) && !isRendered(active)) {
      this.#focusDefault();
    }
  }

  /**
   * @param {Date} day
   * @returns {boolean}
   */
  #isDisabled(day) {
    if (this.#min && day < this.#min) return true;
    if (this.#max && day > this.#max) return true;
    return this.options.dateValidator ? !this.options.dateValidator(new Date(day)) : false;
  }

  /**
   * Write the formatted value to `el`.
   */
  #syncElement() {
    const { el } = this.options;
    if (!el) return;
    const text = this.#fmt.output(this.#value);
    if (el instanceof HTMLInputElement) {
      el.value = text;
    } else {
      el.setAttribute('data-value', text);
    }
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------

  #render() {
    this.#renderHeader();
    this.#renderCalendar();
    this.#renderClock();
    this.#renderView();
  }

  #renderHeader() {
    const value = this.#value;
    const { labels } = this.options;
    const hour = value.getHours();
    const hour12 = this.#hourCycle === 'h12';
    const hours = hour12 ? this.#fmt.number(hour % 12 || 12) : this.#fmt.twoDigits(hour);
    const minutes = this.#fmt.twoDigits(value.getMinutes());

    this.#$('.js-day').textContent = this.#fmt.weekday(value);
    this.#$('.js-date-month').textContent = this.#fmt.monthYearShort(value);
    this.#$('.js-date-day').textContent = this.#fmt.day(value);
    this.#$('.js-date').setAttribute('aria-label', this.#fmt.fullDate(value));
    this.#$('.js-date-hours').textContent = hours;
    this.#$('.js-date-hours').setAttribute('aria-label', `${labels.hours}: ${hours}`);
    this.#$('.js-date-minutes').textContent = minutes;
    this.#$('.js-date-minutes').setAttribute('aria-label', `${labels.minutes}: ${minutes}`);
    if (hour12) {
      this.#$('.js-date-period').textContent =
        hour < 12 ? (labels.am ?? this.#fmt.am) : (labels.pm ?? this.#fmt.pm);
    }
  }

  #renderCalendar() {
    const tbody = this.#$('.js-days');
    const hadFocus = tbody.contains(document.activeElement);

    // only touch the live region when the month really changes
    const monthLabel = this.#$('.js-month-label');
    const monthText = this.#fmt.monthYear(this.#viewMonth);
    if (monthLabel.textContent !== monthText) monthLabel.textContent = monthText;

    tbody.innerHTML = calendarRowsTemplate({
      viewMonth: this.#viewMonth,
      selected: this.#value,
      focused: this.#focusDate,
      today: new Date(),
      weekStart: this.#weekStart,
      isDisabled: (day) => this.#isDisabled(day),
      formatDay: this.#fmt.dayNumber,
      formatFullDate: this.#fmt.fullDate,
      styles: this.options.styles
    });

    const prev = /** @type {HTMLButtonElement} */ (this.#$('[data-action="prev-month"]'));
    const next = /** @type {HTMLButtonElement} */ (this.#$('[data-action="next-month"]'));
    prev.disabled = !!this.#min && addDays(this.#viewMonth, -1) < this.#min;
    next.disabled = !!this.#max && addMonths(this.#viewMonth, 1) > this.#max;

    const active = document.activeElement;
    const lostFocus = (active === prev && prev.disabled) || (active === next && next.disabled);
    if (hadFocus || lostFocus) this.#focusedCell()?.focus();
  }

  #renderClock() {
    const hours = this.#value.getHours();
    const minutes = this.#value.getMinutes();
    const period = hours >= 12 ? 'pm' : 'am';
    const hourValue = this.#hourCycle === 'h12' ? hours % 12 : hours;

    for (const input of /** @type {NodeListOf<HTMLInputElement>} */ (
      this.#dialog?.querySelectorAll('input[type="radio"]') ?? []
    )) {
      const value = input.value;
      if (input.name === `${this.#id}-hours`) input.checked = Number(value) === hourValue;
      else if (input.name === `${this.#id}-minutes`) input.checked = Number(value) === minutes;
      else if (input.name === `${this.#id}-period`) input.checked = value === period;
    }

    this.#setHand('hours', hours % 12, this.#hourCycle === 'h23' && (hours === 0 || hours > 12));
    this.#setHand('minutes', Math.round(minutes / MINUTE_STEP) % 12, false);
  }

  /**
   * Point a clock hand at a position. The rotation is unwrapped so the CSS
   * transition always takes the short way round (11 to 12 o'clock is +30deg).
   *
   * @param {'hours' | 'minutes'} face
   * @param {number} position 0 to 11
   * @param {boolean} inner pointing at the inner ring
   */
  #setHand(face, position, inner) {
    const el = this.#$(`.js-clock-${face}`);
    const rotation = nextRotation(this.#handRotation[face], position);
    this.#handRotation[face] = rotation;
    el.style.setProperty('--_mdtp-hand-rotation', `${rotation}deg`);
    el.toggleAttribute('data-inner', inner);
  }

  #renderView() {
    const dialog = /** @type {HTMLDialogElement} */ (this.#dialog);
    const isClock = this.#view === 'clock';
    dialog.dataset.view = this.#view;
    dialog.dataset.face = this.#face;

    this.#$('[data-panel="calendar"]').hidden = isClock;
    this.#$('[data-panel="clock"]').hidden = !isClock;
    this.#$('.js-clock-hours').hidden = this.#face !== 'hours';
    this.#$('.js-clock-minutes').hidden = this.#face !== 'minutes';
    this.#$('.js-show-calendar').setAttribute('aria-pressed', String(!isClock));
    this.#$('.js-show-clock').setAttribute('aria-pressed', String(isClock));
  }

  /**
   * Focus the most useful control in the current view.
   *
   * @param {FocusOptions & { focusVisible?: boolean }} [options]
   */
  #focusDefault(options) {
    if (this.#view === 'calendar') {
      this.#focusedCell()?.focus(options);
    } else {
      const face = this.#$(`.js-clock-${this.#face}`);
      /** @type {HTMLElement | null} */ (
        face.querySelector('input:checked') ?? face.querySelector('input')
      )?.focus(options);
    }
  }

  /**
   * @returns {HTMLElement | null}
   */
  #focusedCell() {
    return this.#dialog?.querySelector('td[tabindex="0"]') ?? null;
  }

  /**
   * @param {string} selector
   * @returns {HTMLElement}
   */
  #$(selector) {
    const el = this.#dialog?.querySelector(selector);
    if (!(el instanceof HTMLElement)) {
      throw new Error(`MaterialDatetimePicker: element "${selector}" not found`);
    }
    return el;
  }

  #teardown() {
    this.#abort?.abort();
    this.#abort = null;
    this.#dragPointer = null;
    this.#suppressClick = false;
    this.#dialog?.remove();
    this.#dialog = null;
    this.#closing = false;
  }
}

export { MaterialDatetimePicker };

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

/**
 * @param {string} locale
 * @param {PickerOptions['format']} format
 * @param {'h12' | 'h23'} [hourCycle] explicit `hourCycle` option, applied to the output format
 */
function createFormatters(locale, format, hourCycle) {
  /** @param {Intl.DateTimeFormatOptions} options */
  const dtf = (options) => new Intl.DateTimeFormat(locale, options);
  /** @param {Intl.DateTimeFormat} f */
  const fmt = (f) => (/** @type {Date} */ date) => f.format(date);
  /** @param {number} hour */
  const dayPeriod = (hour) =>
    dtf({ hour: 'numeric', hour12: true })
      .formatToParts(new Date(2000, 0, 1, hour))
      .find((part) => part.type === 'dayPeriod')?.value;

  const dayFormat = dtf({ day: 'numeric' });
  const weekdayNarrow = dtf({ weekday: 'narrow' });
  const weekdayLong = dtf({ weekday: 'long' });
  const number = new Intl.NumberFormat(locale, { useGrouping: false });
  const twoDigits = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });

  return {
    weekday: fmt(weekdayLong),
    monthYearShort: fmt(dtf({ month: 'short', year: 'numeric' })),
    monthYear: fmt(dtf({ month: 'long', year: 'numeric' })),
    day: fmt(dayFormat),
    /** just the number for the calendar grid ("1", not "1日"), in the locale's digits */
    dayNumber: (/** @type {Date} */ date) =>
      dayFormat.formatToParts(date).find((part) => part.type === 'day')?.value ??
      dayFormat.format(date),
    fullDate: fmt(dtf({ dateStyle: 'full' })),
    output: typeof format === 'function' ? format : fmt(dtf(outputOptions(format, hourCycle))),
    number: (/** @type {number} */ n) => number.format(n),
    twoDigits: (/** @type {number} */ n) => twoDigits.format(n),
    am: dayPeriod(9) ?? 'AM',
    pm: dayPeriod(21) ?? 'PM',
    /**
     * Weekday names starting at `weekStart`.
     *
     * @param {number} weekStart
     */
    weekdays(weekStart) {
      // 1 January 2017 was a Sunday
      return Array.from({ length: 7 }, (_, i) => {
        const date = new Date(2017, 0, 1 + ((weekStart + i) % 7));
        return { narrow: weekdayNarrow.format(date), long: weekdayLong.format(date) };
      });
    }
  };
}

/**
 * The `Intl` options for the value written to `el`. An explicit `hourCycle`
 * option is applied unless the format chooses its own.
 *
 * @param {Intl.DateTimeFormatOptions | undefined} format
 * @param {'h12' | 'h23' | undefined} hourCycle
 * @returns {Intl.DateTimeFormatOptions}
 */
function outputOptions(format = { dateStyle: 'short' }, hourCycle) {
  if (!hourCycle || 'hour12' in format || 'hourCycle' in format) return format;
  return { ...format, hourCycle };
}

/** @type {boolean | undefined} */
let topLayerExitSupport;

/**
 * Whether the browser can keep a closing dialog in the top layer while it
 * transitions out (`overlay` + discrete `display` transitions). Firefox, for
 * example, parses `allow-discrete` without transitioning `display`.
 *
 * @returns {boolean}
 */
function supportsTopLayerExitTransition() {
  if (topLayerExitSupport !== undefined) return topLayerExitSupport;
  if (!window.CSS?.supports?.('overlay', 'auto') || !document.body) {
    topLayerExitSupport = false;
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.append(probe);
  getComputedStyle(probe).display; // force a style flush before changing display
  probe.style.display = 'none';
  topLayerExitSupport = getComputedStyle(probe).display === 'block';
  probe.remove();
  return topLayerExitSupport;
}

/**
 * Wait for running CSS transitions/animations on an element (and its
 * `::backdrop`) to finish, with a safety timeout.
 *
 * @param {Element} element
 * @returns {Promise<void>}
 */
async function settleAnimations(element) {
  const animations = element.getAnimations?.({ subtree: true }) ?? [];
  if (!animations.length) return;
  await Promise.race([
    Promise.allSettled(animations.map((a) => a.finished)),
    new Promise((resolve) => {
      setTimeout(resolve, 1000);
    })
  ]);
}

/**
 * Whether a pointer event happened outside the dialog box (on the backdrop).
 * Uses coordinates because the dialog itself is the target for clicks on
 * its padding as well as on the backdrop.
 *
 * @param {PointerEvent} e
 * @param {Element} dialog
 * @returns {boolean}
 */
function isOutside(e, dialog) {
  const r = dialog.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

/**
 * @param {HTMLElement} el
 * @returns {boolean}
 */
function isRendered(el) {
  if (el.closest('[hidden]')) return false;
  return typeof el.checkVisibility === 'function' ? el.checkVisibility() : true;
}
