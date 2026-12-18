import { describe, expect, test } from 'vitest';
import {
  addMonths,
  fromDateKey,
  getFirstDayOfWeek,
  quantize,
  toDate,
  toDateKey
} from '../lib/js/date-utils.js';

describe('toDate', () => {
  test('accepts Date, timestamp, ISO string and moment/Luxon-like objects', () => {
    const iso = '2017-02-01T18:00:00.000Z';
    const expected = new Date(iso).getTime();
    expect(toDate(new Date(iso)).getTime()).toBe(expected);
    expect(toDate(expected).getTime()).toBe(expected);
    expect(toDate(iso).getTime()).toBe(expected);
    expect(toDate({ toDate: () => new Date(iso) }).getTime()).toBe(expected);
    expect(toDate({ toJSDate: () => new Date(iso) }).getTime()).toBe(expected);
  });

  test('returns a copy of Date input', () => {
    const date = new Date();
    expect(toDate(date)).not.toBe(date);
  });

  test('throws on invalid input', () => {
    expect(() => toDate('not a date')).toThrow(TypeError);
    // @ts-expect-error invalid input on purpose
    expect(() => toDate(undefined)).toThrow(TypeError);
  });
});

describe('quantize', () => {
  test('rounds to the nearest five minutes and drops seconds', () => {
    expect(quantize(new Date(2017, 1, 1, 18, 31, 4, 941))).toEqual(new Date(2017, 1, 1, 18, 30));
    expect(quantize(new Date(2017, 1, 1, 18, 33))).toEqual(new Date(2017, 1, 1, 18, 35));
  });

  test('rolls over into the next hour and day', () => {
    expect(quantize(new Date(2017, 1, 1, 18, 58))).toEqual(new Date(2017, 1, 1, 19, 0));
    expect(quantize(new Date(2017, 1, 1, 23, 58))).toEqual(new Date(2017, 1, 2, 0, 0));
  });
});

describe('addMonths', () => {
  test('clamps the day to the end of shorter months', () => {
    expect(addMonths(new Date(2017, 0, 31), 1)).toEqual(new Date(2017, 1, 28));
    expect(addMonths(new Date(2016, 0, 31), 1)).toEqual(new Date(2016, 1, 29));
    expect(addMonths(new Date(2017, 2, 31), -1)).toEqual(new Date(2017, 1, 28));
  });

  test('crosses year boundaries', () => {
    expect(addMonths(new Date(2017, 11, 15), 1)).toEqual(new Date(2018, 0, 15));
    expect(addMonths(new Date(2017, 0, 15), -13)).toEqual(new Date(2015, 11, 15));
  });
});

test('date keys round-trip as local dates', () => {
  const date = new Date(2017, 1, 9);
  expect(toDateKey(date)).toBe('2017-02-09');
  expect(fromDateKey('2017-02-09')).toEqual(date);
});

test('getFirstDayOfWeek uses locale week data with a Sunday fallback', () => {
  expect(getFirstDayOfWeek('en-US')).toBe(0);
  expect([0, 1]).toContain(getFirstDayOfWeek('en-GB')); // 1 where the engine has week info
  expect(getFirstDayOfWeek('not a locale!')).toBe(0);
});
