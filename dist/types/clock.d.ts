/** Number of positions around the dial. */
export declare const CLOCK_POSITIONS = 12;
/**
 * The dial position and distance from the centre for a point given relative
 * to the centre of the dial (screen coordinates, y grows downwards).
 *
 * @param {number} dx
 * @param {number} dy
 * @returns {{ position: number, distance: number }}
 */
export declare function positionFromPoint(dx: number, dy: number): {
    position: number;
    distance: number;
};
/**
 * The rotation (in degrees) to animate to so the hand travels the short way
 * round. `current` is the previous, possibly unwrapped, rotation.
 *
 * @param {number | null} current
 * @param {number} position 0 to 11
 * @returns {number}
 */
export declare function nextRotation(current: number | null, position: number): number;
/**
 * Normalise an `hourCycle` option (or the locale default) to the two
 * layouts the clock supports.
 *
 * @param {string | undefined} hourCycle `'h11'`, `'h12'`, `'h23'` or `'h24'`
 * @param {string} locale
 * @returns {'h12' | 'h23'}
 */
export declare function resolveHourCycle(hourCycle: string | undefined, locale: string): 'h12' | 'h23';
