/* HUD im Pixel-Stil: Punkte, Level, Rekord, Bauchdruck- und Verdachtsbalken, Banner */
(function () {
  'use strict';
  const G = window.G;
  const P = (ctx, s, x, y, o) => G.Pix.text(ctx, s, x, y, o);

  /** Eckiges Pixel-Panel mit hartem Schatten */
  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x + 6, y + 6, w, h);
    ctx.fillStyle = '#1b1d2a';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(x, y, w, 3);
    ctx.fillRect(x, y + h - 3, w, 3);
    ctx.fillRect(x, y, 3, h);
    ctx.fillRect(x + w - 3, y, 3, h);
  }
  G.HUD_panel = panel;

  /** Segmentierter Balken */
  function segBar(ctx, x, y, w, h, v, n, colorFn) {
    const gap = 3;
    const sw = (w - (n - 1) * gap) / n;
    const filled = Math.round(v * n);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i < filled ? colorFn(i / n) : '#3a3d4d';
      ctx.fillRect(Math.round(x + i * (sw + gap)), y, Math.round(sw), h);
      if (i < filled) {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(Math.round(x + i * (sw + gap)), y, Math.round(sw), 3);
      }
    }
  }

  const fmt = (n) => Math.floor(n).toLocaleString(G.I18n.locale());

  G.HUD = {
    draw(ctx, g) {
      const W = G.W, H = G.H, p = g.player;
      ctx.save();

      // Punkte
      panel(ctx, 15, 15, 216, 63);
      P(ctx, G.t('hud.score'), 27, 24, { scale: 2, color: '#ffd86b' });
      P(ctx, fmt(g.score), 27, 42, { scale: 4, color: '#ffffff' });
      if (p.releasing && p.combo > 1) {
        P(ctx, 'X' + String(p.combo).replace('.', ','), 219, 24, { scale: 2, color: '#9be15d', align: 'right' });
      }

      // Level + Rekord
      panel(ctx, W - 216, 15, 201, 63);
      P(ctx, G.t('hud.level'), W - 204, 24, { scale: 2, color: '#8fd3ff' });
      P(ctx, String(g.level), W - 204, 42, { scale: 4, color: '#ffffff' });
      P(ctx, G.t('hud.best'), W - 27, 24, { scale: 2, color: '#ffd86b', align: 'right' });
      P(ctx, fmt(Math.max(g.best, g.score)), W - 27, 45, { scale: 3, color: '#ffffff', align: 'right' });

      // Bauchdruck
      const pr = p.pressure;
      let jx = 0, jy = 0;
      if (pr > 0.85 && g.state === 'playing') {
        jx = G.pick([-3, 0, 3]);
        jy = G.pick([-3, 0, 3]);
      }
      const px = 15 + jx, py = H - 84 + jy;
      panel(ctx, px, py, 306, 66);
      const blink = pr > 0.8 && Math.floor(g.clock * 6) % 2 === 0;
      P(ctx, G.t('hud.pressure'), px + 12, py + 12, { scale: 2, color: '#ffffff' });
      P(ctx, (pr > 0.8 ? G.t('hud.help') + ' ' : '') + Math.floor(pr * 100) + '%', px + 294, py + 12, {
        scale: 2, color: blink ? '#ff5c5c' : '#cfcfcf', align: 'right',
      });
      segBar(ctx, px + 12, py + 33, 282, 21, pr, 20, (f) =>
        f < 0.5 ? '#6cc04a' : f < 0.8 ? '#f2b134' : blink ? '#ff8080' : '#e5413b');

      // Verdacht + Lage am Bahnsteig
      const sx = W - 255, sy = H - 84;
      panel(ctx, sx, sy, 240, 66);
      P(ctx, G.t('hud.suspicion'), sx + 12, sy + 12, { scale: 2, color: '#ffffff' });
      const zs = g.zoneState;
      const on = Math.floor(g.clock * 5) % 2 === 0;
      let status = G.t('hud.status.free'), sc = '#8be07a';
      if (zs === 'train') {
        status = G.t('hud.status.train');
        sc = on ? '#5fd0ff' : '#ffffff';
      } else if (zs === 'ending') {
        status = G.t('hud.status.ending');
        sc = on ? '#ffd23f' : '#ff6b6b';
      } else if (zs === 'sniff') {
        status = G.t('hud.status.sniff');
        sc = on ? '#ff8a3d' : '#ff6b6b';
      } else if (zs === 'near') {
        status = G.t('hud.status.near');
        sc = '#ff6b6b';
      } else if (zs === 'announce') {
        status = G.t('hud.status.announce');
        sc = '#ffd23f';
      }
      P(ctx, status, sx + 228, sy + 12, { scale: 2, color: sc, align: 'right' });
      segBar(ctx, sx + 12, sy + 33, 216, 21, g.suspicion, 12, () => '#ff8a3d');

      // Haltestellen-Banner
      if (g.banner) {
        const b = g.banner;
        const a = b.t < 0.2 ? b.t / 0.2 : b.t > 1.6 ? Math.max(0, (2.2 - b.t) / 0.6) : 1;
        const s = G.easeOutBack(Math.min(1, b.t * 4));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(W / 2, Math.round(H * 0.42));
        ctx.scale(s, s);
        const big = G.Pix.measure(b.text, 6) > W - 80 ? 4 : 6;
        P(ctx, b.sub, 0, -42, { scale: 3, color: '#ffffff', outline: '#1b1b1b', align: 'center', baseline: 'middle' });
        P(ctx, b.text, 0, 0, { scale: big, color: '#ffd86b', outline: '#1b1b1b', align: 'center', baseline: 'middle' });
        ctx.restore();
      }

      // Touch-Felder: links leise, rechts laut (auch per Maus klickbar)
      if (G.isTouch && g.state === 'playing') {
        const inp = G.Input;
        const pad = (x, label, sub, active, col) => {
          ctx.save();
          ctx.globalAlpha = active ? 0.85 : 0.4;
          ctx.fillStyle = active ? col : '#1b1d2a';
          ctx.fillRect(x, 360, 306, 72);
          ctx.fillStyle = col;
          ctx.fillRect(x, 360, 306, 3);
          ctx.fillRect(x, 429, 306, 3);
          ctx.fillRect(x, 360, 3, 72);
          ctx.fillRect(x + 303, 360, 3, 72);
          ctx.globalAlpha = active ? 1 : 0.8;
          P(ctx, label, x + 153, 384, { scale: 3, color: '#ffffff', outline: '#1b1b1b', align: 'center', baseline: 'middle' });
          P(ctx, sub, x + 153, 413, { scale: 2, color: '#ffffff', outline: '#1b1b1b', align: 'center', baseline: 'middle' });
          ctx.restore();
        };
        pad(15, G.t('hud.pads.silent'), G.t('hud.pads.silentSub'), inp.silent, '#8aa845');
        pad(W - 321, G.t('hud.pads.loud'), G.t('hud.pads.loudSub'), inp.loud, '#5fd0ff');
      }

      // Start-Hinweis (bleibt unter dem DB-Anzeiger und oberhalb ihres Kopfs bei y≈264)
      if (g.state === 'playing' && g.time < 8) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, 8 - g.time);
        panel(ctx, W / 2 - 351, 160, 702, 86);
        const how = G.isTouch ? G.t('hud.hint.touch') : G.t('hud.hint.desktop');
        const line = (str, y, color) => P(ctx, str, W / 2, y, { scale: 2, color, align: 'center', baseline: 'middle' });
        line(how, 174, '#ffd86b');
        line(G.t('hud.hint.line1'), 192, '#ffffff');
        line(G.t('hud.hint.line2'), 210, '#b6e36a');
        line(G.t('hud.hint.line3'), 228, '#5fd0ff');
        ctx.restore();
      }

      ctx.restore();
    },
  };
})();
