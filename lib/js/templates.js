//
// HTML templates for the picker. Every dynamic value is escaped before being
// interpolated so that labels and class names supplied through options can
// never inject markup.
//

import { addDays, isSameDay, isSameMonth, startOfMonth, toDateKey } from './date-utils.js';

/**
 * @typedef {import('./index.js').PickerStyles} PickerStyles
 * @typedef {import('./index.js').PickerLabels} PickerLabels
 */

const HTML_ESCAPES = /** @type {Record<string, string>} */ ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
});

/**
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/**
 * Tagged template that escapes every interpolated value unless it was
 * produced by another `html` call (wrapped in {@link SafeHtml}).
 *
 * @param {TemplateStringsArray} strings
 * @param {...unknown} values
 * @returns {SafeHtml}
 */
export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((value, i) => {
    out += toHtml(value) + strings[i + 1];
  });
  return new SafeHtml(out);
}

export class SafeHtml {
  /** @param {string} value */
  constructor(value) {
    this.value = value;
  }

  toString() {
    return this.value;
  }
}

/**
 * @param {unknown} value
 * @returns {string}
 */
function toHtml(value) {
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(toHtml).join('');
  if (value === null || value === undefined || value === false) return '';
  return escapeHtml(value);
}

/**
 * Join truthy class names.
 *
 * @param {...(string | false | null | undefined)} names
 * @returns {string}
 */
function cx(...names) {
  return names.filter(Boolean).join(' ');
}

// Material Design icons (Apache License 2.0), inlined so the picker no
// longer depends on the Material Icons web font.
const ICONS = {
  chevronLeft: 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z',
  chevronRight: 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z',
  calendar:
    'M20 3h-1V1h-2v2H7V1H5v2H4c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 18H4V8h16v13z',
  clock:
    'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z'
};

/**
 * @param {keyof typeof ICONS} name
 * @returns {SafeHtml}
 */
function icon(name) {
  return html`<svg
    class="c-datepicker__icon"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    aria-hidden="true"
    focusable="false"
  >
    <path d="${ICONS[name]}" />
  </svg>`;
}

/**
 * @typedef {object} ClockOption
 * @property {number} value
 * @property {string} label
 * @property {number} position 0 to 11, clockwise from 12 o'clock
 * @property {boolean} [inner] shown on the inner ring (24-hour clock)
 */

/**
 * @param {object} params
 * @param {string} params.id unique id prefix for this picker instance
 * @param {'hours' | 'minutes'} params.face
 * @param {string} params.legend
 * @param {ClockOption[]} params.options in keyboard order
 * @param {string} params.numClass
 * @returns {SafeHtml}
 */
function clockFaceTemplate({ id, face, legend, options, numClass }) {
  return html` <fieldset
    class="c-datepicker__clock-face c-datepicker__clock__${face} js-clock-${face}"
    data-face="${face}"
  >
    <legend class="c-datepicker__sr-only">${legend}</legend>
    <span class="c-datepicker__clock-hand" aria-hidden="true"></span>
    ${options.map(
      ({ value, label, position, inner }) =>
        html` <span
          class="${cx('c-datepicker__clock-item', inner && 'c-datepicker__clock-item--inner')}"
          data-pos="${position}"
        >
          <label class="${numClass}">
            <input
              class="c-datepicker__sr-only"
              type="radio"
              name="${id}-${face}"
              value="${value}"
            />
            <span>${label}</span>
          </label>
        </span>`
    )}
  </fieldset>`;
}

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
export function dialogTemplate({
  id,
  lang,
  lightDismiss,
  styles,
  labels,
  weekdays,
  hourCycle,
  hourOptions,
  minuteOptions
}) {
  const hour12 = hourCycle === 'h12';
  return html` <dialog
    class="${styles.dialog}"
    aria-labelledby="${id}-title"
    data-hour-cycle="${hourCycle}"
    ${lightDismiss ? html`closedby="any"` : ''}
    ${lang ? html`lang="${lang}"` : ''}
  >
    <h1 class="c-datepicker__sr-only" id="${id}-title">${labels.title}</h1>

    <div class="c-datepicker__header">
      <div class="c-datepicker__header-day js-day"></div>
      <div class="c-datepicker__header-date">
        <button
          type="button"
          class="c-datepicker__header-date__date js-date"
          data-action="show-calendar"
        >
          <span class="c-datepicker__header-date__month js-date-month"></span>
          <span class="c-datepicker__header-date__day js-date-day"></span>
        </button>
        <span class="c-datepicker__header-date__time">
          <button
            type="button"
            class="c-datepicker__header-date__hours js-date-hours"
            data-action="show-hours"
          ></button
          ><span class="c-datepicker__header-date__separator" aria-hidden="true">:</span
          ><button
            type="button"
            class="c-datepicker__header-date__minutes js-date-minutes"
            data-action="show-minutes"
          ></button
          >${
            hour12
              ? html`<span class="c-datepicker__header-date__period js-date-period"></span>`
              : ''
          }
        </span>
      </div>
      <button
        type="button"
        class="c-datepicker__toggle c-datepicker__toggle--left js-show-calendar"
        data-action="show-calendar"
        aria-controls="${id}-calendar"
        aria-label="${labels.showCalendar}"
      >
        ${icon('calendar')}
      </button>
      <button
        type="button"
        class="c-datepicker__toggle c-datepicker__toggle--right js-show-clock"
        data-action="show-clock"
        aria-controls="${id}-clock"
        aria-label="${labels.showClock}"
      >
        ${icon('clock')}
      </button>
    </div>

    <div class="c-datepicker__panels">
      <div class="${styles.container}" id="${id}-calendar" data-panel="calendar">
        <div class="${styles.month}">
          <button
            type="button"
            class="${styles.back}"
            data-action="prev-month"
            aria-label="${labels.previousMonth}"
          >
            ${icon('chevronLeft')}
          </button>
          <h2
            class="c-datepicker__month-label js-month-label"
            id="${id}-month"
            aria-live="polite"
          ></h2>
          <button
            type="button"
            class="${styles.next}"
            data-action="next-month"
            aria-label="${labels.nextMonth}"
          >
            ${icon('chevronRight')}
          </button>
        </div>
        <table class="${styles.dayTable}" role="grid" aria-labelledby="${id}-month">
          <thead class="${styles.dayHead}">
            <tr class="${styles.dayRow}">
              ${weekdays.map(
                ({ narrow, long }) =>
                  html`<th class="${styles.dayHeadElem}" scope="col" abbr="${long}">
                    <span aria-hidden="true">${narrow}</span
                    ><span class="c-datepicker__sr-only">${long}</span>
                  </th>`
              )}
            </tr>
          </thead>
          <tbody class="${styles.dayBody} js-days"></tbody>
        </table>
      </div>

      <div class="c-datepicker__clock" id="${id}-clock" data-panel="clock" hidden>
        ${
          hour12
            ? html`<fieldset class="c-datepicker__clock__am-pm-toggle">
                <legend class="c-datepicker__sr-only">${labels.period}</legend>
                <label class="c-datepicker__period c-datepicker__period--am">
                  <input
                    class="c-datepicker__sr-only c-datepicker__clock--am"
                    type="radio"
                    name="${id}-period"
                    value="am"
                  />
                  <span>${labels.am}</span>
                </label>
                <label class="c-datepicker__period c-datepicker__period--pm">
                  <input
                    class="c-datepicker__sr-only c-datepicker__clock--pm"
                    type="radio"
                    name="${id}-period"
                    value="pm"
                  />
                  <span>${labels.pm}</span>
                </label>
              </fieldset>`
            : ''
        }
        <div class="c-datepicker__clock-dial">
          ${clockFaceTemplate({ id, face: 'hours', legend: labels.hours, options: hourOptions, numClass: styles.clockNum })}
          ${clockFaceTemplate({ id, face: 'minutes', legend: labels.minutes, options: minuteOptions, numClass: styles.clockNum })}
        </div>
      </div>
    </div>

    <div class="c-datepicker__actions">
      <button type="button" class="c-btn c-btn--flat js-cancel" data-action="cancel">
        ${labels.cancel}
      </button>
      <button type="button" class="c-btn c-btn--flat js-ok" data-action="ok">${labels.ok}</button>
    </div>
  </dialog>`.value.trim();
}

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
export function calendarRowsTemplate({
  viewMonth,
  selected,
  focused,
  today,
  weekStart,
  isDisabled,
  formatDay,
  formatFullDate,
  styles
}) {
  const first = startOfMonth(viewMonth);
  const offset = (first.getDay() - weekStart + 7) % 7;
  let day = addDays(first, -offset);

  const rows = [];
  do {
    const cells = [];
    for (let i = 0; i < 7; i += 1) {
      if (!isSameMonth(day, first)) {
        cells.push(html`<td class="${styles.dayConcealed}"></td>`);
      } else {
        const isSelected = isSameDay(day, selected);
        const disabled = isDisabled(day);
        cells.push(
          html`<td
            class="${cx(styles.dayBodyElem, isSelected && styles.selectedDay, disabled && styles.dayDisabled)}"
            data-date="${toDateKey(day)}"
            tabindex="${isSameDay(day, focused) ? 0 : -1}"
            aria-selected="${isSelected}"
            ${disabled ? html`aria-disabled="true"` : ''}
            ${isSameDay(day, today) ? html`aria-current="date"` : ''}
            aria-label="${formatFullDate(day)}"
          >
            ${formatDay(day)}
          </td>`
        );
      }
      day = addDays(day, 1);
    }
    rows.push(
      html`<tr class="${styles.dayRow}">
        ${cells}
      </tr>`
    );
  } while (isSameMonth(day, first));

  return rows.join('');
}
