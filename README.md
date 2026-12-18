# Material Datetime Picker

A Material Design date and time picker for the web. It has no dependencies and is built on the native `<dialog>` element.

[![CI][ci-badge]][ci]
[![npm][npm-badge]][npm]

![Date selection][date] ![Time selection][time] ![24-hour time selection][time24]

- **No dependencies.** It uses `Date` and `Intl` from the platform. moment, rome and Material Icons are no longer needed.
- **Accessible.** It opens as a modal `<dialog>` and traps and restores focus. The calendar is a keyboard grid that follows the WAI-ARIA date picker pattern, and the clock is made of native radio groups.
- **Localised.** Month names, weekdays, digits, AM/PM and the first day of the week come from the locale.
- **Themeable.** Colours and sizes are CSS custom properties. It supports light and dark schemes and forced colours, and it respects reduced-motion settings.
- **Small.** It ships as ESM and UMD with TypeScript declarations.

> [!IMPORTANT]
> v3 is a rewrite and has breaking changes. If you are upgrading from v2, read the [migration guide](#migrating-from-v2).

## Installation

```sh
npm install material-datetime-picker
```

Include the stylesheet once. You can use a bundler:

```js
import 'material-datetime-picker/css';
```

or a `<link>`:

```html
<link rel="stylesheet" href="node_modules/material-datetime-picker/dist/material-datetime-picker.css" />
```

For best results, use the Roboto font. The picker inherits `font-family`, or you can set `--mdtp-font-family`.

### Script tag / CDN

```html
<link
  rel="stylesheet"
  href="https://unpkg.com/material-datetime-picker@3/dist/material-datetime-picker.css"
/>
<script src="https://unpkg.com/material-datetime-picker@3"></script>
<script>
  const picker = new MaterialDatetimePicker();
</script>
```

### ES modules without a bundler

```html
<script type="module">
  import MaterialDatetimePicker from 'https://unpkg.com/material-datetime-picker@3/dist/material-datetime-picker.mjs';
</script>
```

## Usage

```js
import MaterialDatetimePicker from 'material-datetime-picker';

const picker = new MaterialDatetimePicker()
  .on('submit', (date) => console.log('picked', date.toISOString()))
  .on('cancel', () => console.log('cancelled'));

document.querySelector('#pick').addEventListener('click', () => picker.open());
```

### 24-hour clock

The clock follows the locale: `en-US` gets a 12-hour clock, while `de-DE` and `en-GB` get 24-hour clocks. You can force either one:

```js
new MaterialDatetimePicker({ hourCycle: 'h23' }); // 00–23, no AM/PM
new MaterialDatetimePicker({ locale: 'de-DE', hourCycle: 'h12' }); // AM/PM in German
```

### Bound to an input

When `el` is an `<input>`, its `value` is set to the formatted date when the picker closes. Every picker event is also dispatched on `el` as a `CustomEvent` with `detail: { value, picker }`.

```html
<label for="when">Appointment</label>
<input id="when" readonly />
```

```js
const input = document.querySelector('#when');
const picker = new MaterialDatetimePicker({
  el: input,
  format: { dateStyle: 'medium', timeStyle: 'short' },
  min: new Date(),
  dateValidator: (date) => date.getDay() !== 0 && date.getDay() !== 6 // weekdays only
});

input.addEventListener('click', () => picker.open());
input.addEventListener('submit', (e) => console.log(e.detail.value));
```

## Options

Every option is optional.

| Option                 | Type                                                 | Default                     | Description                                                                                                                          |
| ---------------------- | ---------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `default`              | `Date \| number \| string`                           | start of the current hour   | Initial value. Objects with `toDate()` (moment, dayjs) or `toJSDate()` (Luxon) also work.                                             |
| `el`                   | `HTMLElement`                                        | –                           | Receives every event as a DOM `CustomEvent`. On close, an `<input>` gets the formatted `value` and other elements get `data-value`. |
| `format`               | `Intl.DateTimeFormatOptions \| (date: Date) => string` | `{ dateStyle: 'short' }`    | How the value is written to `el`.                                                                                                     |
| `locale`               | `string`                                             | browser locale              | BCP 47 locale for all text, for example `'de-DE'`.                                                                                    |
| `weekStart`            | `0`–`6`                                              | from the locale             | First day of the week (0 = Sunday).                                                                                                   |
| `hourCycle`            | `'h12' \| 'h23'`                                     | from the locale             | `'h12'`: 12-hour clock with AM/PM. `'h23'`: 24-hour clock with 00–23 on two rings. When set explicitly, it also applies to `format`. |
| `min` / `max`          | `Date \| number \| string`                           | –                           | Earliest and latest selectable day.                                                                                                   |
| `dateValidator`        | `(date: Date) => boolean`                            | –                           | Return `false` to disable a day.                                                                                                      |
| `container`            | `HTMLElement`                                        | `document.body`             | Element the dialog is appended to. The dialog is shown in the top layer, so you don't need to manage `z-index`.                       |
| `closeOnBackdropClick` | `boolean`                                            | `true`                      | Cancel when the backdrop is clicked.                                                                                                  |
| `styles`               | `Partial<PickerStyles>`                              | see [Styles](#styles)       | Override CSS class names.                                                                                                             |
| `labels`               | `Partial<PickerLabels>`                              | see [Labels](#labels)       | Text, for localisation.                                                                                                               |

## Methods

| Method                          | Returns         | Description                                                                                          |
| ------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------- |
| `open()`                        | `this`          | Show the picker as a modal dialog.                                                                   |
| `submit()`                      | `Promise<void>` | Keep the current value, fire `submit` and close. Same as the OK button.                              |
| `cancel()`                      | `Promise<void>` | Restore the value from when the picker opened, fire `cancel` and close. Same as Cancel, Esc and a backdrop click. |
| `close()`                       | `Promise<void>` | Close without firing `submit` or `cancel`. Resolves after the exit animation.                        |
| `get()`                         | `Date`          | A copy of the selected value.                                                                        |
| `set(value, { silent? })`       | `this`          | Change the value, rounded to 5 minutes. Works while the picker is closed. `silent: true` fires no events. |
| `on(event, fn)` / `once` / `off` | `this`         | Listen for events. Separate several names with spaces. `'*'` receives `(eventName, value)`.          |
| `destroy()`                     | `void`          | Remove the dialog immediately and every listener.                                                     |
| `isOpen` / `dialog`             | getters         | Whether the picker is open, and its `<dialog>` element (or `null`).                                  |

## Events

Each listener receives the current value as a `Date`.

| Event         | When                                                  |
| ------------- | ----------------------------------------------------- |
| `open`        | The dialog opened.                                    |
| `change`      | The value changed (fired with one of the two below).  |
| `change:date` | The day changed.                                      |
| `change:time` | The hour or minute changed.                           |
| `submit`      | The user pressed OK.                                  |
| `cancel`      | The user pressed Cancel or Esc, or clicked the backdrop. |
| `close`       | The dialog was removed after its exit animation.      |

## Theming

Set any of these custom properties on `:root`, on a container, or on a class added through `styles.dialog`.

| Property                                   | Default                                  |
| ------------------------------------------ | ---------------------------------------- |
| `--mdtp-primary`                           | `#00838f`                                |
| `--mdtp-primary-dark`                      | `#006064` (weekday strip)                |
| `--mdtp-on-primary`                        | `#fff`                                   |
| `--mdtp-accent`                            | primary, lightened in dark mode          |
| `--mdtp-surface` / `--mdtp-on-surface`     | white / 87% black, dark-aware            |
| `--mdtp-muted` / `--mdtp-subtle`           | secondary text / clock face background   |
| `--mdtp-hover`                             | 14% of primary                           |
| `--mdtp-scrim`                             | `rgb(0 0 0 / 0.54)`                      |
| `--mdtp-dimmed-opacity`                    | `0.72` (inactive header parts)           |
| `--mdtp-radius`                            | `4px`                                    |
| `--mdtp-width`                             | `300px`                                  |
| `--mdtp-duration`                          | `200ms`                                  |
| `--mdtp-font-family`                       | `inherit`                                |
| `--mdtp-clock-size` / `-radius` / `-num-size` | `240px` / `96px` / `40px`             |
| `--mdtp-clock-inner-radius` / `-inner-num-size` | `60px` / `32px` (24-hour inner ring) |

```css
/* v2 colours */
:root {
  --mdtp-primary: #00bcd4;
  --mdtp-primary-dark: #0097a7;
}
```

The picker follows the page's `color-scheme` and switches to dark colours with `light-dark()` when `color-scheme: dark` (or `light dark`) is in effect.

### Styles

The `styles` option replaces class names. Keep the defaults if you want to extend them. For example, use `{ dialog: 'c-datepicker my-theme' }` to add a theme class.

`dialog` (`c-datepicker`), `container`, `month`, `back`, `next`, `dayTable`, `dayHead`, `dayHeadElem`, `dayRow`, `dayBody`, `dayBodyElem`, `dayConcealed`, `dayDisabled`, `selectedDay` and `clockNum`. The defaults are exported as `MaterialDatetimePicker.defaultStyles`.

### Labels

`title`, `cancel`, `ok`, `previousMonth`, `nextMonth`, `showCalendar`, `showClock`, `hours`, `minutes`, `period`, `am` and `pm`. The English defaults are exported as `MaterialDatetimePicker.defaultLabels`. `am` and `pm` default to the locale's names. Labels are HTML-escaped.

```js
new MaterialDatetimePicker({
  locale: 'de-DE',
  labels: { title: 'Datum und Uhrzeit wählen', cancel: 'Abbrechen', ok: 'OK' }
});
```

## Accessibility

The picker is a modal `<dialog>` with an accessible name. Opening it moves focus to the selected day, and closing it returns focus to the element that was focused before. The rest of the page is inert while it is open.

| Key                       | Action                                    |
| ------------------------- | ----------------------------------------- |
| Arrow keys                | Move by day or week (calendar)            |
| Home / End                | First or last day of the week             |
| Page Up / Page Down       | Previous or next month                    |
| Shift + Page Up / Down    | Previous or next year                     |
| Enter / Space             | Select the focused day                    |
| Arrow keys on the clock   | Change the hour or minute (radio group)   |
| Enter on an hour          | Go to the minutes                         |

With a mouse, pen or finger, you can press anywhere on the dial and drag. The hand follows and snaps to the nearest number, and on a 24-hour clock it picks whichever ring is closer. Releasing on the hours face moves on to the minutes. The hand animates the short way round, and reduced-motion settings are respected.
| Tab / Shift + Tab         | Move between controls                     |
| Esc                       | Cancel                                    |

## Browser support

The picker targets Baseline 2023 browsers: Chrome/Edge 111+, Firefox 121+ and Safari 16.2+. It requires `HTMLDialogElement.showModal()`, private class fields, `Intl.DateTimeFormat`, CSS `:has()` and `color-mix()`. Some features are progressive enhancements: `@starting-style` and `overlay` exit animations, `closedby="any"` light dismiss (with a script fallback for other browsers), `light-dark()` dark colours and `Intl.Locale#getWeekInfo`. Without them the picker still works.

## Migrating from v2

- **No moment or rome.** Remove both script tags and packages. Event values and `get()` are now `Date` objects, so use `date.toISOString()`, `Intl.DateTimeFormat` or your own date library. `default`, `min`, `max` and `set()` also accept objects with `toDate()`, so moment values still work as input.
- **`format`** now takes `Intl.DateTimeFormatOptions` or a function. Moment format strings throw a `TypeError`. For example, `format: (d) => moment(d).format('DD/MM/YY')`.
- **`dateValidator`** is a plain `(date) => boolean`. rome validator factories no longer work. Use `min`/`max` for ranges.
- **CSS is not imported by the JS.** Include `material-datetime-picker/css` or the `<link>`. The Material Icons font is no longer needed.
- **Cancel, Esc and a backdrop click** now restore the previous value and fire `cancel`.
- **`el`** is updated when the picker closes instead of live. Its DOM events now carry `detail: { value, picker }` (in v2 the data was never delivered).
- **`styles`**: `scrim` and the rome-only keys (`date`, `time`, `timeList`, `timeOption`, `selectedTime`, `positioned`) were removed. `dialog` was added.
- **The clock follows the locale.** 24-hour locales get a 24-hour clock. Pass `hourCycle: 'h12'` to keep the v2 AM/PM clock.
- **`data()`** was removed.
- **Default colour** changed to an AA-contrast teal. See [Theming](#theming) to restore the v2 colours.
- **`container`** no longer needs a `z-index`.
- The UMD global is `MaterialDatetimePicker`, and bower is no longer supported.

See [CHANGELOG.md](CHANGELOG.md) for the full list.

## Development

```sh
npm install
npm run check   # lint, format check, typecheck, tests
npm run build   # dist/ (ESM, UMD, minified UMD, CSS, .d.ts)
```

Open `demo/index.html` through any static server after building.

## License

MIT, see [LICENCE.md](LICENCE.md).

[date]: demo/date.png 'Date selection'
[time]: demo/time.png 'Time selection'
[time24]: demo/time-24h.png '24-hour time selection'
[ci]: https://github.com/webdotpulse/material-datetime-picker/actions/workflows/ci.yml
[ci-badge]: https://github.com/webdotpulse/material-datetime-picker/actions/workflows/ci.yml/badge.svg
[npm]: https://www.npmjs.com/package/material-datetime-picker
[npm-badge]: https://img.shields.io/npm/v/material-datetime-picker.svg
