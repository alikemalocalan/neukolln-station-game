/* Spielobjekt: S-Bahn-Zug (Hi-Bit Atlas `sbahn`, Zustand idle/announce/passing, Zuglärm). */
(function () {
  'use strict';
  const G = window.G;

  const CAR_W = 402; // 268 * 1.5

  class Trains {
    constructor() {
      this.reset();
    }

    reset() {
      this.state = 'idle';
      this.timer = G.rand(6, 8);
      const lines = G.I18n && G.I18n.raw('train.lines');
      this.lineLabel = Array.isArray(lines) && lines.length ? lines[0] : 'S41 RING >';
      this.x = 0;
      this.dir = 1;
      this.cars = 4;
      this.speed = 700;
      this.count = 0;
      this.echo = 0;
    }

    get len() {
      return this.cars * CAR_W;
    }

    get covering() {
      return this.state === 'passing' || this.echo > 0;
    }

    get eta() {
      if (this.state === 'idle') return this.timer + 1.8;
      if (this.state === 'announce') return this.timer;
      return 0;
    }

    update(dt, level, quiet, events) {
      this.timer -= dt;
      this.echo = Math.max(0, this.echo - dt);
      if (this.state === 'idle' && this.timer <= 0) {
        this.state = 'announce';
        this.timer = 1.8;
        this.lineLabel = G.tp('train.lines');
        if (!quiet) G.Audio.chime();
        if (events) events.emit('train:announce', { line: this.lineLabel });
      } else if (this.state === 'announce' && this.timer <= 0) {
        this.state = 'passing';
        this.cars = level >= 7 ? 2 : level >= 4 ? 3 : 4;
        this.speed = 640 + Math.min(level, 10) * 30;
        this.dir = Math.random() < 0.5 ? 1 : -1;
        this.x = this.dir > 0 ? -this.len : G.W;
        const duration = (this.len + G.W) / this.speed;
        if (!quiet) G.Audio.train(duration);
        if (events) events.emit('train:passing', { line: this.lineLabel, dir: this.dir, cars: this.cars, duration });
      } else if (this.state === 'passing') {
        this.x += this.dir * this.speed * dt;
        if ((this.dir > 0 && this.x > G.W) || (this.dir < 0 && this.x + this.len < 0)) {
          this.state = 'idle';
          this.echo = 0.4;
          this.count++;
          this.timer = G.rand(6.5, 10.5) + Math.min(level * 0.5, 4);
          if (events) events.emit('train:cleared', { count: this.count });
        }
      }
    }

    draw(ctx) {
      if (this.state !== 'passing') return;
      const bot = 302;
      for (let i = 0; i < this.cars; i++) {
        const lead = this.dir > 0 ? i === this.cars - 1 : i === 0;
        const tail = this.dir > 0 ? i === 0 : i === this.cars - 1;
        const cx = Math.round(this.x + i * CAR_W);
        if (cx > G.W + 30 || cx + CAR_W < -30) continue;

        if (i > 0) {
          ctx.fillStyle = '#1b1526';
          ctx.fillRect(cx - 7, bot - 108, 12, 82);
          ctx.fillStyle = '#332b42';
          ctx.fillRect(cx - 5, bot - 105, 8, 76);
        }
        const modIdx = i === 0 ? 0 : i === this.cars - 1 ? 2 : 1;
        G.Sprites.drawFrame(ctx, 'sbahn', modIdx, cx, bot, { anchorX: 0, anchorY: 1, scale: G.PIX });

        if (lead) {
          ctx.save();
          ctx.globalAlpha = 0.14;
          ctx.fillStyle = '#fff5b8';
          const lx = this.dir > 0 ? cx + CAR_W - 8 : cx + 8;
          ctx.beginPath();
          ctx.moveTo(lx, bot - 36);
          ctx.lineTo(lx + this.dir * 95, bot - 64);
          ctx.lineTo(lx + this.dir * 95, bot - 8);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        if (tail) {
          ctx.fillStyle = '#ff3b45';
          const tx = this.dir > 0 ? cx + 6 : cx + CAR_W - 14;
          ctx.fillRect(tx, bot - 43, 8, 6);
        }
      }
    }
  }

  G.Trains = Trains;
})();
