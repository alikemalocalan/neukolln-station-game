/* Die Spielerin: langer Wildledermantel mit Fellkragen, cremefarbene Bluse, Indigo-Jeans, spitze Stiefeletten.
 * Steht FRONT-FACING fest bei x = G.ZONE.x auf G.FLOOR_Y (Hi-Bit PNG Sprite Sheet). */
(function () {
  'use strict';
  const G = window.G;

  const SOUND_WORDS = ['PRRT!', 'PFFFF', 'BRRAP!', 'PÖÖT!', 'SCHAS!', 'TRÖÖT!', 'BRRRT!'];
  const SILENT_WORDS = ['*PSSST*', '*FSSS*', '*SCHLEICH*'];
  const THOUGHTS = ['NUR NO A BISSL...', 'GLEI PLATZ I...', 'WO BLEIBT DA ZUG?!', 'HOIT NO AUS!'];
  const DONE_LINES = [
    'PUH! ENDLI VOABEI!',
    'GOTT SEI DANK, NO AMOI GUAT GANGA!',
    "SO, DES WOAR'S ENDLI!",
    'NA ENDLI! WOS FÜR A ERLÖSUNG!',
  ];
  const CHEER_LINES = [
    'MEI, DESWENG LIAB I DE SANDLER IN NEUKÖLLN SO!',
    'SO A MASL! I LIAB DE NEUKÖLLNER SANDLER EIFOCH!',
    'JÖSSAS, WIA FEIN - HOCH LEBN DE NEUKÖLLNER SANDLER!',
    'DANKE, MEI LIABA! DESWENG TAUGT MA NEUKÖLLN SO!',
    'MOI, SO A GLÜCK - DE SANDLER DO SAN EIFOCH GOLD WERT!',
  ];
  const START_THRESHOLD = 0.04;
  const STOP_THRESHOLD = 0.005;

  const MODES = {
    loud: { rate: 0.45, smell: 0.35, range: 110, puffs: 26, points: 1000 },
    silent: { rate: 0.14, smell: 2.4, range: 250, puffs: 9, points: 700 },
  };
  const TRAIN_SMELL = 0.15;
  const MOOD_FRAME = {
    normal: 0, strain: 1, panic: 2, relief: 3, sneak: 4, shame: 5,
    hair_play: 7, phone_look: 8, look_train: 9, wipe_a: 10, wipe_b: 11, cheer: 12,
  };
  const WATCH_POSES = ['hair_play', 'phone_look', 'normal', 'look_train'];

  class Player {
    constructor() {
      this.x = G.ZONE.x;
      this.y = G.FLOOR_Y;
      this.headH = 190;
      this.label = 'SIE';
      this.pitch = 580;
      this.reset();
    }

    reset() {
      this.x = G.ZONE.x;
      this.y = G.FLOOR_Y;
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
      this.watchTimer = 1.6;
      this.wipeTimer = 0;
      this.cheerTimer = 0;
      this.mood = 'normal';
      this.time = 0;
    }

    cheer(delay) {
      this.cheerTimer = 2.6;
      if (!G.Dialog.hasFinal()) {
        G.Dialog.say(this, G.pick(CHEER_LINES), {
          kind: 'speech', color: '#1b6b3a', life: 3.2, rate: 14, delay: delay || 0, pitch: this.pitch,
        });
      }
    }

    /** Ruhiger Bildschirmschoner-Modus: Haare richten, aufs Handy schauen, Zug beobachten */
    updateWatch(dt, trains) {
      this.time += dt;
      this.pressure = 0.12;
      this.smell = 0;
      this.smellR = 0;
      this.releasing = false;
      this.mode = null;
      if (trains && (trains.state === 'announce' || trains.state === 'passing')) {
        this.mood = 'look_train';
        this.watchTimer = 1.2;
        return;
      }
      this.watchTimer -= dt;
      if (this.watchTimer <= 0) {
        this.watchTimer = G.rand(2.4, 4.6);
        const choices = WATCH_POSES.filter((m) => m !== this.mood);
        this.mood = G.pick(choices);
      }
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
        else if (this.mode === 'silent') G.Audio.stopHiss();
        this.releasing = false;
        this.mode = null;
      }
    }

    update(dt, input, game) {
      const L = game.level, fx = game.fx;
      const wind = game.station.trains.covering;
      this.time += dt;
      this.thoughtCd = Math.max(0, this.thoughtCd - dt);
      this.wipeTimer = Math.max(0, this.wipeTimer - dt);
      this.cheerTimer = Math.max(0, this.cheerTimer - dt);

      this.pressure += 0.058 * (1 + (L - 1) * 0.14) * dt;

      this.growlTimer -= dt;
      if (this.growlTimer <= 0) {
        this.pressure += G.rand(0.07, 0.13);
        this.growlTimer = G.rand(4.5, 8.5) / (1 + (L - 1) * 0.08);
        G.Audio.growl();
        G.vibrate(60);
        game.shake(5);
        fx.text(this.x + 110, G.FLOOR_Y - 135, '*GRUMML*', { color: '#ffb347', size: 22 });
      }

      const wantMode = input.loud ? 'loud' : input.silent ? 'silent' : null;
      const enough = this.pressure > (this.releasing ? STOP_THRESHOLD : START_THRESHOLD);
      const next = wantMode && enough ? wantMode : null;
      if (next !== this.mode) {
        const keepCombo = this.releasing && next !== null;
        const finishedGas = this.releasing && next === null && (!enough || (this.releaseTime >= 0.3 && this.pressure <= 0.05));
        this.stop();
        if (next) {
          this.wipeTimer = 0;
          this.releasing = true;
          this.mode = next;
          if (!keepCombo) {
            this.releaseTime = 0;
            this.comboStep = 0;
          }
          const side = G.pick([-1, 1]) * G.rand(70, 110);
          if (next === 'loud') {
            G.Audio.startFart(this.pressure);
            fx.text(this.x + side, G.FLOOR_Y - 115, G.pick(SOUND_WORDS), { color: '#c6f06b', size: 26 });
          } else {
            G.Audio.startHiss(this.pressure);
            fx.text(this.x + side, G.FLOOR_Y - 115, G.pick(SILENT_WORDS), { color: '#b9c98a', size: 18 });
          }
        } else if (finishedGas) {
          this.wipeTimer = 0.9;
          if (this.cheerTimer <= 0 && !G.Dialog.hasFinal()) {
            G.Dialog.say(this, G.pick(DONE_LINES), { kind: 'speech', color: '#2b2b2b', life: 2.1, pitch: this.pitch });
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
          fx.text(this.x + G.rand(-60, 60), G.FLOOR_Y - 220, 'X' + String(this.combo).replace('.', ','), { color: '#ffd23f', size: 28 });
        }
        game.onRelease(amt, this.combo, this.mode, M.points);

        this.emitAcc += dt * M.puffs;
        while (this.emitAcc >= 1) {
          this.emitAcc -= 1;
          const side = Math.random() < 0.5 ? -1 : 1;
          const silent = this.mode === 'silent';
          fx.puff(this.x + side * G.rand(10, 26), G.FLOOR_Y - G.rand(80, 100), {
            vx: wind ? game.station.trains.dir * G.rand(260, 420) : side * G.rand(silent ? 15 : 40, silent ? 50 : 120),
            vy: G.rand(silent ? -30 : -70, -10),
            r: G.rand(9, 16),
            color: silent ? G.pick(['#7f9f3a', '#6e8f2e', '#8aa845']) : undefined,
            alpha: silent ? 0.45 : undefined,
            life: silent ? G.rand(1.6, 2.4) : undefined,
          });
        }
        if (this.mode === 'loud' || this.mode === 'silent') {
          this.soundAcc += dt;
          if (this.soundAcc > 0.09) {
            this.soundAcc = 0;
            if (this.mode === 'loud') G.Audio.updateFart(this.pressure);
            else G.Audio.updateHiss(this.pressure);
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
          fx.puff(this.x + side * 22, G.FLOOR_Y - 178, {
            vx: side * G.rand(20, 60), vy: G.rand(-90, -50), r: G.rand(4, 7),
            grow: 16, life: 0.7, color: '#ffffff', alpha: 0.7,
          });
        }
      }

      if (this.pressure > 0.78 && !this.releasing && this.thoughtCd <= 0 && this.cheerTimer <= 0 && !G.Dialog.hasFinal()) {
        this.thoughtCd = 8.5;
        G.Dialog.say(this, G.pick(THOUGHTS), { kind: 'thought', life: 2.0, pitch: this.pitch });
      }

      if (this.cheerTimer > 1.1) this.mood = 'cheer';
      else if (this.releasing) this.mood = this.mode === 'silent' ? 'sneak' : 'relief';
      else if (this.cheerTimer > 0) this.mood = 'cheer';
      else if (this.wipeTimer > 0) this.mood = Math.floor(this.wipeTimer * 9) % 2 ? 'wipe_a' : 'wipe_b';
      else if (game.crowd.anyNear() && this.pressure > 0.65) this.mood = 'panic';
      else if (this.pressure > 0.6) this.mood = 'strain';
      else this.mood = 'normal';

      if (this.pressure >= 1) {
        this.pressure = 1;
        game.lose('burst');
      }
    }

    draw(ctx, t, wind) {
      const fy = G.FLOOR_Y, p = this.pressure;
      let jx = 0;
      if (this.loud) jx = Math.round(Math.sin(t * 60) * 1.5);
      if (p > 0.8 && this.mood !== 'shame') jx += Math.round(Math.sin(t * 70) * (p - 0.8) * 6);
      const flutter = (this.loud || wind) && Math.floor(t * 22) % 2 === 0;
      const frame = (this.mood === 'relief' && flutter) ? 6 : (MOOD_FRAME[this.mood] || 0);

      ctx.save();
      ctx.fillStyle = 'rgba(22, 16, 32, 0.28)';
      G.ellipse(ctx, Math.round(this.x + jx), fy + 1, 32, 6);
      G.Sprites.drawFrame(ctx, 'player', frame, Math.round(this.x + jx), fy, { scale: G.PIX });
      ctx.restore();
    }
  }

  G.Player = Player;
})();
