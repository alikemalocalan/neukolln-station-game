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

    bind(events) {
      if (!events || typeof events.on !== 'function') return;
      events.on('player:growl', (d) => {
        this.text(d.x + 110, G.FLOOR_Y - 135, G.t('player.growl'), { color: '#ffb347', size: 22 });
      });
      events.on('fart:start', (d) => {
        const loud = d.mode === 'loud';
        this.text(d.x + d.side, G.FLOOR_Y - 115, d.word, {
          color: loud ? '#c6f06b' : '#b9c98a',
          size: loud ? 26 : 18,
        });
      });
      events.on('fart:combo', (d) => {
        this.text(d.x + G.rand(-60, 60), G.FLOOR_Y - 220, 'X' + String(d.combo).replace('.', ','), {
          color: '#ffd23f', size: 28,
        });
      });
      events.on('train:bonus', () => {
        this.text(G.ZONE.x, G.FLOOR_Y - 260, G.t('game.trainBonus'), { color: '#5fd0ff', size: 32 });
      });
      events.on('scapegoat:triggered', (d) => {
        this.text(d.sandler.x + 24, G.FLOOR_Y - 140, G.t('game.scapegoatBonus'), {
          color: '#ffd23f', size: 24, life: 1.5,
        });
      });
      events.on('game:lose', (d) => {
        if (!d || d.reason !== 'burst') return;
        for (let i = 0; i < 70; i++) {
          this.puff(G.ZONE.x + G.rand(-40, 40), G.FLOOR_Y - G.rand(80, 130), {
            vx: G.rand(-420, 420), vy: G.rand(-380, -40), r: G.rand(16, 32),
            grow: G.rand(50, 110), life: G.rand(1.4, 2.6), alpha: 0.7,
          });
        }
        this.text(G.ZONE.x, 180, G.t('game.burstWord'), { color: '#c6f06b', size: 64, vy: -20, life: 1.8 });
      });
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
