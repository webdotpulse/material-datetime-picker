import { describe, expect, test, vi } from 'vitest';
import MaterialDatetimePicker, { defaultStyles } from '../lib/js/index.js';

/** @param {string} selector */
const $ = (selector) => /** @type {HTMLElement} */ (document.querySelector(selector));
/** @param {string} selector */
const $$ = (selector) => /** @type {HTMLElement[]} */ ([...document.querySelectorAll(selector)]);

/**
 * @param {import('../lib/js/index.js').PickerOptions} [options]
 */
function openPicker(options) {
  return new MaterialDatetimePicker({ locale: 'en-US', ...options }).open();
}

/**
 * @param {Element} el
 * @param {string} key
 * @param {KeyboardEventInit} [init]
 */
function press(el, key, init) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
}

/**
 * Click like a pointer user would: pointerdown, pointerup, then click.
 *
 * @param {Element} el
 */
function tap(el) {
  el.dispatchEvent(
    new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1 })
  );
  el.dispatchEvent(
    new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 1 })
  );
  /** @type {HTMLElement} */ (el).click();
}

/** @param {string} key YYYY-MM-DD */
const day = (key) => $(`td[data-date="${key}"]`);

describe('opening and closing', () => {
  test('open() adds a modal <dialog> to the DOM', () => {
    const picker = openPicker();
    const dialog = /** @type {HTMLDialogElement} */ ($('dialog.c-datepicker'));
    expect(dialog).not.toBeNull();
    expect(dialog.open).toBe(true);
    expect(picker.isOpen).toBe(true);
    expect(picker.dialog).toBe(dialog);
  });

  test('the dialog has an accessible name', () => {
    openPicker();
    const dialog = $('dialog');
    const title = document.getElementById(
      /** @type {string} */ (dialog.getAttribute('aria-labelledby'))
    );
    expect(title?.textContent).toBe('Choose date and time');
  });

  test('open() twice does not add a second dialog', () => {
    openPicker().open();
    expect($$('dialog')).toHaveLength(1);
  });

  test('close() removes the dialog and fires `close`', async () => {
    const picker = openPicker();
    const onClose = vi.fn();
    picker.on('close', onClose);
    await picker.close();
    expect($('dialog')).toBeNull();
    expect(picker.isOpen).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('the dialog is appended to `container`', () => {
    const container = document.createElement('div');
    document.body.append(container);
    openPicker({ container });
    expect(container.querySelector('dialog')).not.toBeNull();
  });

  test('backdrop clicks close the picker unless disabled', () => {
    openPicker();
    expect($('dialog').getAttribute('closedby')).toBe('any');
    document.body.innerHTML = '';
    openPicker({ closeOnBackdropClick: false });
    expect($('dialog').hasAttribute('closedby')).toBe(false);
  });

  test('can be re-opened while the close is in progress', async () => {
    const picker = openPicker();
    const closing = picker.close();
    picker.open();
    await closing;
    expect($$('dialog')).toHaveLength(1);
    expect(picker.isOpen).toBe(true);
  });

  test('destroy() removes the dialog and all listeners', () => {
    const picker = openPicker();
    const fn = vi.fn();
    picker.on('change', fn);
    picker.destroy();
    expect($('dialog')).toBeNull();
    picker.set(new Date(2000, 0, 1));
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('submit and cancel', () => {
  test('OK fires `submit` with the selected Date and closes', async () => {
    const picker = openPicker({ default: new Date(2017, 1, 1, 17, 30) });
    const onSubmit = vi.fn();
    picker.on('submit', onSubmit);
    $('.js-ok').click();
    expect(onSubmit).toHaveBeenCalledWith(new Date(2017, 1, 1, 17, 30));
    await vi.waitFor(() => expect($('dialog')).toBeNull());
  });

  test('Cancel restores the value from when the picker was opened', () => {
    const start = new Date(2017, 1, 1, 17, 30);
    const picker = openPicker({ default: start });
    const onCancel = vi.fn();
    picker.on('cancel', onCancel);

    picker.set(new Date(2018, 5, 5, 9, 0));
    $('.js-cancel').click();

    expect(onCancel).toHaveBeenCalledWith(start);
    expect(picker.get()).toEqual(start);
  });

  test('Esc (the dialog `cancel` event) cancels', () => {
    const start = new Date(2017, 1, 1, 17, 30);
    const picker = openPicker({ default: start });
    const onCancel = vi.fn();
    picker.on('cancel', onCancel);
    picker.set(new Date(2018, 5, 5));

    const event = new Event('cancel', { cancelable: true });
    $('dialog').dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(picker.get()).toEqual(start);
    expect(picker.isOpen).toBe(false);
  });

  test('re-opening shows the last submitted value', async () => {
    const picker = openPicker({ default: new Date(2017, 1, 1, 17, 30) });
    tap(day('2017-02-14'));
    await picker.submit();
    picker.open();
    expect($('.js-date-day').textContent).toBe('14');
    expect(day('2017-02-14').getAttribute('aria-selected')).toBe('true');
  });
});

describe('value', () => {
  test('defaults to the start of the current hour', () => {
    const now = new Date();
    const value = new MaterialDatetimePicker().get();
    expect(value.getMinutes()).toBe(0);
    expect(value.getHours()).toBe(now.getHours());
  });

  test('`default` is used as the initial value', () => {
    const time = '2017-02-01T17:30:00.000Z';
    expect(openPicker({ default: time }).get().toISOString()).toBe(time);
  });

  test('`default` rounds to the nearest five minutes', () => {
    expect(openPicker({ default: '2017-02-01T17:34:02.003Z' }).get().toISOString()).toBe(
      '2017-02-01T17:35:00.000Z'
    );
    expect(openPicker({ default: '2017-02-01T17:31:02.003Z' }).get().toISOString()).toBe(
      '2017-02-01T17:30:00.000Z'
    );
  });

  test('get() returns a copy', () => {
    const picker = new MaterialDatetimePicker({ default: new Date(2017, 1, 1) });
    picker.get().setFullYear(1999);
    expect(picker.get().getFullYear()).toBe(2017);
  });

  test.each([
    ['a Date', new Date('2017-02-01T18:00:00.000Z')],
    ['an ISO string', '2017-02-01T18:00:00.000Z'],
    ['a timestamp', Date.parse('2017-02-01T18:00:00.000Z')],
    ['a moment-like object', { toDate: () => new Date('2017-02-01T18:00:00.000Z') }]
  ])('set() accepts %s', (_, input) => {
    const picker = openPicker();
    picker.set(input);
    expect(picker.get().toISOString()).toBe('2017-02-01T18:00:00.000Z');
  });

  test('set() works before the picker has been opened', () => {
    const picker = new MaterialDatetimePicker();
    picker.set('2017-02-01T18:30:00.000Z');
    expect(picker.get().toISOString()).toBe('2017-02-01T18:30:00.000Z');
  });

  test('set() rounds to the nearest five minutes', () => {
    const picker = openPicker();
    picker.set('2017-02-01T18:31:04.941Z');
    expect(picker.get().toISOString()).toBe('2017-02-01T18:30:00.000Z');
    picker.set('2017-02-01T18:35:04.941Z');
    expect(picker.get().toISOString()).toBe('2017-02-01T18:35:00.000Z');
  });

  test('set() rolls minutes past :57 into the next hour without throwing (v2 crash)', () => {
    const picker = openPicker();
    picker.set(new Date(2017, 1, 1, 23, 58));
    expect(picker.get()).toEqual(new Date(2017, 1, 2, 0, 0));
    expect($('.js-date-day').textContent).toBe('2');
    expect($('.js-date-hours').textContent).toBe('12');
    expect($('.js-date-period').textContent).toBe('AM');
  });

  test('set() rejects invalid dates', () => {
    expect(() => new MaterialDatetimePicker().set('nope')).toThrow(TypeError);
  });

  test('moment format strings are rejected with a helpful error', () => {
    // @ts-expect-error v2 option on purpose
    expect(() => new MaterialDatetimePicker({ format: 'DD/MM/YY' })).toThrow(/Intl/);
  });
});

describe('change events', () => {
  test('fire `change`, `change:date` and `change:time` as appropriate', () => {
    const picker = new MaterialDatetimePicker({ default: new Date(2017, 1, 1, 10, 0) });
    const calls = /** @type {string[]} */ ([]);
    picker.on('*', (/** @type {string} */ name) => calls.push(name));

    picker.set(new Date(2017, 1, 2, 10, 0));
    expect(calls).toEqual(['change', 'change:date']);

    calls.length = 0;
    picker.set(new Date(2017, 1, 2, 11, 0));
    expect(calls).toEqual(['change', 'change:time']);

    calls.length = 0;
    picker.set(new Date(2017, 1, 2, 11, 1)); // rounds back to 11:00, nothing changes
    expect(calls).toEqual([]);
  });

  test('`silent` suppresses events', () => {
    const picker = new MaterialDatetimePicker();
    const fn = vi.fn();
    picker.on('change', fn).set(new Date(2000, 0, 1), { silent: true });
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('`el` option', () => {
  test('receives DOM CustomEvents with the value in `detail`', () => {
    const el = document.createElement('button');
    const picker = new MaterialDatetimePicker({ el });
    const listener = vi.fn();
    el.addEventListener('change:date', listener);
    picker.set(new Date(2017, 1, 1));

    const event = /** @type {CustomEvent} */ (listener.mock.calls[0][0]);
    expect(event.detail.value).toEqual(new Date(2017, 1, 1));
    expect(event.detail.picker).toBe(picker);
  });

  test('inputs receive the formatted value when the picker closes', async () => {
    const el = document.createElement('input');
    const picker = openPicker({ el, default: new Date(2017, 1, 1, 9, 0) });
    tap(day('2017-02-14'));
    expect(el.value).toBe(''); // not while the dialog is open
    await picker.submit();
    expect(el.value).toBe('2/14/17');
  });

  test('cancelling leaves the input untouched', async () => {
    const el = document.createElement('input');
    const picker = openPicker({ el, default: new Date(2017, 1, 1, 9, 0) });
    await picker.submit();
    picker.open();
    tap(day('2017-02-14'));
    await picker.cancel();
    expect(el.value).toBe('2/1/17');
  });

  test('other elements get a data-value attribute; `format` may be a function', () => {
    const el = document.createElement('div');
    const picker = new MaterialDatetimePicker({ el, format: (d) => d.toISOString() });
    picker.set('2017-02-01T18:00:00.000Z');
    expect(el.dataset.value).toBe('2017-02-01T18:00:00.000Z');
  });

  test('`format` accepts Intl.DateTimeFormat options', () => {
    const el = document.createElement('input');
    const picker = new MaterialDatetimePicker({
      el,
      locale: 'en-GB',
      format: { dateStyle: 'medium', timeStyle: 'short' }
    });
    picker.set(new Date(2017, 1, 1, 18, 30));
    expect(el.value).toBe('1 Feb 2017, 18:30');
  });
});

describe('calendar', () => {
  test('renders the month with the selected and focusable day', () => {
    openPicker({ default: new Date(2017, 1, 15, 10, 0) });
    expect($('.js-month-label').textContent).toBe('February 2017');
    expect($$('td[data-date]')).toHaveLength(28);
    const selected = day('2017-02-15');
    expect(selected.getAttribute('aria-selected')).toBe('true');
    expect(selected.classList.contains(defaultStyles.selectedDay)).toBe(true);
    expect(selected.tabIndex).toBe(0);
    expect($$('td[tabindex="0"]')).toHaveLength(1);
    expect(selected.getAttribute('aria-label')).toBe('Wednesday, February 15, 2017');
  });

  test('focuses the selected day on open', () => {
    openPicker({ default: new Date(2017, 1, 15) });
    expect(document.activeElement).toBe(day('2017-02-15'));
  });

  test('clicking a day selects it and updates the header', () => {
    const picker = openPicker({ default: new Date(2017, 1, 15, 10, 0) });
    tap(day('2017-02-03'));
    expect(picker.get()).toEqual(new Date(2017, 1, 3, 10, 0));
    expect($('.js-day').textContent).toBe('Friday');
    expect($('.js-date-month').textContent).toBe('Feb 2017');
    expect($('.js-date-day').textContent).toBe('3');
  });

  test('weekStart controls the first column', () => {
    openPicker({ weekStart: 1, default: new Date(2017, 1, 1) });
    const heads = $$('th abbr, th').map((th) => th.getAttribute('abbr'));
    expect(heads[0]).toBe('Monday');
    // 1 Feb 2017 was a Wednesday: two empty cells before it when weeks start on Monday
    const firstRow = $$('tbody tr')[0].children;
    expect(firstRow[2].getAttribute('data-date')).toBe('2017-02-01');
  });

  test('previous / next month buttons change the month', () => {
    openPicker({ default: new Date(2017, 0, 31) });
    $('[data-action="next-month"]').click();
    expect($('.js-month-label').textContent).toBe('February 2017');
    expect(day('2017-02-28').tabIndex).toBe(0); // clamped from the 31st
    $('[data-action="prev-month"]').click();
    $('[data-action="prev-month"]').click();
    expect($('.js-month-label').textContent).toBe('December 2016');
  });

  test('min, max and dateValidator disable days', () => {
    const picker = openPicker({
      default: new Date(2017, 1, 15, 10, 0),
      min: new Date(2017, 1, 5),
      max: new Date(2017, 1, 25),
      dateValidator: (d) => d.getDay() !== 0 // no Sundays
    });
    expect(day('2017-02-04').getAttribute('aria-disabled')).toBe('true');
    expect(day('2017-02-26').getAttribute('aria-disabled')).toBe('true');
    expect(day('2017-02-12').getAttribute('aria-disabled')).toBe('true'); // Sunday
    expect(day('2017-02-13').hasAttribute('aria-disabled')).toBe(false);

    tap(day('2017-02-04'));
    expect(picker.get()).toEqual(new Date(2017, 1, 15, 10, 0));
    expect(/** @type {HTMLButtonElement} */ ($('[data-action="prev-month"]')).disabled).toBe(true);
    expect(/** @type {HTMLButtonElement} */ ($('[data-action="next-month"]')).disabled).toBe(true);
  });

  describe('keyboard', () => {
    test('arrow keys move focus by day and week', () => {
      openPicker({ default: new Date(2017, 1, 15) });
      press(day('2017-02-15'), 'ArrowRight');
      expect(document.activeElement).toBe(day('2017-02-16'));
      press(day('2017-02-16'), 'ArrowDown');
      expect(document.activeElement).toBe(day('2017-02-23'));
      press(day('2017-02-23'), 'ArrowLeft');
      press(day('2017-02-22'), 'ArrowUp');
      expect(document.activeElement).toBe(day('2017-02-15'));
    });

    test('moving past the end of the month shows the next month', () => {
      openPicker({ default: new Date(2017, 1, 28) });
      press(day('2017-02-28'), 'ArrowRight');
      expect($('.js-month-label').textContent).toBe('March 2017');
      expect(document.activeElement).toBe(day('2017-03-01'));
    });

    test('Home / End move to the start and end of the week', () => {
      openPicker({ default: new Date(2017, 1, 15), weekStart: 0 });
      press(day('2017-02-15'), 'Home');
      expect(document.activeElement).toBe(day('2017-02-12'));
      press(day('2017-02-12'), 'End');
      expect(document.activeElement).toBe(day('2017-02-18'));
    });

    test('PageUp / PageDown move by month, with Shift by year', () => {
      openPicker({ default: new Date(2017, 1, 15) });
      press(day('2017-02-15'), 'PageDown');
      expect(document.activeElement).toBe(day('2017-03-15'));
      press(day('2017-03-15'), 'PageUp', { shiftKey: true });
      expect(document.activeElement).toBe(day('2016-03-15'));
    });

    test('Enter and Space select the focused day', () => {
      const picker = openPicker({ default: new Date(2017, 1, 15, 10, 0) });
      press(day('2017-02-15'), 'ArrowRight');
      expect(picker.get()).toEqual(new Date(2017, 1, 15, 10, 0)); // focus only
      press(day('2017-02-16'), 'Enter');
      expect(picker.get()).toEqual(new Date(2017, 1, 16, 10, 0));
      expect(document.activeElement).toBe(day('2017-02-16'));
      press(day('2017-02-16'), 'ArrowRight');
      press(day('2017-02-17'), ' ');
      expect(picker.get()).toEqual(new Date(2017, 1, 17, 10, 0));
    });
  });
});

describe('clock', () => {
  /** @param {'hours' | 'minutes' | 'period'} name @param {string | number} value */
  const radio = (name, value) =>
    /** @type {HTMLInputElement} */ ($(`input[name$="-${name}"][value="${value}"]`));

  test('the clock toggle shows the clock panel', () => {
    openPicker();
    $('.js-show-clock').click();
    expect($('[data-panel="clock"]').hidden).toBe(false);
    expect($('[data-panel="calendar"]').hidden).toBe(true);
    expect($('.js-show-clock').getAttribute('aria-pressed')).toBe('true');
    expect($('dialog').dataset.view).toBe('clock');
  });

  test('reflects the current time in the radios', () => {
    openPicker({ default: new Date(2017, 1, 1, 17, 25) });
    expect(radio('hours', 5).checked).toBe(true);
    expect(radio('minutes', 25).checked).toBe(true);
    expect(radio('period', 'pm').checked).toBe(true);
    expect($('.js-date-hours').textContent).toBe('5');
    expect($('.js-date-minutes').textContent).toBe('25');
    expect($('.js-date-period').textContent).toBe('PM');
  });

  test('the hand points at the selected number and takes the short way round', () => {
    const picker = openPicker({ default: new Date(2017, 1, 1, 11, 55) });
    /** @param {'hours' | 'minutes'} face */
    const rotation = (face) =>
      $(`.js-clock-${face}`).style.getPropertyValue('--_mdtp-hand-rotation');
    expect(rotation('hours')).toBe('330deg');
    expect(rotation('minutes')).toBe('330deg');
    picker.set(new Date(2017, 1, 1, 12, 0));
    // 11 → 12 o'clock moves forward 30deg instead of spinning back 330deg
    expect(rotation('hours')).toBe('360deg');
    expect(rotation('minutes')).toBe('360deg');
    picker.set(new Date(2017, 1, 1, 9, 0));
    expect(rotation('hours')).toBe('270deg');
  });

  test('a pointer press does not toggle the radio a second time', () => {
    const picker = openPicker({ default: new Date(2017, 1, 1, 9, 0) });
    $('.js-show-clock').click();
    $('.js-date-minutes').click();
    tap(radio('minutes', 40));
    expect(picker.get()).toEqual(new Date(2017, 1, 1, 9, 40));
    expect(radio('minutes', 40).checked).toBe(true);
    expect(document.activeElement).toBe(radio('minutes', 40));
  });

  test('choosing an hour with a pointer keeps AM/PM and moves on to minutes', () => {
    const picker = openPicker({ default: new Date(2017, 1, 1, 17, 25) });
    $('.js-date-hours').click();
    tap(radio('hours', 3));
    expect(picker.get()).toEqual(new Date(2017, 1, 1, 15, 25));
    expect($('.js-clock-minutes').hidden).toBe(false);
    expect($('.js-clock-hours').hidden).toBe(true);
  });

  test('12 o’clock maps to 0 in AM and 12 in PM', () => {
    const picker = openPicker({ default: new Date(2017, 1, 1, 17, 0) });
    tap(radio('hours', 0));
    expect(picker.get().getHours()).toBe(12);
    picker.set(new Date(2017, 1, 1, 5, 0));
    tap(radio('hours', 0));
    expect(picker.get().getHours()).toBe(0);
  });

  test('keyboard hour changes do not jump to minutes until Enter', () => {
    openPicker({ default: new Date(2017, 1, 1, 9, 0) });
    $('.js-date-hours').click();
    const input = radio('hours', 10);
    input.focus();
    press(input, 'ArrowRight');
    input.checked = true;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect($('.js-clock-hours').hidden).toBe(false);
    press(input, 'Enter');
    expect($('.js-clock-minutes').hidden).toBe(false);
    expect(document.activeElement).toBe(radio('minutes', 0));
  });

  test('choosing minutes updates the value', () => {
    const picker = openPicker({ default: new Date(2017, 1, 1, 9, 0) });
    const input = radio('minutes', 45);
    input.checked = true;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(picker.get()).toEqual(new Date(2017, 1, 1, 9, 45));
  });

  test('AM / PM switch the half of the day', () => {
    const picker = openPicker({ default: new Date(2017, 1, 1, 9, 0) });
    const pm = radio('period', 'pm');
    pm.checked = true;
    pm.dispatchEvent(new Event('change', { bubbles: true }));
    expect(picker.get().getHours()).toBe(21);
    const am = radio('period', 'am');
    am.checked = true;
    am.dispatchEvent(new Event('change', { bubbles: true }));
    expect(picker.get().getHours()).toBe(9);
  });

  test('focus moves into the clock when the focused control is hidden', () => {
    openPicker({ default: new Date(2017, 1, 1, 9, 30) });
    $('.js-show-clock').click();
    const hour = radio('hours', 9);
    hour.focus();
    $('.js-date-minutes').click();
    expect(document.activeElement).toBe(radio('minutes', 30));
  });

  test('positions are applied without inline style attributes in the markup', () => {
    openPicker();
    const item = /** @type {HTMLElement} */ ($('.js-clock-hours [data-pos="3"]'));
    expect(item.style.getPropertyValue('--i')).toBe('3');
  });

  test('radio groups are unique per instance', () => {
    openPicker();
    openPicker();
    const names = new Set(
      $$('input[type="radio"]').map((r) => /** @type {HTMLInputElement} */ (r).name)
    );
    expect(names.size).toBe(6);
  });
});

describe('24-hour clock', () => {
  /** @param {'hours' | 'minutes' | 'period'} name @param {string | number} value */
  const radio = (name, value) =>
    /** @type {HTMLInputElement} */ ($(`input[name$="-${name}"][value="${value}"]`));

  test('hourCycle "h23" shows 0–23 on two rings and no AM/PM', () => {
    openPicker({ hourCycle: 'h23', default: new Date(2017, 1, 1, 17, 25) });
    const hours = $$('.js-clock-hours input');
    expect(hours.map((r) => /** @type {HTMLInputElement} */ (r).value)).toEqual(
      Array.from({ length: 24 }, (_, i) => String(i))
    );
    expect($$('.js-clock-hours .c-datepicker__clock-item--inner')).toHaveLength(12);
    expect(radio('hours', 0).closest('.c-datepicker__clock-item--inner')).not.toBeNull();
    expect(radio('hours', 12).closest('.c-datepicker__clock-item--inner')).toBeNull();
    expect($$('input[name$="-period"]')).toHaveLength(0);
    expect(document.querySelector('.js-date-period')).toBeNull();
    expect(radio('hours', 17).checked).toBe(true);
    expect($('.js-date-hours').textContent).toBe('17');
    expect($('dialog').dataset.hourCycle).toBe('h23');
  });

  test('choosing an hour sets it directly', () => {
    const picker = openPicker({ hourCycle: 'h23', default: new Date(2017, 1, 1, 9, 30) });
    $('.js-show-clock').click();
    tap(radio('hours', 15));
    expect(picker.get()).toEqual(new Date(2017, 1, 1, 15, 30));
    expect($('.js-clock-minutes').hidden).toBe(false);
    picker.set(new Date(2017, 1, 1, 9, 30));
    const midnight = radio('hours', 0);
    midnight.checked = true;
    midnight.dispatchEvent(new Event('change', { bubbles: true }));
    expect(picker.get().getHours()).toBe(0);
  });

  test('the hand reaches the inner ring for 00 and 13–23', () => {
    const picker = openPicker({ hourCycle: 'h23', default: new Date(2017, 1, 1, 14, 0) });
    const face = $('.js-clock-hours');
    expect(face.hasAttribute('data-inner')).toBe(true);
    expect(face.style.getPropertyValue('--_mdtp-hand-rotation')).toBe('60deg');
    picker.set(new Date(2017, 1, 1, 2, 0));
    expect(face.hasAttribute('data-inner')).toBe(false);
    expect(face.style.getPropertyValue('--_mdtp-hand-rotation')).toBe('60deg');
  });

  test('defaults to the locale’s clock', () => {
    openPicker({ locale: 'de-DE' });
    expect($('dialog').dataset.hourCycle).toBe('h23');
    document.body.innerHTML = '';
    openPicker({ locale: 'en-US' });
    expect($('dialog').dataset.hourCycle).toBe('h12');
  });

  test('hourCycle can force a 12-hour clock in a 24-hour locale', () => {
    openPicker({ locale: 'de-DE', hourCycle: 'h12' });
    expect($$('input[name$="-period"]')).toHaveLength(2);
  });

  test('an explicit hourCycle is applied to the output format', () => {
    const input = document.createElement('input');
    document.body.append(input);
    const picker = new MaterialDatetimePicker({
      el: input,
      locale: 'en-US',
      hourCycle: 'h23',
      format: { timeStyle: 'short' },
      default: new Date(2017, 1, 1, 17, 25)
    });
    picker.set(new Date(2017, 1, 1, 17, 30));
    expect(input.value).toBe('17:30');
  });

  test('unknown hourCycle values throw', () => {
    // @ts-expect-error invalid on purpose
    expect(() => new MaterialDatetimePicker({ hourCycle: '24h' })).toThrow(/hourCycle/);
  });
});

describe('localisation and safety', () => {
  test('uses the locale for text, day periods and week start', () => {
    openPicker({ locale: 'de-DE', weekStart: 1, default: new Date(2017, 1, 1, 9, 0) });
    expect($('dialog').getAttribute('lang')).toBe('de-DE');
    expect($('.js-day').textContent).toBe('Mittwoch');
    expect($('.js-month-label').textContent).toBe('Februar 2017');
    expect($$('th')[0].getAttribute('abbr')).toBe('Montag');
  });

  test('labels can be overridden and are HTML-escaped', () => {
    openPicker({ labels: { ok: '<img src=x onerror=alert(1)>', cancel: 'Abbrechen' } });
    expect($('.js-ok').textContent).toBe('<img src=x onerror=alert(1)>');
    expect($('.js-ok img')).toBeNull();
    expect($('.js-cancel').textContent.trim()).toBe('Abbrechen');
  });

  test('class names can be overridden through `styles`', () => {
    openPicker({ styles: { selectedDay: 'is-picked' }, default: new Date(2017, 1, 1) });
    expect(day('2017-02-01').classList.contains('is-picked')).toBe(true);
  });
});
