import { describe, expect, test, vi } from 'vitest';
import Events from '../lib/js/events.js';

describe('Events', () => {
  test('on / trigger pass data and support space separated names', () => {
    const events = new Events();
    const fn = vi.fn();
    events.on('a b', fn);
    events.trigger('a b', 42);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenCalledWith(42);
  });

  test('listeners are called with the emitter (or scope) as `this`', () => {
    const events = new Events();
    const scope = {};
    /** @type {unknown[]} */
    const seen = [];
    events.on('a', function () {
      seen.push(this);
    });
    events.on(
      'a',
      function () {
        seen.push(this);
      },
      scope
    );
    events.trigger('a');
    expect(seen).toEqual([events, scope]);
  });

  test('* receives every event name and data', () => {
    const events = new Events();
    const fn = vi.fn();
    events.on('*', fn);
    events.trigger('change change:date', 1);
    expect(fn.mock.calls).toEqual([
      ['change', 1],
      ['change:date', 1]
    ]);
  });

  test('once fires a single time with the event data', () => {
    const events = new Events();
    const fn = vi.fn();
    events.once('a', fn);
    events.trigger('a', 'first').trigger('a', 'second');
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('first');
  });

  test('once listeners can be removed with the original function', () => {
    const events = new Events();
    const fn = vi.fn();
    events.once('a', fn).off('a', fn).trigger('a');
    expect(fn).not.toHaveBeenCalled();
  });

  test('off removes one listener, all listeners for an event, or everything', () => {
    const events = new Events();
    const a = vi.fn();
    const b = vi.fn();
    events.on('x', a).on('x', b).off('x', a).trigger('x');
    expect(a).not.toHaveBeenCalled();
    expect(b).toHaveBeenCalledTimes(1);

    events.off('x').trigger('x');
    expect(b).toHaveBeenCalledTimes(1);

    events.on('y', a).off().trigger('y');
    expect(a).not.toHaveBeenCalled();
  });

  test('removing a listener during dispatch does not skip the next one', () => {
    const events = new Events();
    const second = vi.fn();
    const first = () => events.off('a', first);
    events.on('a', first).on('a', second).trigger('a');
    expect(second).toHaveBeenCalledTimes(1);
  });

  test('rejects non-function listeners', () => {
    // @ts-expect-error invalid listener on purpose
    expect(() => new Events().on('a', null)).toThrow(TypeError);
  });
});
