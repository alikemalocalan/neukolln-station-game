/* Leichtgewichtiger Event-Bus (Publish/Subscribe) für entkoppelte Spielobjekte und Systeme. */
(function () {
  'use strict';

  class Events {
    constructor() {
      this._listeners = Object.create(null);
    }

    on(event, fn) {
      if (typeof fn !== 'function') return () => {};
      const list = this._listeners[event] || (this._listeners[event] = []);
      list.push(fn);
      return () => this.off(event, fn);
    }

    once(event, fn) {
      if (typeof fn !== 'function') return () => {};
      const wrap = (payload) => {
        this.off(event, wrap);
        fn(payload);
      };
      return this.on(event, wrap);
    }

    off(event, fn) {
      const list = this._listeners[event];
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    }

    emit(event, payload) {
      const list = this._listeners[event];
      if (!list || list.length === 0) return;
      const snapshot = list.slice();
      for (let i = 0; i < snapshot.length; i++) {
        snapshot[i](payload);
      }
    }

    clear(event) {
      if (event) delete this._listeners[event];
      else this._listeners = Object.create(null);
    }
  }

  window.G = window.G || {};
  G.Events = Events;
})();
