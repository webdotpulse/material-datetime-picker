import { describe, expect, test } from 'vitest';
import { nextRotation, positionFromPoint, resolveHourCycle } from '../lib/js/clock.js';

describe('positionFromPoint', () => {
  test.each([
    [0, -10, 0],
    [10, 0, 3],
    [0, 10, 6],
    [-10, 0, 9],
    [5, -8.66, 1],
    [-5, -8.66, 11],
    // just under halfway between 11 and 12 rounds to 12
    [-1, -10, 0]
  ])('(%d, %d) is position %d', (dx, dy, position) => {
    expect(positionFromPoint(dx, dy).position).toBe(position);
  });

  test('reports the distance from the centre', () => {
    expect(positionFromPoint(3, 4).distance).toBe(5);
  });
});

describe('nextRotation', () => {
  test('starts at the absolute angle', () => {
    expect(nextRotation(null, 3)).toBe(90);
  });

  test('takes the short way round', () => {
    expect(nextRotation(330, 0)).toBe(360);
    expect(nextRotation(30, 11)).toBe(-30);
    expect(nextRotation(720, 5)).toBe(870);
    expect(nextRotation(90, 6)).toBe(180);
  });
});

describe('resolveHourCycle', () => {
  test('normalises explicit values', () => {
    expect(resolveHourCycle('h11', 'en-US')).toBe('h12');
    expect(resolveHourCycle('h12', 'de-DE')).toBe('h12');
    expect(resolveHourCycle('h23', 'en-US')).toBe('h23');
    expect(resolveHourCycle('h24', 'en-US')).toBe('h23');
  });

  test('falls back to the locale', () => {
    expect(resolveHourCycle(undefined, 'en-US')).toBe('h12');
    expect(resolveHourCycle(undefined, 'de-DE')).toBe('h23');
    expect(resolveHourCycle(undefined, 'en-GB')).toBe('h23');
  });

  test('rejects unknown values', () => {
    expect(() => resolveHourCycle('24', 'en-US')).toThrow(TypeError);
  });
});
