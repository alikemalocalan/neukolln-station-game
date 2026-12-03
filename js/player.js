/* Die Spielerin: ~35, Minirock, Lederjacke – wartet am Bahnsteig und muss ur dringend an Schas lossn.
 * Zwei Arten: LAUT (schnelle Erleichterung, hörbar) und LEISE – der „Schleicher"
 * (stumm, langsam, aber stinkt ur). Bauchdruck, Geruch, Combo, Gesichtsausdrücke. */
(function () {
  'use strict';
  const G = window.G;

  const SOUND_WORDS = ['PRRT!', 'PFFFF', 'BRRAP!', 'PÖÖT!', 'SCHAS!', 'TRÖÖT!', 'BRRRT!'];
  const SILENT_WORDS = ['*PSSST*', '*FSSS*', '*SCHLEICH*'];
  const START_THRESHOLD = 0.04;
  const STOP_THRESHOLD = 0.005;

  // Laut vs. leise
  //  rate  = Bauchdruck-Abbau pro Sekunde
  //  smell = Geruch pro abgebautem Druck
  //  range = Reichweite der Duftwolke (logische px um die Spielerin)
  // LAUT: schnell, riecht kaum, kurze Reichweite – aber hörbar (nur sicher beim Zug / leerem Kreis)
  // LEISE: langsam, stinkt stark, große Reichweite – unhörbar (Alternative ohne Zug)
  const MODES = {
    loud: { rate: 0.45, smell: 0.35, range: 110, puffs: 26, points: 1000 },
    silent: { rate: 0.14, smell: 2.4, range: 250, puffs: 9, points: 700 },
  };
  const TRAIN_SMELL = 0.15; // beim Zug verweht fast alles

  const SKIN = '#f1c9a5', HAIR = '#5a3420', SKIRT = '#c8283a', JACKET = '#2b2b2b';
  const TIGHTS = '#1f1f26', BOOTS = '#4a2c1a', LIPS = '#c0392b';

  class Player {
    constructor() {
      this.x = G.ZONE.x;
      this.reset();
    }

    reset() {
      this.pressure = 0.12;
      this.smell = 0;
      this.smellR = 0;           // aktuelle Reichweite der Duftwolke
      this.smellSource = null;   // 'loud' | 'silent' – wer hat zuletzt gestunken
      this.releasing = false;
      this.mode = null; // 'loud' | 'silent'
      this.releaseTime = 0;
      this.comboStep = 0;
      this.emitAcc = 0;
      this.soundAcc = 0;
      this.steamAcc = 0;
      this.growlTimer = G.rand(5, 8);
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

      this.pressure += 0.058 * (1 + (L - 1) * 0.14) * dt;

      // Bauchgrummeln → plötzlicher Druckanstieg
      this.growlTimer -= dt;
      if (this.growlTimer <= 0) {
        this.pressure += G.rand(0.07, 0.13);
        this.growlTimer = G.rand(4.5, 8.5) / (1 + (L - 1) * 0.08);
        G.Audio.growl();
        G.vibrate(60);
        game.shake(5);
        fx.text(this.x + 110, G.FLOOR_Y - 150, '*GRUMML*', { color: '#ffb347', size: 22 });
      }

      // gewünschter Modus (laut gewinnt, wenn beides gedrückt)
      const wantMode = input.loud ? 'loud' : input.silent ? 'silent' : null;
      const enough = this.pressure > (this.releasing ? STOP_THRESHOLD : START_THRESHOLD);
      const next = wantMode && enough ? wantMode : null;
      if (next !== this.mode) {
        const keepCombo = this.releasing && next !== null; // Moduswechsel ohne Loslassen
        this.stop();
        if (next) {
          this.releasing = true;
          this.mode = next;
          if (!keepCombo) {
            this.releaseTime = 0;
            this.comboStep = 0;
          }
          const side = G.pick([-1, 1]) * G.rand(70, 110);
          if (next === 'loud') {
            G.Audio.startFart(this.pressure);
            fx.text(this.x + side, G.FLOOR_Y - 130, G.pick(SOUND_WORDS), { color: '#c6f06b', size: 26 });
          } else {
            fx.text(this.x + side, G.FLOOR_Y - 130, G.pick(SILENT_WORDS), { color: '#b9c98a', size: 18 });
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
          // Wolke wächst/schrumpft Richtung Reichweite des aktuellen Typs
          if (this.smell < 0.05) this.smellR = M.range;
          else this.smellR += (M.range - this.smellR) * Math.min(1, dt * 2.5);
          if (!wind) this.smellSource = this.mode;
        }

        const step = Math.min(6, Math.floor(this.releaseTime / 0.6));
        if (step > this.comboStep) {
          this.comboStep = step;
          fx.text(this.x + G.rand(-60, 60), G.FLOOR_Y - 270, 'X' + String(this.combo).replace('.', ','), { color: '#ffd23f', size: 28 });
        }
        game.onRelease(amt, this.combo, this.mode, M.points);

        // Wolken hinter ihr, Fahrtwind weht sie weg; der Schleicher ist dunkler und träger
        this.emitAcc += dt * M.puffs;
        while (this.emitAcc >= 1) {
          this.emitAcc -= 1;
          const side = Math.random() < 0.5 ? -1 : 1;
          const silent = this.mode === 'silent';
          fx.puff(this.x + side * G.rand(10, 26), G.FLOOR_Y - G.rand(95, 115), {
            vx: wind ? game.station.trains.dir * G.rand(260, 420) : side * G.rand(silent ? 15 : 40, silent ? 50 : 120),
            vy: G.rand(silent ? -30 : -70, -10),
            r: G.rand(9, 16),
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
        // Fahrtwind des Zuges verweht den Geruch viel schneller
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
          fx.puff(this.x + side * 22, G.FLOOR_Y - 205, {
            vx: side * G.rand(20, 60), vy: G.rand(-90, -50), r: G.rand(4, 7),
            grow: 16, life: 0.7, color: '#ffffff', alpha: 0.7,
          });
        }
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
      const fy = G.FLOOR_Y, p = this.pressure;
      let jx = 0;
      if (this.loud) jx = Math.round(Math.sin(t * 60) * 1.5);
      if (p > 0.8 && this.mood !== 'shame') jx += Math.round(Math.sin(t * 70) * (p - 0.8) * 10);
      const squeeze = G.clamp((p - 0.55) / 0.45, 0, 1);
      const spread = Math.round(9 - squeeze * 6);
      const breathe = Math.round(Math.sin(t * 2.4));
      const hairWave = wind ? Math.round(Math.sin(t * 30) * 3) : 0;

      ctx.save();
      ctx.translate(this.x + jx, fy);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      G.ellipse(ctx, 0, 1, 34, 6);

      // lange Haare hinten
      ctx.fillStyle = HAIR;
      G.roundRect(ctx, -27 + hairWave, -232, 54, 104, 18);
      ctx.fill();

      // Beine (Strumpfhose) + Stiefeletten
      ctx.fillStyle = TIGHTS;
      ctx.fillRect(-spread - 10, -92, 11, 74);
      ctx.fillRect(spread - 1, -92, 11, 74);
      ctx.fillStyle = BOOTS;
      ctx.fillRect(-spread - 12, -24, 15, 24);
      ctx.fillRect(spread - 3, -24, 15, 24);
      ctx.fillStyle = '#2a180c';
      ctx.fillRect(-spread - 12, -3, 15, 3);
      ctx.fillRect(spread - 3, -3, 15, 3);

      // Minirock (flattert beim Pupsen)
      const flutter = this.loud ? Math.round(Math.sin(t * 40) * 2) : 0;
      ctx.fillStyle = SKIRT;
      ctx.beginPath();
      ctx.moveTo(-21, -130);
      ctx.lineTo(21, -130);
      ctx.lineTo(29, -88 + flutter);
      ctx.lineTo(-29, -88 - flutter);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#9e1d2c';
      ctx.fillRect(-21, -130, 42, 4);
      ctx.fillRect(-8, -126, 3, 36);
      ctx.fillRect(8, -126, 3, 36);
      ctx.fillRect(-26, -106, 52, 3);

      // Top + Lederjacke
      ctx.fillStyle = '#f4f4f4';
      ctx.fillRect(-14, -186 + breathe, 28, 58);
      ctx.fillStyle = JACKET;
      ctx.fillRect(-25, -188 + breathe, 13, 62);
      ctx.fillRect(12, -188 + breathe, 13, 62);
      ctx.fillStyle = '#444';
      ctx.fillRect(-14, -188 + breathe, 4, 22);
      ctx.fillRect(10, -188 + breathe, 4, 22);

      // Hals + Kopf
      ctx.fillStyle = SKIN;
      ctx.fillRect(-6, -198 + breathe, 12, 12);
      const heat = this.mood === 'shame' ? 0.7 : G.clamp((p - 0.5) / 0.5, 0, 1) * 0.6;
      const face = G.mixColor(SKIN, '#ff4a3a', heat);
      ctx.fillStyle = face;
      G.circle(ctx, 0, -214 + breathe, 22);

      // Arme
      const shame = this.mood === 'shame';
      ctx.fillStyle = JACKET;
      if (shame) {
        // Hände vors Gesicht
        ctx.fillRect(-33, -186 + breathe, 11, 30);
        ctx.fillRect(22, -186 + breathe, 11, 30);
        ctx.fillStyle = SKIN;
        G.circle(ctx, -15, -208 + breathe, 8);
        G.circle(ctx, 15, -208 + breathe, 8);
      } else {
        const armIn = Math.round(squeeze * 4);
        ctx.fillRect(-35 + armIn, -186 + breathe, 11, 58);
        ctx.fillRect(24 - armIn, -186 + breathe, 11, 58);
        ctx.fillStyle = SKIN;
        G.circle(ctx, -29 + armIn, -124 + breathe, 6);
        G.circle(ctx, 29 - armIn, -124 + breathe, 6);
      }

      // Handtasche
      ctx.strokeStyle = '#7a4a1a';
      ctx.lineWidth = 3;
      G.line(ctx, 16, -188 + breathe, 38, -136);
      ctx.fillStyle = '#b5651d';
      ctx.fillRect(30, -140, 24, 20);
      ctx.fillStyle = '#e8b923';
      ctx.fillRect(40, -134, 4, 4);

      // Gesicht
      const hy = -214 + breathe;
      this.drawFace(ctx, hy, shame);

      // Pony, Seitenhaare, Sonnenbrille, Ohrringe
      ctx.fillStyle = HAIR;
      ctx.beginPath();
      ctx.arc(0, hy - 4, 23, Math.PI * 1.02, Math.PI * 1.98);
      ctx.lineTo(10, hy - 12);
      ctx.lineTo(-14, hy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-24 + hairWave, hy - 8, 7, 34);
      ctx.fillRect(17 + hairWave, hy - 8, 7, 34);
      ctx.fillStyle = '#1b1b1b';
      ctx.fillRect(-17, hy - 25, 34, 6);
      ctx.fillStyle = '#5a2a6a';
      ctx.fillRect(-15, hy - 24, 12, 4);
      ctx.fillRect(3, hy - 24, 12, 4);
      ctx.fillStyle = '#e8b923';
      ctx.fillRect(-23, hy + 6, 3, 5);
      ctx.fillRect(20, hy + 6, 3, 5);

      ctx.restore();
    }

    drawFace(ctx, hy, shame) {
      const dark = '#1b1b1b';
      ctx.fillStyle = dark;
      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      ctx.lineCap = 'square';
      const m = this.mood;
      if (shame) {
        ctx.fillStyle = 'rgba(255,80,80,0.55)';
        ctx.fillRect(-18, hy + 2, 8, 5);
        ctx.fillRect(10, hy + 2, 8, 5);
        ctx.fillStyle = dark;
        ctx.fillRect(-10, hy, 6, 3);
        ctx.fillRect(4, hy, 6, 3);
        ctx.fillStyle = LIPS;
        ctx.fillRect(-6, hy + 11, 4, 3);
        ctx.fillRect(-2, hy + 9, 4, 3);
        ctx.fillRect(2, hy + 11, 4, 3);
        return;
      }
      if (m === 'relief') {
        // Augen zu, glücklich
        ctx.fillRect(-11, hy - 3, 3, 3);
        ctx.fillRect(-8, hy - 5, 3, 3);
        ctx.fillRect(-5, hy - 3, 3, 3);
        ctx.fillRect(5, hy - 3, 3, 3);
        ctx.fillRect(8, hy - 5, 3, 3);
        ctx.fillRect(11, hy - 3, 3, 3);
        ctx.fillStyle = 'rgba(255,90,90,0.45)';
        ctx.fillRect(-18, hy + 3, 7, 4);
        ctx.fillRect(11, hy + 3, 7, 4);
        ctx.fillStyle = LIPS;
        ctx.fillRect(-7, hy + 8, 14, 3);
        ctx.fillRect(-5, hy + 11, 10, 3);
      } else if (m === 'sneak') {
        // unschuldig zur Seite schauen, Lippen zusammengepresst, eine Braue hoch
        const look = Math.floor(this.time * 1.5) % 2 ? 3 : -3;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-12, hy - 4, 8, 6);
        ctx.fillRect(4, hy - 4, 8, 6);
        ctx.fillStyle = dark;
        ctx.fillRect(-9 + look, hy - 3, 3, 4);
        ctx.fillRect(7 + look, hy - 3, 3, 4);
        ctx.fillRect(-11, hy - 8, 7, 2);
        ctx.fillRect(4, hy - 11, 7, 2);
        ctx.fillStyle = LIPS;
        ctx.fillRect(-4, hy + 10, 8, 2);
      } else if (m === 'panic') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-12, hy - 6, 8, 8);
        ctx.fillRect(4, hy - 6, 8, 8);
        ctx.fillStyle = dark;
        ctx.fillRect(-9, hy - 3, 3, 3);
        ctx.fillRect(7, hy - 3, 3, 3);
        ctx.fillStyle = LIPS;
        ctx.fillRect(-3, hy + 9, 6, 6);
        ctx.fillStyle = '#5fb4ff';
        ctx.fillRect(18, hy - 10, 4, 7);
      } else if (m === 'strain') {
        G.line(ctx, -12, hy - 9, -4, hy - 6);
        G.line(ctx, 12, hy - 9, 4, hy - 6);
        ctx.fillRect(-9, hy - 2, 4, 3);
        ctx.fillRect(5, hy - 2, 4, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-7, hy + 9, 14, 4);
        ctx.fillStyle = LIPS;
        ctx.fillRect(-8, hy + 8, 16, 1);
        ctx.fillRect(-8, hy + 13, 16, 1);
        ctx.fillStyle = '#5fb4ff';
        ctx.fillRect(-21, hy - 12, 4, 7);
      } else {
        ctx.fillRect(-9, hy - 3, 4, 4);
        ctx.fillRect(5, hy - 3, 4, 4);
        ctx.fillRect(-11, hy - 8, 7, 2);
        ctx.fillRect(4, hy - 8, 7, 2);
        ctx.fillStyle = LIPS;
        ctx.fillRect(-5, hy + 9, 10, 4);
      }
    }
  }

  G.Player = Player;
})();
