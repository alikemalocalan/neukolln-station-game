/* Spielzustand, Regeln, Punkte, Level und Zwei-Ebenen-Rendering (Pixel-Welt + scharfe UI) */
(function () {
  'use strict';
  const G = window.G;
  const BEST_KEY = 'pupsAlarm.best';
  const LEVEL_TIME = 25; // Sekunden pro Level
  const LEVEL_SUBS = ['MEHR LEIT!', 'STOSSZEIT, OIDA!', 'WENIGA ZÜG!', 'BUMMVOLL!', 'NA SERVAS!'];
  const SMELL_MIN = G.SMELL_MIN; // aus crowd.js

  class Game {
    /**
     * @param {CanvasRenderingContext2D} ctx  Haupt-Canvas (UI-Ebene)
     * @param {{onGameOver?: Function}} hooks
     */
    constructor(ctx, hooks) {
      this.ctx = ctx;
      this.hooks = hooks || {};

      // Pixel-Welt 320×180 → ohne Glättung hochskaliert
      this.world = document.createElement('canvas');
      this.world.width = G.W / G.PIX;
      this.world.height = G.H / G.PIX;
      this.wctx = this.world.getContext('2d');

      this.station = new G.Station();
      this.crowd = new G.Crowd();
      this.player = new G.Player();
      this.fx = new G.Particles();
      this.best = parseInt(G.storage.get(BEST_KEY, '0'), 10) || 0;
      this.state = 'menu'; // menu | playing | paused | caught | over
      this.clock = 0;
      this.reset();
    }

    reset() {
      this.score = 0;
      this.time = 0;
      this.level = 1;
      this.suspicion = 0;
      this.shakeAmt = 0;
      this.flash = 0;
      this.banner = null;
      this.loseReason = null;
      this.caughtTimer = 0;
      this.newRecord = false;
      this.trainBonusShown = false;
      this.player.stop();
      this.player.reset();
      this.station.reset();
      this.crowd.reset();
      this.fx.clear();
    }

    get trains() {
      return this.station.trains;
    }

    /** 'train' | 'ending' | 'announce' | 'sniff' | 'near' | 'free' */
    get zoneState() {
      if (this.trains.covering) return this.trains.state === 'passing' ? 'train' : 'ending';
      if (this.sniffing) return 'sniff';
      if (this.crowd.anyNear()) return 'near';
      if (this.trains.state === 'announce') return 'announce';
      return 'free';
    }

    start() {
      this.reset();
      this.state = 'playing';
    }

    toMenu() {
      this.reset();
      this.state = 'menu';
    }

    pause() {
      if (this.state !== 'playing') return false;
      this.player.stop();
      this.state = 'paused';
      return true;
    }

    resume() {
      if (this.state === 'paused') this.state = 'playing';
    }

    shake(a) {
      this.shakeAmt = Math.max(this.shakeAmt, a);
    }

    /** Solange gepupst wird (mode: 'loud' | 'silent') */
    onRelease(amt, combo, mode, points) {
      const train = this.trains.covering;
      this.score += amt * points * combo * (train ? 2 : 1);
      if (train && !this.trainBonusShown) {
        this.trainBonusShown = true;
        this.fx.text(G.ZONE.x, G.FLOOR_Y - 300, 'ZUGLÄRM X2', { color: '#5fd0ff', size: 32 });
        G.Audio.brave();
      }
    }

    /** Riecht grad wer was? (jemand in der Duftwolke und genug Gstank) */
    get sniffing() {
      const p = this.player;
      return p.smell > SMELL_MIN && this.crowd.anyInSmell(p.smellR);
    }

    lose(reason) {
      if (this.state !== 'playing') return;
      this.state = 'caught';
      this.loseReason = reason;
      this.player.stop();
      this.player.mood = 'shame';
      this.crowd.lookAll(reason);
      this.caughtTimer = reason === 'burst' ? 2.4 : 2.0;

      if (reason === 'burst') {
        G.Audio.burst();
        this.shake(24);
        this.flash = 0.6;
        for (let i = 0; i < 70; i++) {
          this.fx.puff(G.ZONE.x + G.rand(-40, 40), G.FLOOR_Y - G.rand(80, 130), {
            vx: G.rand(-420, 420), vy: G.rand(-380, -40), r: G.rand(16, 32),
            grow: G.rand(50, 110), life: G.rand(1.4, 2.6), alpha: 0.7,
          });
        }
        this.fx.text(G.ZONE.x, 170, 'BOOOM!', { color: '#c6f06b', size: 64, vy: -20, life: 1.8 });
      } else {
        G.Audio.caught();
        this.shake(10);
        this.flash = 1;
      }
      G.vibrate(reason === 'burst' ? [80, 40, 200] : 250);

      const s = Math.floor(this.score);
      if (s > this.best) {
        this.best = s;
        this.newRecord = true;
        G.storage.set(BEST_KEY, String(s));
      }
    }

    update(dt, input) {
      this.clock += dt;
      this.fx.update(dt);
      this.shakeAmt = Math.max(0, this.shakeAmt - dt * 40);
      this.flash = Math.max(0, this.flash - dt * 1.5);
      if (this.banner) {
        this.banner.t += dt;
        if (this.banner.t > 2.2) this.banner = null;
      }

      switch (this.state) {
        case 'paused':
          return;
        case 'menu':
          // Demo im Hintergrund: Züge fahren, Leute laufen
          this.trains.update(dt, 1, true);
          this.crowd.update(dt, 2, 0, 0, false);
          return;
        case 'over':
          this.trains.update(dt, this.level, true);
          this.crowd.update(dt, this.level, 0, 0, true);
          return;
        case 'caught':
          this.trains.update(dt, this.level, true);
          this.crowd.update(dt, this.level, 0, 0, true);
          this.caughtTimer -= dt;
          if (this.caughtTimer <= 0) {
            this.state = 'over';
            if (this.hooks.onGameOver) {
              this.hooks.onGameOver({
                reason: this.loseReason,
                score: Math.floor(this.score),
                best: this.best,
                time: this.time,
                level: this.level,
                trains: this.trains.count,
                newRecord: this.newRecord,
              });
            }
          }
          return;
      }

      // --- playing ---
      this.time += dt;
      const lvl = 1 + Math.floor(this.time / LEVEL_TIME);
      if (lvl > this.level) {
        this.level = lvl;
        this.banner = { text: 'LEVEL ' + lvl, sub: LEVEL_SUBS[(lvl - 2) % LEVEL_SUBS.length], t: 0 };
        G.Audio.levelUp();
      }
      this.score += dt * 5;

      const wasPassing = this.trains.covering;
      this.trains.update(dt, this.level, false);
      if (!this.trains.covering && wasPassing) this.trainBonusShown = false;
      if (this.trains.covering) this.shake(2.5);

      this.crowd.update(dt, this.level, this.player.smell, this.player.smellR, false);
      this.player.update(dt, input, this);
      if (this.state !== 'playing') return; // geplatzt

      const near = this.crowd.anyNear();
      // lauter Schas mit wem im Kreis und ohne Zug → dawischt
      if (this.player.loud && near && !this.trains.covering) {
        this.lose('caught');
        return;
      }
      // Gstank: wer in der Duftwolke steht, schöpft Verdacht (Wolke kommt vom Schleicha weiter)
      if (this.sniffing) this.suspicion += (this.player.smell - 0.05) * 1.2 * dt;
      else this.suspicion -= dt * 0.25;
      this.suspicion = G.clamp(this.suspicion, 0, 1);
      if (this.suspicion >= 1) this.lose(this.player.smellSource === 'silent' ? 'silent' : 'smell');
    }

    draw() {
      const c = this.ctx, w = this.wctx, p = this.player;
      const snap = (v) => Math.round(v / G.PIX) * G.PIX;

      /* ---- 1) Pixel-Welt ---- */
      w.setTransform(1 / G.PIX, 0, 0, 1 / G.PIX, 0, 0);
      w.imageSmoothingEnabled = false;
      w.fillStyle = '#1b1d2a';
      w.fillRect(0, 0, G.W, G.H);
      w.save();
      let ox = 0, oy = 0;
      if (this.shakeAmt > 0) {
        ox = snap(G.rand(-1, 1) * this.shakeAmt);
        oy = snap(G.rand(-1, 1) * this.shakeAmt);
      }
      w.translate(ox, oy);
      w.drawImage(this.station.bg, 0, 0, G.W, G.H);
      this.trains.draw(w);
      w.drawImage(this.station.fg, 0, 0, G.W, G.H);
      this.station.drawClockHands(w, this.clock);
      if (this.state !== 'menu') this.station.drawZone(w, this.zoneState, this.clock);
      if (p.smell > 0.05 && p.smellR > 0) this.station.drawSmell(w, p.smellR, p.smell, this.clock);
      this.crowd.draw(w, this.clock);
      this.fx.drawPuffs(w);
      p.draw(w, this.clock, this.trains.covering);
      if (p.smell > 0.01) {
        w.fillStyle = 'rgba(140,190,60,' + (p.smell * 0.14).toFixed(3) + ')';
        w.fillRect(-40, -40, G.W + 80, G.H + 80);
      }
      w.restore();
      if (this.flash > 0) {
        w.fillStyle = this.loseReason === 'burst'
          ? 'rgba(255,240,200,' + (this.flash * 0.6).toFixed(3) + ')'
          : 'rgba(255,40,40,' + (this.flash * 0.25).toFixed(3) + ')';
        w.fillRect(0, 0, G.W, G.H);
      }

      /* ---- 2) Hochskalieren ohne Glättung ---- */
      c.imageSmoothingEnabled = false;
      c.drawImage(this.world, 0, 0, G.W, G.H);

      /* ---- 3) Scharfe UI-Ebene ---- */
      c.save();
      c.translate(ox, oy);
      this.station.drawDisplayText(c, this.clock);
      this.crowd.drawBubble(c);
      c.restore();
      this.fx.drawTexts(c);
      if (this.state !== 'menu') G.HUD.draw(c, this);
    }
  }

  G.Game = Game;
})();
