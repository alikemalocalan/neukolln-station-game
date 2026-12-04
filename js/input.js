/* Eingabe: zwei Kanäle
 *   LAUT  = Leertaste / ↑ / rechte Bildschirmhälfte halten
 *   LEISE = L / Shift / ↓ / linke Bildschirmhälfte halten  (der „Schleicher")
 * Funktioniert mit Tastatur, Maus und Multitouch (zwei Daumen). */
(function () {
  'use strict';
  const G = window.G;
  const LOUD_KEYS = ['Space', 'ArrowUp', 'KeyK'];
  const SILENT_KEYS = ['KeyL', 'ShiftLeft', 'ShiftRight', 'ArrowDown'];

  G.Input = {
    down: false,
    loud: false,
    silent: false,
    keys: new Set(),
    pointers: new Map(), // pointerId → 'loud' | 'silent'

    init(target) {
      window.addEventListener('keydown', (e) => {
        if (G.Audio && G.Audio.init) G.Audio.init();
        if (LOUD_KEYS.indexOf(e.code) !== -1 || SILENT_KEYS.indexOf(e.code) !== -1) {
          this.keys.add(e.code);
          e.preventDefault();
          this.sync();
        }
      });
      window.addEventListener('keyup', (e) => {
        if (this.keys.delete(e.code)) this.sync();
      });

      target.style.touchAction = 'none';
      const modeAt = (e) => {
        const r = target.getBoundingClientRect();
        return e.clientX - r.left < r.width / 2 ? 'silent' : 'loud';
      };
      target.addEventListener('pointerdown', (e) => {
        if (G.Audio && G.Audio.init) G.Audio.init();
        this.pointers.set(e.pointerId, modeAt(e));
        if (target.setPointerCapture) {
          try { target.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
        }
        e.preventDefault();
        this.sync();
      });
      // Daumen rutscht auf die andere Hälfte → Modus wechselt mit
      target.addEventListener('pointermove', (e) => {
        if (this.pointers.has(e.pointerId)) {
          this.pointers.set(e.pointerId, modeAt(e));
          this.sync();
        }
      });
      const up = (e) => {
        this.pointers.delete(e.pointerId);
        this.sync();
      };
      target.addEventListener('pointerup', up);
      target.addEventListener('pointercancel', up);
      target.addEventListener('lostpointercapture', up);
      target.addEventListener('contextmenu', (e) => e.preventDefault());
      // iOS: Lupe / Kontextmenü / Doppeltipp-Zoom beim langen Drücken verhindern
      target.addEventListener('touchstart', (e) => {
        if (G.Audio && G.Audio.init) G.Audio.init();
        e.preventDefault();
      }, { passive: false });
      target.addEventListener('touchend', () => {
        if (G.Audio && G.Audio.init) G.Audio.init();
      }, { passive: true });
      target.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

      window.addEventListener('blur', () => this.reset());
    },

    sync() {
      let loud = false, silent = false;
      for (const k of this.keys) {
        if (LOUD_KEYS.indexOf(k) !== -1) loud = true;
        else silent = true;
      }
      for (const m of this.pointers.values()) {
        if (m === 'loud') loud = true;
        else silent = true;
      }
      this.loud = loud;
      this.silent = silent && !loud; // laut gewinnt
      this.down = loud || silent;
    },

    reset() {
      this.keys.clear();
      this.pointers.clear();
      this.sync();
    },
  };

  /** Kurzes Vibrieren (Android); auf iOS still ignoriert */
  G.vibrate = function (ms) {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) { /* egal */ }
  };
})();
