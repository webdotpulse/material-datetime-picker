//
// Geometry helpers for the clock dial. Positions are numbered 0 to 11
// clockwise from 12 o'clock, 30 degrees apart.
//

/** Number of positions around the dial. */
export const CLOCK_POSITIONS = 12;

const STEP = 360 / CLOCK_POSITIONS;

/**
 * The dial position and distance from the centre for a point given relative
 * to the centre of the dial (screen coordinates, y grows downwards).
 *
 * @param {number} dx
 * @param {number} dy
 * @returns {{ position: number, distance: number }}
 */
export function positionFromPoint(dx, dy) {
  const degrees = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const angle = (degrees + 360) % 360;
  return {
    position: Math.round(angle / STEP) % CLOCK_POSITIONS,
    distance: Math.hypot(dx, dy)
  };
}

/**
 * The rotation (in degrees) to animate to so the hand travels the short way
 * round. `current` is the previous, possibly unwrapped, rotation.
 *
 * @param {number | null} current
 * @param {number} position 0 to 11
 * @returns {number}
 */
export function nextRotation(current, position) {
  const target = position * STEP;
  if (current === null || !Number.isFinite(current)) return target;
  const delta = ((((target - current) % 360) + 540) % 360) - 180;
  return current + delta;
}

/**
 * Normalise an `hourCycle` option (or the locale default) to the two
 * layouts the clock supports.
 *
 * @param {string | undefined} hourCycle `'h11'`, `'h12'`, `'h23'` or `'h24'`
 * @param {string} locale
 * @returns {'h12' | 'h23'}
 */
export function resolveHourCycle(hourCycle, locale) {
  let cycle = hourCycle;
  if (cycle == null) {
    const resolved = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions();
    cycle = resolved.hourCycle ?? (resolved.hour12 ? 'h12' : 'h23');
  }
  if (cycle === 'h11' || cycle === 'h12') return 'h12';
  if (cycle === 'h23' || cycle === 'h24') return 'h23';
  throw new TypeError(`MaterialDatetimePicker: unknown hourCycle "${cycle}". Use "h12" or "h23".`);
}
