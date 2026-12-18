# Changelog

All notable changes to this project are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows [Semantic Versioning](https://semver.org/).

## [3.0.0] – Unreleased

A ground-up rewrite with no runtime dependencies, built on the native `<dialog>` element. See the [migration guide](README.md#migrating-from-v2).

### Breaking changes

- Removed the `moment` and `rome` dependencies. Values passed to listeners and returned by `get()` are now native `Date` objects.
- `format` takes `Intl.DateTimeFormatOptions` or a `(date) => string` function. Moment format strings throw a `TypeError`.
- The clock follows the locale, so 24-hour locales (for example `de-DE` and `en-GB`) get a 24-hour clock. Pass `hourCycle: 'h12'` to keep AM/PM.
- `dateValidator` is a plain `(date: Date) => boolean`. rome validator factories are no longer supported.
- The stylesheet is no longer imported by the JavaScript. Include `material-datetime-picker/css` or `dist/material-datetime-picker.css`.
- The Material Icons web font is no longer needed (the icons are inline SVG).
- Cancel, Esc and a backdrop click restore the value from when the picker was opened and fire a new `cancel` event.
- `el` is updated when the picker closes instead of on every change.
- Removed `data()`.
- Removed the `styles.scrim` key and the rome-only style keys (`date`, `time`, `timeList`, `timeOption`, `selectedTime`, `positioned`). Added `styles.dialog`.
- The markup is new. There are real `<button>` elements, the calendar is a `role="grid"` table, the clock uses radio inputs, and v2 helper classes such as `.modal-btns`, `.hide-hand` and `.active` were removed.
- The default primary colour changed from `#00bcd4` to `#00838f` so white text meets WCAG AA contrast. Set `--mdtp-primary` to restore it.
- Dropped bower. The package ships ESM (`.mjs`), UMD (`.js`, `.min.js`), CSS and TypeScript declarations with an `exports` map.

### Added

- Native modal `<dialog>` in the top layer, so `container` needs no `z-index`. Focus is trapped and returned to the element that opened the picker.
- WAI-ARIA date picker keyboard support: arrow keys, Home/End, Page Up/Down, Shift + Page Up/Down, and Enter/Space.
- A keyboard-operable clock made of native radio groups. Enter on an hour moves on to the minutes.
- A 24-hour clock (`hourCycle: 'h23'`) with 00 and 13–23 on an inner ring. The default comes from the locale, and the header shows AM/PM on 12-hour clocks.
- Drag the clock hand with a mouse, pen or touch. It snaps to the nearest number and animates the short way round (11 → 12 no longer spins backwards). The hours and minutes faces zoom in when shown.
- `locale`, `weekStart` (the default comes from the locale), `min`, `max`, `closeOnBackdropClick` and `labels` options.
- `submit()`, `cancel()`, `destroy()`, `isOpen` and `dialog`. `close()` returns a promise.
- `set(value, { silent: true })`. `default`, `min`, `max` and `set()` accept a `Date`, timestamp, string, or any object with `toDate()` or `toJSDate()`.
- `'*'` wildcard listeners and space-separated event names in `on()`, `once()` and `off()`.
- Theming through `--mdtp-*` CSS custom properties, automatic dark mode through `light-dark()`, forced-colours support, reduced-motion support, and `@starting-style` enter and exit transitions.
- TypeScript declarations generated from JSDoc.

### Fixed

- Crash when the current time rounded up to `:60` minutes.
- `el` DOM events were created with the wrong `CustomEvent` signature, so their data was never delivered. Events now carry `detail: { value, picker }`.
- The close animation never ran because the wrong class was removed.
- A typo in the close handler (`_closeHandler`).
- A new rome calendar instance leaked on every `open()`.
- AM/PM detection depended on the moment locale.
- `set()` threw if it was called before `open()`.
- `el` showed an unrounded value.
- `once()` passed the wrong arguments to its listener and could not be removed with `off()`.
- An SCSS selector typo (`c-datepicker__day-body` without the dot) and deprecated Sass division.
- `<a>` elements without `href` were used as buttons and could not be reached by keyboard.
- Deprecated `KeyboardEvent.which`.
- Labels are now HTML-escaped.
- No inline `style` attributes in the generated markup, so the picker works under a strict `style-src` Content Security Policy.

### Tooling

- Rollup 5, Vitest with happy-dom, ESLint flat config, Prettier, and type checking with TypeScript (`checkJs`).
- Replaced Babel, node-sass, Jest 18, Travis CI and yarn with plain modern JavaScript and CSS, GitHub Actions and npm.
