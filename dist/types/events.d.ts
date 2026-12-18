export type Listener = (...args: any[]) => void;
export type ListenerRecord = {
    fn: Listener;
    scope: unknown;
    original: Listener;
};
/**
 * @typedef {(...args: any[]) => void} Listener
 * @typedef {{ fn: Listener, scope: unknown, original: Listener }} ListenerRecord
 */
export default class Events {
    #private;
    /**
     * Fire one or more space separated events.
     *
     * @param {string} eventNames
     * @param {unknown} [data]
     * @returns {this}
     */
    trigger(eventNames: string, data?: unknown): this;
    /**
     * Listen to one or more space separated events.
     *
     * @param {string} eventNames
     * @param {Listener} fn
     * @param {unknown} [scope] value of `this` inside the listener (defaults to the emitter)
     * @returns {this}
     */
    on(eventNames: string, fn: Listener, scope?: unknown): this;
    /**
     * Listen to an event once; the listener is removed after its first call.
     *
     * @param {string} eventNames
     * @param {Listener} fn
     * @param {unknown} [scope]
     * @returns {this}
     */
    once(eventNames: string, fn: Listener, scope?: unknown): this;
    /**
     * Remove listeners. Without `fn`, removes every listener for the given
     * events; without arguments, removes every listener.
     *
     * @param {string} [eventNames]
     * @param {Listener} [fn]
     * @returns {this}
     */
    off(eventNames?: string, fn?: Listener): this;
}
