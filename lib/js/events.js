//
// Minimal event emitter used by the picker.
//
// - `on`, `off` and `once` accept one or more space separated event names.
// - The special `*` event receives every event as `(eventName, data)`.
// - All methods are chainable.
//

/**
 * @typedef {(...args: any[]) => void} Listener
 * @typedef {{ fn: Listener, scope: unknown, original: Listener }} ListenerRecord
 */

export default class Events {
  /** @type {Map<string, ListenerRecord[]>} */
  #listeners = new Map();

  /**
   * Fire one or more space separated events.
   *
   * @param {string} eventNames
   * @param {unknown} [data]
   * @returns {this}
   */
  trigger(eventNames, data) {
    for (const eventName of splitNames(eventNames)) {
      // iterate over copies so listeners may add/remove listeners safely
      for (const { fn, scope } of [...(this.#listeners.get('*') ?? [])]) {
        fn.call(scope, eventName, data);
      }
      if (eventName === '*') continue;
      for (const { fn, scope } of [...(this.#listeners.get(eventName) ?? [])]) {
        fn.call(scope, data);
      }
    }
    return this;
  }

  /**
   * Listen to one or more space separated events.
   *
   * @param {string} eventNames
   * @param {Listener} fn
   * @param {unknown} [scope] value of `this` inside the listener (defaults to the emitter)
   * @returns {this}
   */
  on(eventNames, fn, scope) {
    return this.#add(eventNames, fn, scope, fn);
  }

  /**
   * Listen to an event once; the listener is removed after its first call.
   *
   * @param {string} eventNames
   * @param {Listener} fn
   * @param {unknown} [scope]
   * @returns {this}
   */
  once(eventNames, fn, scope) {
    for (const eventName of splitNames(eventNames)) {
      /** @type {Listener} */
      const wrapper = (...args) => {
        this.off(eventName, wrapper);
        fn.apply(scope ?? this, args);
      };
      this.#add(eventName, wrapper, scope, fn);
    }
    return this;
  }

  /**
   * Remove listeners. Without `fn`, removes every listener for the given
   * events; without arguments, removes every listener.
   *
   * @param {string} [eventNames]
   * @param {Listener} [fn]
   * @returns {this}
   */
  off(eventNames, fn) {
    if (eventNames === undefined) {
      this.#listeners.clear();
      return this;
    }
    for (const eventName of splitNames(eventNames)) {
      const records = this.#listeners.get(eventName);
      if (!records) continue;
      const remaining = fn ? records.filter((r) => r.fn !== fn && r.original !== fn) : [];
      if (remaining.length) {
        this.#listeners.set(eventName, remaining);
      } else {
        this.#listeners.delete(eventName);
      }
    }
    return this;
  }

  /**
   * @param {string} eventNames
   * @param {Listener} fn
   * @param {unknown} scope
   * @param {Listener} original
   * @returns {this}
   */
  #add(eventNames, fn, scope, original) {
    if (typeof fn !== 'function') {
      throw new TypeError('Event listener must be a function');
    }
    for (const eventName of splitNames(eventNames)) {
      const records = this.#listeners.get(eventName) ?? [];
      records.push({ fn, scope: scope ?? this, original });
      this.#listeners.set(eventName, records);
    }
    return this;
  }
}

/**
 * @param {string} eventNames
 * @returns {string[]}
 */
function splitNames(eventNames) {
  return String(eventNames).split(/\s+/).filter(Boolean);
}
