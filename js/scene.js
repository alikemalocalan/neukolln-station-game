/* Bahnsteig S-Bahnhof Neukölln (flache Seitenansicht im Hi-Bit Pixel-Art-Stil, 640×360):
 * Hue-shifted Palette (warme Lichter, kühle Pflaumen-Schatten), geschichtete Wolken & Bäume,
 * Altbauten, Graffiti-Backsteinmauer, Holzdach mit Konsolen, blauer DB-Anzeiger, Rolltreppe & S-Bahn. */
(function () {
  'use strict';
  const G = window.G;

  G.FLOOR_Y = 452;               // Einheitliche Fußlinie aller Figuren
  G.ZONE = { x: 480, r: 165 };   // 1D-Hörweite um die Spielerin
  G.ESCALATOR_X = 752;           // Ein-/Ausstieg über Treppe/Rolltreppe
  G.BIN_X = 330;                 // Oranger Mülleimer (Treffpunkt für den Sandler)

  const hash = (i) => {
    const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  /* ---------- Reaktions-Gesichter über NPC-Köpfen ---------- */
  G.drawFace = function (ctx, kind, x, y, r) {
    ctx.save();
    ctx.fillStyle = '#1d1529';
    G.circle(ctx, x, y, r + 2.5);
    ctx.fillStyle = kind === 'sick' ? '#84d468' : kind === 'angry' ? '#ff7659' : '#ffd54a';
    G.circle(ctx, x, y, r);
    ctx.fillStyle = '#1d1529';
    ctx.strokeStyle = '#1d1529';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    if (kind === 'sick') {
      G.line(ctx, x - 7, y - 5, x - 2, y - 2);
      G.line(ctx, x + 7, y - 5, x + 2, y - 2);
      ctx.beginPath();
      ctx.moveTo(x - 7, y + 5);
      ctx.lineTo(x - 3, y + 3);
      ctx.lineTo(x, y + 6);
      ctx.lineTo(x + 3, y + 3);
      ctx.lineTo(x + 7, y + 5);
      ctx.stroke();
    } else if (kind === 'laugh') {
      ctx.beginPath();
      ctx.arc(x - 5, y - 2, 3.5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 5, y - 2, 3.5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y + 2, 6, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'angry') {
      G.line(ctx, x - 8, y - 7, x - 2, y - 4);
      G.line(ctx, x + 8, y - 7, x + 2, y - 4);
      G.circle(ctx, x - 5, y - 1, 2);
      G.circle(ctx, x + 5, y - 1, 2);
      G.line(ctx, x - 5, y + 7, x + 5, y + 7);
    } else {
      ctx.fillStyle = '#fff9f0';
      G.circle(ctx, x - 5, y - 3, 3.5);
      G.circle(ctx, x + 5, y - 3, 3.5);
      ctx.fillStyle = '#1d1529';
      G.circle(ctx, x - 5, y - 3, 1.5);
      G.circle(ctx, x + 5, y - 3, 1.5);
      G.ellipse(ctx, x, y + 6, 3.5, 4);
    }
    ctx.restore();
  };

  /* =================== Hi-Bit S-Bahn (aus sbahn.png Atlas) =================== */
  const CAR_W = 402; // 268 * 1.5
  const LINES = ['S41 RING >', 'S42 RING >', 'S47 SPINDLER.', 'S46 WUSTERH.'];

  class Trains {
    constructor() {
      this.reset();
    }

    reset() {
      this.state = 'idle';
      this.timer = G.rand(6, 8);
      this.lineLabel = 'S41 RING >';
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

    update(dt, level, quiet) {
      this.timer -= dt;
      this.echo = Math.max(0, this.echo - dt);
      if (this.state === 'idle' && this.timer <= 0) {
        this.state = 'announce';
        this.timer = 1.8;
        this.lineLabel = G.pick(LINES);
        if (!quiet) G.Audio.chime();
      } else if (this.state === 'announce' && this.timer <= 0) {
        this.state = 'passing';
        this.cars = level >= 7 ? 2 : level >= 4 ? 3 : 4;
        this.speed = 640 + Math.min(level, 10) * 30;
        this.dir = Math.random() < 0.5 ? 1 : -1;
        this.x = this.dir > 0 ? -this.len : G.W;
        if (!quiet) G.Audio.train((this.len + G.W) / this.speed);
      } else if (this.state === 'passing') {
        this.x += this.dir * this.speed * dt;
        if ((this.dir > 0 && this.x > G.W) || (this.dir < 0 && this.x + this.len < 0)) {
          this.state = 'idle';
          this.echo = 0.4;
          this.count++;
          this.timer = G.rand(6.5, 10.5) + Math.min(level * 0.5, 4);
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

  /* =================== Bahnhof Neukölln (640×360 Hi-Bit Seitenansicht) =================== */
  class Station {
    constructor() {
      this.trains = new Trains();
      this.bg = this.renderBg();
      this.fg = this.renderFg();
    }

    reset() {
      this.trains.reset();
    }

    newCanvas() {
      const c = document.createElement('canvas');
      c.width = G.WORLD_W || Math.round(G.W / G.PIX);
      c.height = G.WORLD_H || Math.round(G.H / G.PIX);
      const x = c.getContext('2d');
      x.scale(c.width / G.W, c.height / G.H);
      return [c, x];
    }

    /** Alles hinter dem Zug im harmonischen Hi-Bit-Stil (warme Lichter, kühle Pflaumen-Schatten) */
    renderBg() {
      const [c, x] = this.newCanvas();
      const W = G.W, H = G.H;

      // 1) Atmosphärischer Himmel + gestaffelte Pixel-Wolken (Ref1-Stil)
      let g = x.createLinearGradient(0, 0, 0, 262);
      g.addColorStop(0, '#7ebcd4');
      g.addColorStop(0.55, '#b6e2e8');
      g.addColorStop(1, '#f4ebd4');
      x.fillStyle = g;
      x.fillRect(0, 0, W, 262);

      const drawCloud = (cx0, cy0, w) => {
        x.fillStyle = '#d5e4e8';
        x.fillRect(cx0 - w * 0.45, cy0 + 4, w * 0.9, 10);
        x.fillStyle = '#fff4e0';
        x.fillRect(cx0 - w * 0.5, cy0, w, 9);
        x.fillRect(cx0 - w * 0.35, cy0 - 7, w * 0.65, 8);
        x.fillRect(cx0 - w * 0.15, cy0 - 12, w * 0.32, 6);
      };
      drawCloud(150, 74, 118);
      drawCloud(415, 58, 90);
      drawCloud(695, 84, 132);
      drawCloud(890, 52, 76);

      // 2) Ferne Skyline + Fernsehturm
      x.fillStyle = '#9bb2c4';
      for (let i = 0; i < 24; i++) {
        const h = 32 + hash(i) * 48;
        x.fillRect(i * 42, 262 - 90 - h, 40, h + 90);
      }
      const tx = 804;
      x.fillStyle = '#8a9eb0';
      x.fillRect(tx - 4, 68, 8, 122);
      x.fillStyle = '#b9cbd6';
      G.circle(x, tx, 90, 14);
      x.fillStyle = '#fff2d8';
      G.circle(x, tx - 3, 87, 7);
      x.fillStyle = '#c94c4c';
      x.fillRect(tx - 2, 28, 4, 48);
      x.fillStyle = '#fff5e4';
      x.fillRect(tx - 2, 38, 4, 6);
      x.fillRect(tx - 2, 52, 4, 6);

      // 3) Neuköllner Altbauten (warme Putz- & Backsteintöne + Dachgesimse + Fenstertiefe)
      const FACADES = ['#e8c699', '#d4876a', '#ebd8a6', '#b0c49d', '#de9f99', '#c2b0d1', '#ebe1d3'];
      let bx = -20;
      for (let i = 0; bx < W; i++) {
        const bw = 108 + Math.floor(hash(i + 40) * 42);
        const h = 98 + hash(i + 7) * 58;
        const top = 262 - h;
        const col = FACADES[Math.floor(hash(i + 3) * FACADES.length)];
        const sh = G.mixColor(col, '#261b38', 0.28);
        const hi = G.mixColor(col, '#fff4dc', 0.25);

        x.fillStyle = col;
        x.fillRect(bx, top, bw - 3, h);
        x.fillStyle = hi;
        x.fillRect(bx, top, 8, h);
        x.fillStyle = sh;
        x.fillRect(bx + bw - 14, top, 11, h); // Seiten-Schatten
        // Dachgesims
        x.fillStyle = '#2c2238';
        x.fillRect(bx - 2, top - 9, bw + 1, 10);
        x.fillStyle = G.mixColor(col, '#2c2238', 0.45);
        x.fillRect(bx - 1, top - 7, bw - 1, 6);

        // Fenster mit Rahmen & Lichtreflex
        for (let r = 0; r < 4; r++) {
          for (let k = 0; k * 26 + 28 < bw - 10; k++) {
            const wx = bx + 12 + k * 26, wy = top + 14 + r * 26;
            x.fillStyle = '#2c2238';
            x.fillRect(wx - 1, wy - 1, 14, 18);
            x.fillStyle = '#3f546e';
            x.fillRect(wx, wy, 12, 16);
            x.fillStyle = '#7ea3bd';
            x.fillRect(wx + 1, wy + 1, 4, 12);
            x.fillStyle = '#ebe1d3';
            x.fillRect(wx - 2, wy + 16, 16, 2); // Fensterbank
          }
        }
        bx += bw;
      }

      // 4) Organische Pixel-Bäume (4-stufige Grüntöne mit Blatt-Küstern wie Ref1)
      const drawTree = (tx0, ty0, r) => {
        const blobs = [
          [0, 0, r],
          [-r * 0.65, 5, r * 0.72],
          [r * 0.65, 5, r * 0.72],
          [-r * 0.25, -r * 0.42, r * 0.68],
          [r * 0.3, -r * 0.35, r * 0.62],
        ];
        x.fillStyle = '#1b2626';
        for (const [dx, dy, br] of blobs) G.circle(x, tx0 + dx, ty0 + dy, br + 2);
        x.fillStyle = '#2d5742';
        for (const [dx, dy, br] of blobs) G.circle(x, tx0 + dx, ty0 + dy, br);
        x.fillStyle = '#478556';
        for (const [dx, dy, br] of blobs) G.circle(x, tx0 + dx - 2, ty0 + dy - 2, br * 0.78);
        x.fillStyle = '#75b869';
        G.circle(x, tx0 - 4, ty0 - r * 0.45, r * 0.48);
        G.circle(x, tx0 - r * 0.55, ty0 + 1, r * 0.35);
      };
      for (const tx0 of [42, 178, 344, 520, 686, 894]) {
        drawTree(tx0, 194 + Math.floor(hash(tx0) * 8), 21 + Math.floor(hash(tx0 + 2) * 7));
      }

      // 5) Graffiti-Backsteinmauer
      x.fillStyle = '#787b87';
      x.fillRect(0, 212, W, 50);
      x.fillStyle = '#606270';
      for (let py = 216; py < 260; py += 7) x.fillRect(0, py, W, 2);
      x.fillStyle = '#4f515e';
      x.fillRect(0, 208, W, 6);
      const TAGS = ['NK44', 'KIEZ', 'BLN', 'SPÄTI', '12045', 'S41'];
      const GC = ['#ff5ca8', '#38c7b8', '#ffd043', '#8c5cf5', '#ff6f4f', '#4a90ff'];
      for (let i = 0; i < 6; i++) {
        const gx = 80 + i * 158;
        x.fillStyle = GC[i % GC.length];
        G.ellipse(x, gx, 238, 46, 12, -0.04);
        G.Pix.text(x, TAGS[i], gx, 238, {
          scale: 2, color: '#fff8ec', outline: '#1d1529', align: 'center', baseline: 'middle',
        });
      }

      // 6) Gleisbett mit Schotter, Schwellen, Schienen & Stromschiene
      x.fillStyle = '#5e5554';
      x.fillRect(0, 262, W, 42);
      for (let i = 0; i < 280; i++) {
        x.fillStyle = i % 2 ? '#756b69' : '#4a4245';
        x.fillRect(Math.floor(hash(i) * W / 2) * 2, 264 + Math.floor(hash(i + 5) * 16) * 2, 3, 2);
      }
      x.fillStyle = '#40302b';
      for (let i = 0; i < W; i += 21) x.fillRect(i, 286, 11, 12);
      x.fillStyle = '#aeb6c4';
      x.fillRect(0, 284, W, 3);
      x.fillRect(0, 297, W, 3);
      x.fillStyle = '#c4862d';
      x.fillRect(0, 274, W, 4);

      // 7) Bahnsteigkante + gelb/weißer Leitstreifen + Bodenplatten
      x.fillStyle = '#dedad2';
      x.fillRect(0, 302, W, 12);
      x.fillStyle = '#686573';
      x.fillRect(0, 314, W, 4);
      x.fillStyle = '#fffaf0';
      x.fillRect(0, 320, W, 5);
      x.fillStyle = '#ffd54a';
      x.fillRect(0, 328, W, 10);
      x.fillStyle = '#d9a426';
      for (let i = 0; i < W; i += 8) x.fillRect(i, 328, 4, 10);

      g = x.createLinearGradient(0, 338, 0, H);
      g.addColorStop(0, '#727482');
      g.addColorStop(1, '#8c8f9c');
      x.fillStyle = g;
      x.fillRect(0, 338, W, H - 338);
      x.fillStyle = '#a3a6b3';
      x.fillRect(0, 392, W, 18);
      x.strokeStyle = 'rgba(29, 21, 41, 0.16)';
      x.lineWidth = 2;
      [368, 410, 456, 514].forEach((y) => G.line(x, 0, y, W, y));
      for (let k = -12; k <= 12; k++) G.line(x, 480 + k * 70, 338, 480 + k * 145, H);

      // Dachschatten & Sonnenflecken an den Bahnsteig-Enden
      x.fillStyle = 'rgba(28, 20, 42, 0.15)';
      x.fillRect(90, 338, W - 180, 96);
      x.fillStyle = 'rgba(255, 244, 204, 0.17)';
      x.fillRect(0, 338, 90, H - 338);
      x.fillRect(W - 90, 338, 90, H - 338);

      // 8) Warmes Holzdach (kein grünes Dach!)
      x.fillStyle = '#1d1529';
      x.fillRect(0, 0, W, 34);
      x.fillStyle = '#8f5938';
      x.fillRect(0, 0, W, 28);
      for (let py = 4; py < 26; py += 6) {
        x.fillStyle = py % 12 === 0 ? '#a86e47' : '#73442a';
        x.fillRect(0, py, W, 4);
      }
      for (let rx = 18; rx < W; rx += 64) {
        x.fillStyle = '#4d2b1d';
        x.fillRect(rx, 0, 8, 28);
      }
      x.fillStyle = '#2d303d';
      x.fillRect(0, 26, W, 6);

      // Bahnhofsschild "NEUKÖLLN"
      x.fillStyle = '#363b4a';
      x.fillRect(372, 32, 4, 16);
      x.fillRect(584, 32, 4, 16);
      x.fillStyle = '#1d1529';
      x.fillRect(310, 46, 340, 62);
      x.fillStyle = '#fff9f0';
      x.fillRect(314, 50, 332, 54);
      x.fillStyle = '#1e2c54';
      x.fillRect(318, 54, 324, 46);
      G.Pix.text(x, 'NEUKÖLLN', 480, 77, { scale: 5, color: '#fff9f0', align: 'center', baseline: 'middle' });

      // Blauer DB-Zugzielanzeiger
      x.fillStyle = '#363b4a';
      x.fillRect(396, 108, 4, 8);
      x.fillRect(560, 108, 4, 8);
      x.fillStyle = '#1d1529';
      x.fillRect(316, 114, 328, 38);
      x.fillStyle = '#2356db';
      x.fillRect(320, 118, 320, 30);
      x.fillStyle = '#122b70';
      x.fillRect(326, 124, 308, 18);

      // Rote Bahnsteigbänke
      for (const bx0 of [126, 822 - 110]) {
        x.fillStyle = '#1d1529';
        x.fillRect(bx0 - 2, 378, 114, 14);
        x.fillRect(bx0 - 2, 402, 114, 18);
        x.fillStyle = '#363b4a';
        x.fillRect(bx0 + 10, 418, 8, 34);
        x.fillRect(bx0 + 92, 418, 8, 34);
        x.fillStyle = '#c43b31';
        x.fillRect(bx0, 404, 110, 12);
        x.fillRect(bx0, 380, 110, 10);
        x.fillStyle = '#eb6759';
        x.fillRect(bx0, 404, 110, 3);
      }

      // Liniennetz-Säule mit Graffiti-Tags
      x.fillStyle = '#1d1529';
      x.fillRect(256, 354, 38, 98);
      x.fillStyle = '#4e5466';
      x.fillRect(258, 356, 34, 94);
      x.fillStyle = '#fff9f0';
      x.fillRect(262, 362, 26, 36);
      x.fillStyle = '#2d6cdf';
      x.fillRect(266, 368, 18, 4);
      x.fillStyle = '#e5413b';
      x.fillRect(266, 378, 18, 4);
      x.fillStyle = '#ff5ca8';
      x.fillRect(262, 412, 14, 8);
      x.fillStyle = '#ffd54a';
      x.fillRect(272, 426, 14, 8);

      // Oranger Mülleimer bei G.BIN_X
      x.fillStyle = '#1d1529';
      x.fillRect(G.BIN_X - 18, 402, 36, 50);
      x.fillStyle = '#e67e22';
      x.fillRect(G.BIN_X - 16, 404, 32, 46);
      x.fillStyle = '#ffa640';
      x.fillRect(G.BIN_X - 16, 404, 32, 6);
      x.fillStyle = '#1d1529';
      x.fillRect(G.BIN_X - 8, 414, 16, 5);

      // Info-Ruf-Säule
      x.fillStyle = '#1d1529';
      x.fillRect(626, 344, 28, 108);
      x.fillStyle = '#2857a3';
      x.fillRect(628, 346, 24, 104);
      x.fillStyle = '#fff9f0';
      x.fillRect(632, 354, 16, 12);
      x.fillStyle = '#e5413b';
      x.fillRect(636, 374, 8, 10);

      // Rolltreppe & Treppe bei G.ESCALATOR_X
      const ex = G.ESCALATOR_X - 54;
      x.fillStyle = '#1d1529';
      x.fillRect(ex - 2, 356, 108, 96);
      x.fillStyle = '#474c5c';
      x.fillRect(ex, 358, 104, 92);
      for (let sy = 368; sy < 448; sy += 8) {
        x.fillStyle = sy % 16 === 0 ? '#778094' : '#2c303d';
        x.fillRect(ex + 6, sy, 92, 6);
      }
      x.fillStyle = 'rgba(140, 206, 245, 0.42)';
      x.fillRect(ex, 344, 104, 16);
      x.fillStyle = '#ccd5e3';
      x.fillRect(ex - 2, 342, 108, 4);
      x.fillStyle = '#1d1529';
      x.fillRect(ex - 16, 418, 10, 34);
      x.fillStyle = '#e5413b';
      x.fillRect(ex - 14, 420, 6, 30);
      x.fillStyle = '#fff9f0';
      x.fillRect(ex - 14, 428, 6, 6);
      x.fillRect(ex - 14, 440, 6, 6);

      return c;
    }

    /** Alles vor dem Zug (Gusseisen-Pfeiler mit Konsolen, Uhr, Entwerter) */
    renderFg() {
      const [c, x] = this.newCanvas();
      for (const px0 of [68, 868]) {
        x.fillStyle = '#1d1529';
        x.fillRect(px0 - 2, 28, 26, 424);
        x.fillStyle = '#363b4a';
        x.fillRect(px0, 30, 22, 422);
        x.fillStyle = '#586075';
        x.fillRect(px0 + 4, 30, 5, 422);
        // Kapitell + Schmuckkonsolen
        x.fillStyle = '#1d1529';
        x.fillRect(px0 - 16, 30, 54, 12);
        x.fillStyle = '#363b4a';
        x.fillRect(px0 - 14, 32, 50, 8);
        x.fillStyle = '#586075';
        x.fillRect(px0 - 12, 42, 12, 10);
        x.fillRect(px0 + 22, 42, 12, 10);
        x.fillStyle = '#1d1529';
        x.fillRect(px0 - 8, 438, 38, 14);
        x.fillStyle = '#2a2e3b';
        x.fillRect(px0 - 6, 440, 34, 12);
      }

      x.fillStyle = '#1d1529';
      x.fillRect(860, 298, 38, 50);
      x.fillStyle = '#c43b31';
      x.fillRect(862, 300, 34, 46);
      x.fillStyle = '#1d1529';
      x.fillRect(870, 312, 18, 6);
      x.fillStyle = '#ffd54a';
      x.fillRect(870, 326, 18, 8);

      x.fillStyle = '#1d1529';
      G.circle(x, 79, 140, 28);
      x.fillStyle = '#363b4a';
      G.circle(x, 79, 140, 25);
      x.fillStyle = '#fff9f0';
      G.circle(x, 79, 140, 21);
      return c;
    }

    drawTrainFlicker(ctx, t) {
      if (this.trains.state !== 'passing') return;
      if (Math.sin(t * 50 + this.trains.x * 0.08) <= 0) return;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 242, 180, 0.14)';
      ctx.fillRect(0, 302, G.W, 24);
      ctx.restore();
    }

    drawClockHands(ctx, t) {
      const cx = 79, cy = 140;
      const minutes = 17 * 60 + 42 + t / 6;
      const hA = (((minutes / 60) % 12) / 12) * Math.PI * 2 - Math.PI / 2;
      const mA = ((minutes % 60) / 60) * Math.PI * 2 - Math.PI / 2;
      const sA = ((Math.floor(t) % 60) / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.strokeStyle = '#1d1529';
      ctx.lineCap = 'square';
      ctx.lineWidth = 4;
      G.line(ctx, cx, cy, cx + Math.cos(hA) * 10, cy + Math.sin(hA) * 10);
      ctx.lineWidth = 2.5;
      G.line(ctx, cx, cy, cx + Math.cos(mA) * 16, cy + Math.sin(mA) * 16);
      ctx.strokeStyle = '#d63031';
      ctx.lineWidth = 2;
      G.line(ctx, cx, cy, cx + Math.cos(sA) * 18, cy + Math.sin(sA) * 18);
      ctx.restore();
    }

    drawZone(ctx, state, t) {
      const { x, r } = G.ZONE, y = G.FLOOR_Y;
      const blink = Math.floor(t * 8) % 2;
      const col = state === 'train' ? '#5fb4ff'
        : state === 'ending' ? (blink ? '#5fb4ff' : '#ffd54a')
          : state === 'sniff' ? (blink ? '#ff8a3d' : '#ff4d4d')
            : state === 'near' ? '#ff4d4d' : '#6cc04a';
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = col;
      G.ellipse(ctx, x, y, r, 26);
      ctx.globalAlpha = state === 'near' ? 0.6 + 0.4 * blink : 0.75;
      ctx.fillStyle = col;
      const n = 28;
      for (let i = 0; i < n; i++) {
        if (i % 2) continue;
        const a = (i / n) * Math.PI * 2 + t * 0.4;
        ctx.fillRect(Math.round(x + Math.cos(a) * r - 4), Math.round(y + Math.sin(a) * 26 - 2), 8, 4);
      }
      ctx.restore();
    }

    drawSmell(ctx, R, smell, t) {
      const x = G.ZONE.x, y = G.FLOOR_Y, ry = 30;
      ctx.save();
      ctx.globalAlpha = Math.min(0.25, smell * 0.35);
      ctx.fillStyle = '#8fbf3a';
      G.ellipse(ctx, x, y, R, ry);
      ctx.globalAlpha = Math.min(0.7, 0.25 + smell);
      ctx.fillStyle = '#7fae2e';
      const n = Math.max(16, Math.round(R / 9));
      for (let i = 0; i < n; i++) {
        if (i % 3) continue;
        const a = (i / n) * Math.PI * 2 - t * 0.3;
        ctx.fillRect(Math.round(x + Math.cos(a) * R - 3), Math.round(y + Math.sin(a) * ry - 3), 6, 6);
      }
      ctx.restore();
    }

    drawDisplayText(ctx, t) {
      const tr = this.trains;
      const x = 326, y = 124, w = 308, h = 18;
      let msg, color = '#fff9f0';
      if (tr.state === 'announce') {
        msg = Math.floor(t * 4) % 2 ? 'VORSICHT! ZUGDURCHFAHRT!' : tr.lineLabel;
        color = '#ff7254';
      } else if (tr.state === 'passing') {
        msg = '>>> ZUGDURCHFAHRT >>>';
        color = '#ffd54a';
      } else {
        const s = Math.max(0, Math.ceil(tr.eta));
        msg = 'S41 RING  ·  IN ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      if (msg) G.Pix.text(ctx, msg, x + w / 2, y + h / 2, { scale: 2, color, align: 'center', baseline: 'middle' });
      ctx.restore();
    }
  }

  G.Station = Station;
})();
