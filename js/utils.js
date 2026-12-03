/* Ortak yardımcılar — tüm modüller window.G altında toplanır */
(function () {
  'use strict';
  const G = (window.G = window.G || {});

  G.W = 960; // mantıksal genişlik
  G.H = 540; // mantıksal yükseklik
  G.WORLD_W = 640; // Hi-Bit iç dünya genişliği (16:9)
  G.WORLD_H = 360; // Hi-Bit iç dünya yüksekliği
  G.PIX = G.W / G.WORLD_W; // 1 Welt-Pixel = 1.5 logische Pixel (640×360 → 960×540)

  G.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  G.FONT = '"Trebuchet MS", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif';
  G.CHALK_FONT = '"Chalkboard SE", "Comic Sans MS", "Segoe Print", cursive';
  G.EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

  G.rand = (a, b) => a + Math.random() * (b - a);
  G.pick = (arr) => arr[(Math.random() * arr.length) | 0];
  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.easeOutBack = (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };

  G.roundRect = function (ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  G.circle = function (ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  G.ellipse = function (ctx, x, y, rx, ry, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
    ctx.fill();
  };
  G.line = function (ctx, x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  function hexToRgb(h) {
    if (h.startsWith('rgb')) {
      const m = h.match(/\d+/g);
      return m ? [+m[0], +m[1], +m[2]] : [0, 0, 0];
    }
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  /** İki hex rengi karıştırır (t: 0..1) */
  G.mixColor = function (a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b);
    const m = (i) => Math.round(G.lerp(A[i], B[i], t));
    return 'rgb(' + m(0) + ',' + m(1) + ',' + m(2) + ')';
  };

  G.isTouch = typeof window !== 'undefined' &&
    ('ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0));

  G.storage = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v === null ? d : v;
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, v);
      } catch (e) { /* gizli mod vb. */ }
    },
  };
})();
