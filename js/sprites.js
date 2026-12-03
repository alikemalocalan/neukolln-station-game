/* Lädt die gepackten Hi-Bit PNG Sprite Sheets aus G.ATLAS (file://-sicher über Data URIs)
 * und zeichnet einzelne Animations-Frames pixelgenau auf Welt- oder UI-Canvas. */
(function () {
  'use strict';
  const G = window.G;
  const sheets = {};
  const pending = [];

  function ensureLoaded() {
    if (!G.ATLAS || typeof Image === 'undefined') return;
    for (const [name, meta] of Object.entries(G.ATLAS)) {
      if (sheets[name]) continue;
      const img = new Image();
      const entry = { img, fw: meta.fw, fh: meta.fh, count: meta.count, ready: false };
      const p = new Promise((resolve) => {
        img.onload = () => {
          entry.ready = true;
          resolve();
        };
        img.onerror = () => resolve();
      });
      img.src = meta.uri;
      if (img.complete && img.naturalWidth > 0) entry.ready = true;
      sheets[name] = entry;
      pending.push(p);
    }
  }
  ensureLoaded();

  /** Wartet bis alle Data-URI-PNGs dekodiert sind (nützlich für headless Screenshots) */
  function ready(cb) {
    ensureLoaded();
    const list = Object.values(sheets);
    if (list.every((s) => s.ready)) {
      cb();
      return;
    }
    Promise.all(pending).then(cb);
  }

  /**
   * Zeichnet einen einzelnen Frame aus einem Sprite Sheet.
   * Anker standardmäßig unten Mitte (x, y = Fußposition auf FLOOR_Y).
   */
  function drawFrame(ctx, sheetName, frameIdx, x, y, opts) {
    const s = sheets[sheetName];
    if (!s || !s.ready || !s.img.naturalWidth) return false;
    opts = opts || {};
    const sc = opts.scale !== undefined ? opts.scale : G.PIX;
    const f = ((frameIdx | 0) % s.count + s.count) % s.count;
    const dw = s.fw * sc, dh = s.fh * sc;
    const ax = opts.anchorX !== undefined ? opts.anchorX : 0.5;
    const ay = opts.anchorY !== undefined ? opts.anchorY : 1;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (opts.flipX) {
      ctx.translate(Math.round(x), Math.round(y - dh * ay));
      ctx.scale(-1, 1);
      ctx.drawImage(s.img, f * s.fw, 0, s.fw, s.fh, Math.round(-dw * (1 - ax)), 0, dw, dh);
    } else {
      ctx.drawImage(s.img, f * s.fw, 0, s.fw, s.fh, Math.round(x - dw * ax), Math.round(y - dh * ay), dw, dh);
    }
    ctx.restore();
    return true;
  }

  G.Sprites = {
    ready,
    drawFrame,
    has: (name) => !!(sheets[name] && sheets[name].ready),
  };
})();
