/* Spielzustand, 2D-Regeln, Sündenbock-Mechanik, Punkte, Level und 3/4-Rendering */
(function () {
  'use strict';
  const G = window.G;
  const BEST_KEY = 'pupsAlarm.best';
  const LEVEL_TIME = 25; // Sekunden pro Level
  const LEVEL_SUBS = ['MEHR LEIT!', 'STOSSZEIT, OIDA!', 'WENIGA ZÜG!', 'BUMMVOLL!', 'NA SERVAS!'];
  const SMELL_MIN = G.SMELL_MIN;

  class Game {
    /**
     * @param {CanvasRenderingContext2D} ctx  Haupt-Canvas (UI-Ebene)
     * @param {{onGameOver?: Function}} hooks
     */
    constructor(ctx, hooks) {
      this.ctx = ctx;
      this.hooks = hooks || {};

      // Pixel-Welt 480×270 (G.PIX=2) → ohne Glättung hochskaliert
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
      this.blameSlow = 0;
      this.blameGrace = 0;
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
      G.Dialog.reset();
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
        this.fx.text(G.ZONE.x, G.ZONE.y - 112, 'ZUGLÄRM X2', { color: '#5fd0ff', size: 30 });
        G.Audio.brave();
      }
    }

    /** Sündenbock-Ereignis: Sandler übernimmt die Schuld (+500, kurze Zeitlupe) */
    triggerScapegoat(sandler, fromSmell) {
      this.score += 500;
      this.blameSlow = 0.6;
      this.blameGrace = fromSmell ? 2.4 : 1.4;
      if (fromSmell) {
        this.suspicion = Math.max(0, this.suspicion - 0.35);
        this.player.smell *= 0.4;
      }
      this.crowd.triggerScapegoat(sandler, this.time, false);
      this.fx.text(sandler.x + 28, sandler.y - 54, 'SÜNDENBOCK +500', { color: '#ffd23f', size: 22, life: 1.5 });
      G.Audio.blame();
    }

    /** Riecht grad wer was? */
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
      this.crowd.lookAll(reason, this.time);
      this.caughtTimer = reason === 'burst' ? 2.4 : 2.0;

      if (reason === 'burst') {
        G.Audio.burst();
        this.shake(20);
        this.flash = 0.6;
        for (let i = 0; i < 70; i++) {
          this.fx.puff(G.ZONE.x + G.rand(-30, 30), G.ZONE.y - G.rand(18, 42), {
            vx: G.rand(-380, 380), vy: G.rand(-320, -30), r: G.rand(14, 28),
            grow: G.rand(45, 95), life: G.rand(1.4, 2.5), alpha: 0.7,
          });
        }
        this.fx.text(G.ZONE.x, G.ZONE.y - 100, 'BOOOM!', { color: '#c6f06b', size: 58, vy: -20, life: 1.8 });
      } else {
        G.Audio.caught();
        this.shake(8);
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

    update(rawDt, input) {
      let dt = rawDt;
      if (this.state === 'playing' && this.blameSlow > 0) {
        this.blameSlow = Math.max(0, this.blameSlow - rawDt);
        dt = rawDt * 0.3;
      }
      this.clock += dt;
      this.fx.update(dt);
      G.Dialog.update(rawDt);
      this.shakeAmt = Math.max(0, this.shakeAmt - rawDt * 40);
      this.flash = Math.max(0, this.flash - rawDt * 1.5);
      if (this.banner) {
        this.banner.t += rawDt;
        if (this.banner.t > 2.2) this.banner = null;
      }

      switch (this.state) {
        case 'paused':
          return;
        case 'menu':
          this.trains.update(dt, 1, true);
          this.crowd.update(dt, 2, 0, 0, false, this.clock);
          return;
        case 'over':
          this.trains.update(dt, this.level, true);
          this.crowd.update(dt, this.level, 0, 0, true, this.time);
          return;
        case 'caught':
          this.trains.update(dt, this.level, true);
          this.crowd.update(dt, this.level, 0, 0, true, this.time);
          this.caughtTimer -= rawDt;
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
      this.blameGrace = Math.max(0, this.blameGrace - dt);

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
      if (this.trains.covering) this.shake(2);

      this.crowd.update(dt, this.level, this.player.smell, this.player.smellR, false, this.time);
      this.player.update(dt, input, this);
      if (this.state !== 'playing') return;

      const near = this.crowd.anyNear();
      // Lauter Schas im Kreis ohne Zug → Sündenbock prüfen, sonst dawischt
      if (this.player.loud && near && !this.trains.covering) {
        if (this.blameGrace <= 0) {
          const sg = this.crowd.scapegoat();
          if (sg) {
            this.triggerScapegoat(sg, false);
          } else {
            this.lose('caught');
            return;
          }
        }
      }

      // Gstank in der Duftwolke → Sündenbock prüfen, sonst Verdacht steigern
      if (this.sniffing) {
        if (this.blameGrace <= 0) {
          const sg = this.crowd.scapegoat();
          if (sg) {
            this.triggerScapegoat(sg, true);
          } else {
            this.suspicion += (this.player.smell - 0.05) * 1.2 * dt;
          }
        }
      } else {
        this.suspicion -= dt * 0.25;
      }
      this.suspicion = G.clamp(this.suspicion, 0, 1);
      if (this.suspicion >= 1) this.lose(this.player.smellSource === 'silent' ? 'silent' : 'smell');
    }

    draw() {
      const c = this.ctx, w = this.wctx, p = this.player;
      const snap = (v) => Math.round(v / G.PIX) * G.PIX;

      /* ---- 1) Pixel-Welt (480×270) ---- */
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

      // Hintergrund, Gleis 1, Bahnsteigboden, Gleis 2
      w.drawImage(this.station.bg, 0, 0, G.W, G.H);
      // Züge auf Gleis 1 (hinter Bahnsteig & Dach)
      this.trains.drawTrack(w, 1);
      // Rolltreppe & Lichtflimmern
      this.station.drawEscalator(w, this.clock);
      this.station.drawTrainFlicker(w, this.clock);

      // Hörweite-Kreis & Duftwolke auf dem Boden
      if (this.state !== 'menu') this.station.drawZone(w, this.zoneState, this.clock);
      if (p.smell > 0.05 && p.smellR > 0) this.station.drawSmell(w, p.smellR, p.smell, this.clock);

      // Y-Sortierung aller Figuren und Bahnsteig-Props
      const drawables = this.crowd.collectDrawables(this.clock);
      drawables.push({
        y: p.y,
        draw: (ctx) => p.draw(ctx, this.clock, this.trains.covering),
      });
      for (const pr of this.station.props) {
        drawables.push({
          y: pr.y,
          draw: (ctx) => G.Sprites.draw(ctx, pr.spr, pr.x, pr.y, { scale: G.PIX }),
        });
      }
      drawables.sort((a, b) => a.y - b.y);
      for (const d of drawables) d.draw(w);

      this.fx.drawPuffs(w);

      // Holzdach + Bahnhofsschild + DB-Anzeiger + Uhr
      w.drawImage(this.station.canopy, 0, 0, G.W, G.H);
      this.station.drawClockHands(w, this.clock);

      // Züge auf Gleis 2 (im Vordergrund vor dem Bahnsteig)
      this.trains.drawTrack(w, 2);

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
      G.Dialog.draw(c);
      c.restore();
      this.fx.drawTexts(c);
      if (this.state !== 'menu') G.HUD.draw(c, this);
    }
  }

  G.Game = Game;
})();
