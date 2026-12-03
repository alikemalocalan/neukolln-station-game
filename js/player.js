/* Die Spielerin: ~35, Berliner Street-Style (Leder-Minirock, Mohair-Bomber,
 * New-Rock-Plateaustiefel, pinke ovale Sonnenbrille, Nieten-Tasche mit Plüsch-Anhänger).
 * Steht bei (G.ZONE.x, G.ZONE.y) in 3/4-Draufsicht. */
(function () {
  'use strict';
  const G = window.G;

  const SOUND_WORDS = ['PRRT!', 'PFFFF', 'BRRAP!', 'PÖÖT!', 'SCHAS!', 'TRÖÖT!', 'BRRRT!'];
  const SILENT_WORDS = ['*PSSST*', '*FSSS*', '*SCHLEICH*'];
  const THOUGHTS = ['NUR NO A BISSL...', 'GLEI PLATZ I...', 'WO BLEIBT DA ZUG?!', 'HOIT NO AUS!'];
  const START_THRESHOLD = 0.04;
  const STOP_THRESHOLD = 0.005;

  // Laut vs. leise
  //  rate  = Bauchdruck-Abbau pro Sekunde
  //  smell = Geruch pro abgebautem Druck
  //  range = Reichweite der 2D-Duftwolke (logische px um die Spielerin)
  const MODES = {
    loud: { rate: 0.45, smell: 0.35, range: 96, puffs: 26, points: 1000 },
    silent: { rate: 0.14, smell: 2.4, range: 215, puffs: 9, points: 700 },
  };
  const TRAIN_SMELL = 0.15;

  class Player {
    constructor() {
      this.x = G.ZONE.x;
      this.y = G.ZONE.y;
      this.label = 'SIE';
      this.pitch = 580;
      this.reset();
    }

    reset() {
      this.x = G.ZONE.x;
      this.y = G.ZONE.y;
      this.pressure = 0.12;
      this.smell = 0;
      this.smellR = 0;
      this.smellSource = null;
      this.releasing = false;
      this.mode = null;
      this.releaseTime = 0;
      this.comboStep = 0;
      this.emitAcc = 0;
      this.soundAcc = 0;
      this.steamAcc = 0;
      this.growlTimer = G.rand(5, 8);
      this.thoughtCd = 3;
      this.mood = 'normal';
      this.time = 0;
    }

    get combo() {
      return 1 + this.comboStep * 0.5;
    }

    get loud() {
      return this.releasing && this.mode === 'loud';
    }

    stop() {
      if (this.releasing) {
        if (this.mode === 'loud') G.Audio.stopFart();
        this.releasing = false;
        this.mode = null;
      }
    }

    update(dt, input, game) {
      const L = game.level, fx = game.fx;
      const wind = game.station.trains.covering;
      this.time += dt;
      this.thoughtCd = Math.max(0, this.thoughtCd - dt);

      this.pressure += 0.058 * (1 + (L - 1) * 0.14) * dt;

      // Bauchgrummeln → plötzlicher Druckanstieg
      this.growlTimer -= dt;
      if (this.growlTimer <= 0) {
        this.pressure += G.rand(0.07, 0.13);
        this.growlTimer = G.rand(4.5, 8.5) / (1 + (L - 1) * 0.08);
        G.Audio.growl();
        G.vibrate(60);
        game.shake(4);
        fx.text(this.x + 76, this.y - 46, '*GRUMML*', { color: '#ffb347', size: 20 });
      }

      // Gewünschter Modus (laut gewinnt, wenn beides gedrückt)
      const wantMode = input.loud ? 'loud' : input.silent ? 'silent' : null;
      const enough = this.pressure > (this.releasing ? STOP_THRESHOLD : START_THRESHOLD);
      const next = wantMode && enough ? wantMode : null;
      if (next !== this.mode) {
        const keepCombo = this.releasing && next !== null;
        this.stop();
        if (next) {
          this.releasing = true;
          this.mode = next;
          if (!keepCombo) {
            this.releaseTime = 0;
            this.comboStep = 0;
          }
          const side = G.pick([-1, 1]) * G.rand(54, 84);
          if (next === 'loud') {
            G.Audio.startFart(this.pressure);
            fx.text(this.x + side, this.y - 48, G.pick(SOUND_WORDS), { color: '#c6f06b', size: 24 });
          } else {
            fx.text(this.x + side, this.y - 48, G.pick(SILENT_WORDS), { color: '#b9c98a', size: 18 });
          }
        }
      }

      if (this.releasing) {
        const M = MODES[this.mode];
        const amt = Math.min(this.pressure, M.rate * dt);
        this.pressure -= amt;
        this.releaseTime += dt;
        const gain = amt * M.smell * (wind ? TRAIN_SMELL : 1);
        this.smell = Math.min(1, this.smell + gain);
        if (gain > 0) {
          if (this.smell < 0.05) this.smellR = M.range;
          else this.smellR += (M.range - this.smellR) * Math.min(1, dt * 2.5);
          if (!wind) this.smellSource = this.mode;
        }

        const step = Math.min(6, Math.floor(this.releaseTime / 0.6));
        if (step > this.comboStep) {
          this.comboStep = step;
          fx.text(this.x + G.rand(-45, 45), this.y - 94, 'X' + String(this.combo).replace('.', ','), { color: '#ffd23f', size: 26 });
        }
        game.onRelease(amt, this.combo, this.mode, M.points);

        this.emitAcc += dt * M.puffs;
        while (this.emitAcc >= 1) {
          this.emitAcc -= 1;
          const side = Math.random() < 0.5 ? -1 : 1;
          const silent = this.mode === 'silent';
          fx.puff(this.x + side * G.rand(6, 18), this.y - G.rand(20, 30), {
            vx: wind ? game.station.trains.dir * G.rand(240, 380) : side * G.rand(silent ? 14 : 36, silent ? 45 : 105),
            vy: G.rand(silent ? -26 : -55, -8),
            r: G.rand(7, 13),
            color: silent ? G.pick(['#7f9f3a', '#6e8f2e', '#8aa845']) : undefined,
            alpha: silent ? 0.45 : undefined,
            life: silent ? G.rand(1.6, 2.4) : undefined,
          });
        }
        if (this.mode === 'loud') {
          this.soundAcc += dt;
          if (this.soundAcc > 0.09) {
            this.soundAcc = 0;
            G.Audio.updateFart(this.pressure);
          }
        }
      } else {
        this.smell = Math.max(0, this.smell - dt * (wind ? 1.4 : 0.3));
      }
      if (this.smell <= 0) {
        this.smellR = 0;
        this.smellSource = null;
      }

      if (this.pressure > 0.85) {
        this.steamAcc += dt * 12;
        while (this.steamAcc >= 1) {
          this.steamAcc -= 1;
          const side = Math.random() < 0.5 ? -1 : 1;
          fx.puff(this.x + side * 14, this.y - 70, {
            vx: side * G.rand(16, 48), vy: G.rand(-70, -40), r: G.rand(3, 6),
            grow: 14, life: 0.65, color: '#ffffff', alpha: 0.7,
          });
        }
      }

      // Gelegentliche Gedankenblase bei hohem Druck
      if (this.pressure > 0.78 && !this.releasing && this.thoughtCd <= 0 && !G.Dialog.hasFinal()) {
        this.thoughtCd = 8.5;
        G.Dialog.say(this, G.pick(THOUGHTS), { kind: 'thought', life: 2.0, pitch: this.pitch });
      }

      // Stimmung für den Gesichtsausdruck
      if (this.releasing) this.mood = this.mode === 'silent' ? 'sneak' : 'relief';
      else if (game.crowd.anyNear() && this.pressure > 0.65) this.mood = 'panic';
      else if (this.pressure > 0.6) this.mood = 'strain';
      else this.mood = 'normal';

      if (this.pressure >= 1) {
        this.pressure = 1;
        game.lose('burst');
      }
    }

    draw(ctx, t, wind) {
      const p = this.pressure;
      let jx = 0;
      if (this.loud) jx = Math.round(Math.sin(t * 60) * 1.5);
      if (p > 0.8 && this.mood !== 'shame') jx += Math.round(Math.sin(t * 70) * (p - 0.8) * 6);
      const breathe = Math.round(Math.sin(t * 2.4)) * G.PIX * 0.5;
      const flutter = this.loud && Math.floor(t * 24) % 2 === 0;
      const heat = G.clamp((p - 0.5) / 0.5, 0, 1) * 0.55;

      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      G.ellipse(ctx, Math.round(this.x + jx), Math.round(this.y + 1), 22, 7);
      const spr = G.Sprites.getPlayerSprite(this.mood, flutter, heat);
      G.Sprites.draw(ctx, spr, Math.round(this.x + jx), Math.round(this.y + breathe), { scale: G.PIX });

      // Fahrtwind lässt die Haare leicht flattern
      if (wind && Math.floor(t * 18) % 2 === 0) {
        ctx.fillStyle = '#2c1d1a';
        ctx.fillRect(Math.round(this.x + 14), Math.round(this.y - 60 + breathe), 6, 8);
      }
      ctx.restore();
    }
  }

  G.Player = Player;
})();
