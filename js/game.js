/* Spielzustand, 1D-Seitenansicht-Regeln, Sündenbock-Mechanik, Punkte, Level, Rendering */
(function () {
  'use strict';
  const G = window.G;
  const BEST_KEY = 'pupsAlarm.best';
  const LEVEL_TIME = 25;
  const SMELL_MIN = G.SMELL_MIN;

  class Game {
    constructor(ctx, hooks) {
      this.ctx = ctx;
      this.hooks = hooks || {};

      // Hi-Bit Pixel-Welt 640×360 → ohne Glättung hochskaliert
      this.world = document.createElement('canvas');
      this.world.width = G.WORLD_W || Math.round(G.W / G.PIX);
      this.world.height = G.WORLD_H || Math.round(G.H / G.PIX);
      this.wctx = this.world.getContext('2d');

      this.events = new G.Events();
      this.station = new G.Station();
      this.crowd = new G.Crowd();
      this.player = new G.Player();
      this.fx = new G.Particles();
      this.extras = G.Registry
        ? G.Registry.entities()
            .map((d) => ({ zIndex: d.zIndex, obj: d.factory(this) }))
            .sort((a, b) => a.zIndex - b.zIndex)
        : [];
      this.best = parseInt(G.storage.get(BEST_KEY, '0'), 10) || 0;
      this.state = 'menu';
      this.clock = 0;
      this.reset();
      this.crowd.homelessCd = 0;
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
      if (this.extras) {
        for (let i = 0; i < this.extras.length; i++) {
          const e = this.extras[i].obj;
          if (e && e.reset) e.reset(this);
        }
      }
      G.Dialog.reset();
    }

    get trains() {
      return this.station.trains;
    }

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
      this.events.emit('game:start', { game: this });
    }

    watch() {
      this.reset();
      this.crowd.homelessCd = 0;
      this.crowd.spawn(3, 'homeless');
      this.state = 'watch';
    }

    toMenu() {
      this.reset();
      this.crowd.homelessCd = 0;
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

    onRelease(amt, combo, mode, points) {
      const train = this.trains.covering;
      this.score += amt * points * combo * (train ? 2 : 1);
      if (train && !this.trainBonusShown) {
        this.trainBonusShown = true;
        this.fx.text(G.ZONE.x, G.FLOOR_Y - 260, G.t('game.trainBonus'), { color: '#5fd0ff', size: 32 });
        G.Audio.brave();
      }
      this.events.emit('fart:' + mode, { amt, combo, points, train });
    }

    triggerScapegoat(sandler, fromSmell) {
      this.score += 500;
      this.blameSlow = 0.6;
      this.blameGrace = 2.6;
      this.suspicion = Math.max(0, this.suspicion - 0.55);
      this.player.smell *= 0.25;
      this.crowd.triggerScapegoat(sandler, this.time, false);
      this.player.cheer(0.95);
      this.fx.text(sandler.x + 24, G.FLOOR_Y - 140, G.t('game.scapegoatBonus'), { color: '#ffd23f', size: 24, life: 1.5 });
      G.Audio.blame();
      this.events.emit('scapegoat:triggered', { sandler, fromSmell });
    }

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
        this.shake(24);
        this.flash = 0.6;
        for (let i = 0; i < 70; i++) {
          this.fx.puff(G.ZONE.x + G.rand(-40, 40), G.FLOOR_Y - G.rand(80, 130), {
            vx: G.rand(-420, 420), vy: G.rand(-380, -40), r: G.rand(16, 32),
            grow: G.rand(50, 110), life: G.rand(1.4, 2.6), alpha: 0.7,
          });
        }
        this.fx.text(G.ZONE.x, 180, G.t('game.burstWord'), { color: '#c6f06b', size: 64, vy: -20, life: 1.8 });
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
          this.trains.update(dt, 1, true, this.events);
          this.crowd.update(dt, 2, 0, 0, false, this.clock);
          return;
        case 'watch':
          // Bildschirmschoner-Modus: Züge mit Ton, Leute spazieren, Sie spielt mit Haar/Handy
          this.trains.update(dt, 2, false, this.events);
          if (this.trains.covering) this.shake(1.8);
          this.crowd.update(dt, 3, 0, 0, false, this.clock);
          this.player.updateWatch(dt, this.trains);
          return;
        case 'over':
          this.trains.update(dt, this.level, true, this.events);
          this.crowd.update(dt, this.level, 0, 0, true, this.time);
          return;
        case 'caught':
          this.trains.update(dt, this.level, true, this.events);
          this.crowd.update(dt, this.level, 0, 0, true, this.time);
          this.caughtTimer -= rawDt;
          if (this.caughtTimer <= 0) {
            this.state = 'over';
            const result = {
              reason: this.loseReason,
              score: Math.floor(this.score),
              best: this.best,
              time: this.time,
              level: this.level,
              trains: this.trains.count,
              newRecord: this.newRecord,
            };
            this.events.emit('game:over', result);
            if (this.hooks.onGameOver) this.hooks.onGameOver(result);
          }
          return;
      }

      this.time += dt;
      this.blameGrace = Math.max(0, this.blameGrace - dt);

      const lvl = 1 + Math.floor(this.time / LEVEL_TIME);
      if (lvl > this.level) {
        this.level = lvl;
        const subs = G.I18n.raw('hud.levelSubs') || [''];
        this.banner = {
          text: G.t('hud.levelTitle', { level: lvl }),
          sub: subs[(lvl - 2) % subs.length],
          t: 0,
        };
        G.Audio.levelUp();
        this.events.emit('level:up', { level: lvl });
      }
      this.score += dt * 5;

      const wasPassing = this.trains.covering;
      this.trains.update(dt, this.level, false, this.events);
      if (!this.trains.covering && wasPassing) this.trainBonusShown = false;
      if (this.trains.covering) this.shake(2.5);

      this.crowd.update(dt, this.level, this.player.smell, this.player.smellR, false, this.time);
      this.player.update(dt, input, this);
      if (this.extras) {
        for (let i = 0; i < this.extras.length; i++) {
          const e = this.extras[i].obj;
          if (e && e.update) e.update(dt, this);
        }
      }
      if (this.state !== 'playing') return;

      const near = this.crowd.anyNear();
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

      const smelled = !this.trains.covering && this.player.smell > 0.05 && this.crowd.anyInSmell(this.player.smellR);
      if (this.sniffing || smelled) {
        if (this.blameGrace <= 0) {
          const sg = this.crowd.scapegoat();
          if (sg) {
            this.triggerScapegoat(sg, true);
          } else if (this.sniffing) {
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

      /* ---- 1) Hi-Bit Pixel-Welt (640×360) ---- */
      w.setTransform(this.world.width / G.W, 0, 0, this.world.height / G.H, 0, 0);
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
      this.station.drawTrainFlicker(w, this.clock);
      if (this.state !== 'menu' && this.state !== 'watch') this.station.drawZone(w, this.zoneState, this.clock);
      if (p.smell > 0.05 && p.smellR > 0) this.station.drawSmell(w, p.smellR, p.smell, this.clock);
      this.crowd.draw(w, this.clock);
      if (this.extras) {
        for (let i = 0; i < this.extras.length; i++) {
          const e = this.extras[i].obj;
          if (e && e.draw) e.draw(w, this);
        }
      }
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
      c.restore();
      if (this.state !== 'menu' && this.state !== 'watch') G.HUD.draw(c, this);
      c.save();
      c.translate(ox, oy);
      G.Dialog.draw(c);
      c.restore();
      this.fx.drawTexts(c);
    }
  }

  G.Game = Game;
})();
