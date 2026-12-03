/* Gaz bulutları, buhar ve uçan yazılar */
(function () {
  'use strict';
  const G = window.G;
  const GAS_COLORS = ['#a5d16b', '#c2dc6a', '#8fbf5a', '#d4e07a', '#b9cf55'];
  const MAX_PUFFS = 280;

  class Particles {
    constructor() {
      this.puffs = [];
      this.texts = [];
    }

    clear() {
      this.puffs.length = 0;
      this.texts.length = 0;
    }

    puff(x, y, o) {
      o = o || {};
      if (this.puffs.length >= MAX_PUFFS) this.puffs.shift();
      this.puffs.push({
        x, y,
        vx: o.vx !== undefined ? o.vx : G.rand(-40, 40),
        vy: o.vy !== undefined ? o.vy : G.rand(-60, -20),
        r: o.r !== undefined ? o.r : G.rand(8, 16),
        grow: o.grow !== undefined ? o.grow : G.rand(25, 45),
        life: 0,
        max: o.life !== undefined ? o.life : G.rand(1.0, 1.8),
        color: o.color || G.pick(GAS_COLORS),
        alpha: o.alpha !== undefined ? o.alpha : 0.55,
      });
    }

    text(x, y, str, o) {
      o = o || {};
      this.texts.push({
        x, y, str,
        color: o.color || '#ffffff',
        size: o.size || 24,
        vy: o.vy !== undefined ? o.vy : -40,
        life: 0,
        max: o.life || 1.1,
      });
    }

    update(dt) {
      for (let i = this.puffs.length - 1; i >= 0; i--) {
        const p = this.puffs[i];
        p.life += dt;
        if (p.life >= p.max) {
          this.puffs.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 1 - Math.min(1, dt * 0.9);
        p.vy *= 1 - Math.min(1, dt * 0.6);
        p.r += p.grow * dt;
      }
      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.life += dt;
        if (t.life >= t.max) {
          this.texts.splice(i, 1);
          continue;
        }
        t.y += t.vy * dt;
      }
    }

    /** Gaswolken – in der Pixel-Welt */
    drawPuffs(ctx) {
      ctx.save();
      for (const p of this.puffs) {
        const k = p.life / p.max;
        ctx.globalAlpha = p.alpha * (1 - k) * Math.min(1, p.life * 10);
        ctx.fillStyle = p.color;
        G.circle(ctx, p.x, p.y, p.r);
      }
      ctx.restore();
    }

    /** Fliegende Texte – in der scharfen UI-Ebene mit Pixelschrift */
    drawTexts(ctx) {
      for (const t of this.texts) {
        const k = t.life / t.max;
        const a = k > 0.7 ? (1 - k) / 0.3 : 1;
        const pop = Math.min(1, t.life * 8) * (1 + 0.2 * Math.max(0, 1 - t.life * 5));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(Math.round(t.x), Math.round(t.y));
        ctx.scale(pop, pop);
        G.Pix.text(ctx, t.str, 0, 0, {
          scale: Math.max(2, Math.round(t.size / 9)),
          color: t.color,
          outline: '#1b1b1b',
          align: 'center',
          baseline: 'middle',
        });
        ctx.restore();
      }
    }
  }

  G.Particles = Particles;
})();
