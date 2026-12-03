/* Bahnsteig S-Bahnhof Neukölln (Seitenansicht): Hintergrund, Vordergrund, durchfahrende Züge,
 * Hörweite-Kreis, LED-Zugzielanzeiger. Alles in der Pixel-Welt, Text in der UI-Ebene. */
(function () {
  'use strict';
  const G = window.G;

  G.FLOOR_Y = 452;               // Fußlinie der Figuren
  G.ZONE = { x: 480, r: 165 };   // Hörweite um die Spielerin

  const hash = (i) => {
    const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  /* ---------- Reaktions-Gesichter (statt Emojis) ---------- */
  G.drawFace = function (ctx, kind, x, y, r) {
    ctx.save();
    ctx.fillStyle = '#1b1b1b';
    G.circle(ctx, x, y, r + 3);
    ctx.fillStyle = kind === 'sick' ? '#8fd16a' : kind === 'angry' ? '#ff7a5c' : '#ffd23f';
    G.circle(ctx, x, y, r);
    ctx.fillStyle = '#1b1b1b';
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    if (kind === 'sick') {
      G.line(ctx, x - 9, y - 6, x - 3, y - 3);
      G.line(ctx, x + 9, y - 6, x + 3, y - 3);
      ctx.beginPath();
      ctx.moveTo(x - 9, y + 7);
      ctx.lineTo(x - 4, y + 4);
      ctx.lineTo(x, y + 8);
      ctx.lineTo(x + 4, y + 4);
      ctx.lineTo(x + 9, y + 7);
      ctx.stroke();
    } else if (kind === 'laugh') {
      ctx.beginPath();
      ctx.arc(x - 6, y - 2, 4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 6, y - 2, 4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y + 3, 8, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'angry') {
      G.line(ctx, x - 10, y - 9, x - 3, y - 5);
      G.line(ctx, x + 10, y - 9, x + 3, y - 5);
      G.circle(ctx, x - 6, y - 1, 2.5);
      G.circle(ctx, x + 6, y - 1, 2.5);
      G.line(ctx, x - 6, y + 9, x + 6, y + 9);
    } else {
      ctx.fillStyle = '#ffffff';
      G.circle(ctx, x - 6, y - 4, 4.5);
      G.circle(ctx, x + 6, y - 4, 4.5);
      ctx.fillStyle = '#1b1b1b';
      G.circle(ctx, x - 6, y - 4, 2);
      G.circle(ctx, x + 6, y - 4, 2);
      G.ellipse(ctx, x, y + 8, 4, 5);
    }
    ctx.restore();
  };

  /* =================== Züge =================== */
  const CAR_W = 360, TRAIN_TOP = 168, TRAIN_BOT = 296;

  class Trains {
    constructor() {
      this.reset();
    }

    reset() {
      this.state = 'idle'; // idle | announce | passing
      this.timer = G.rand(6, 8);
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

    /** Übertönt ein Zug gerade alles? (inkl. kurzem Nachhall → faire Reaktionszeit) */
    get covering() {
      return this.state === 'passing' || this.echo > 0;
    }

    /** Sekunden bis zur nächsten Durchfahrt (für die Anzeige) */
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
      for (let i = 0; i < this.cars; i++) {
        const lead = this.dir > 0 ? i === this.cars - 1 : i === 0;
        const tail = this.dir > 0 ? i === 0 : i === this.cars - 1;
        this.drawCar(ctx, Math.round(this.x + i * CAR_W), lead, tail);
      }
    }

    drawCar(ctx, x, lead, tail) {
      const w = CAR_W - 6, top = TRAIN_TOP, bot = TRAIN_BOT;
      if (x > G.W || x + w < 0) return;
      // Dach
      ctx.fillStyle = '#5b5f66';
      G.roundRect(ctx, x + 4, top - 6, w - 8, 16, 6);
      ctx.fill();
      // Oberteil ocker, Unterteil rot
      ctx.fillStyle = '#d9a521';
      ctx.fillRect(x, top + 4, w, 54);
      ctx.fillStyle = '#a8202a';
      ctx.fillRect(x, top + 58, w, 58);
      ctx.fillStyle = '#7d1720';
      ctx.fillRect(x, top + 112, w, 6);
      // Fenster
      ctx.fillStyle = '#2b3440';
      for (let k = 0; k < 4; k++) {
        const wx = x + 22 + k * 86;
        ctx.fillRect(wx, top + 16, 54, 34);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(wx + 4, top + 18, 10, 30);
        ctx.fillStyle = '#2b3440';
      }
      // Türen
      for (const dx of [96, 264]) {
        ctx.fillStyle = '#8f1b24';
        ctx.fillRect(x + dx - 4, top + 12, 40, 106);
        ctx.fillStyle = '#2b3440';
        ctx.fillRect(x + dx, top + 18, 14, 40);
        ctx.fillRect(x + dx + 18, top + 18, 14, 40);
      }
      // Fahrgestell + Räder
      ctx.fillStyle = '#1b1b1b';
      ctx.fillRect(x + 8, bot - 6, w - 16, 10);
      ctx.fillStyle = '#3a3a3a';
      for (const dx of [40, 76, w - 76, w - 40]) G.circle(ctx, x + dx, bot + 2, 10);
      // Front / Heck
      const noseX = this.dir > 0 ? x + w - 18 : x;
      if (lead || tail) {
        ctx.fillStyle = '#d9a521';
        ctx.fillRect(noseX, top + 4, 18, 54);
        ctx.fillStyle = '#2b3440';
        ctx.fillRect(noseX + 2, top + 14, 14, 30);
        ctx.fillStyle = lead ? '#fff6b0' : '#ff3b3b';
        ctx.fillRect(noseX + (this.dir > 0 ? 8 : 2), top + 90, 8, 8);
      }
    }
  }

  /* =================== Bahnhof =================== */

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
      c.width = G.W / G.PIX;
      c.height = G.H / G.PIX;
      const x = c.getContext('2d');
      x.scale(1 / G.PIX, 1 / G.PIX);
      return [c, x];
    }

    /** Alles hinter dem Zug */
    renderBg() {
      const [c, x] = this.newCanvas();
      const W = G.W, H = G.H;

      // Himmel
      let g = x.createLinearGradient(0, 0, 0, 262);
      g.addColorStop(0, '#8ec5ee');
      g.addColorStop(1, '#def0fa');
      x.fillStyle = g;
      x.fillRect(0, 0, W, 262);
      x.fillStyle = 'rgba(255,255,255,0.9)';
      [[150, 70, 46], [420, 52, 34], [690, 82, 52], [880, 48, 30]].forEach((cl) => {
        G.ellipse(x, cl[0], cl[1], cl[2], 10);
        G.ellipse(x, cl[0] + cl[2] * 0.5, cl[1] - 6, cl[2] * 0.6, 9);
      });

      // ferne Skyline + Fernsehturm
      x.fillStyle = '#b2c3d3';
      for (let i = 0; i < 24; i++) {
        const h = 30 + hash(i) * 50;
        x.fillRect(i * 42, 262 - 90 - h, 40, h + 90);
      }
      const tx = 770;
      x.fillStyle = '#9aa6b2';
      x.fillRect(tx - 5, 70, 10, 120);
      x.fillStyle = '#b9c2cc';
      G.circle(x, tx, 92, 15);
      x.fillStyle = '#d64545';
      x.fillRect(tx - 2, 30, 4, 48);
      x.fillStyle = '#ffffff';
      x.fillRect(tx - 2, 40, 4, 6);
      x.fillRect(tx - 2, 54, 4, 6);

      // Neuköllner Altbauten
      const FACADES = ['#e8c9a0', '#d98e6b', '#f0e0b0', '#b5c7a3', '#e3a6a1', '#c9b7d9', '#efe6da'];
      let bx = -20;
      for (let i = 0; bx < W; i++) {
        const bw = 110 + Math.floor(hash(i + 40) * 40);
        const h = 100 + hash(i + 7) * 60;
        const top = 262 - h;
        const col = FACADES[Math.floor(hash(i + 3) * FACADES.length)];
        x.fillStyle = col;
        x.fillRect(bx, top, bw - 4, h);
        x.fillStyle = G.mixColor(col, '#000000', 0.25);
        x.fillRect(bx - 3, top - 8, bw + 2, 10);
        x.fillStyle = 'rgba(60,80,110,0.75)';
        for (let r = 0; r < 4; r++) {
          for (let k = 0; k * 27 + 30 < bw; k++) x.fillRect(bx + 12 + k * 27, top + 14 + r * 28, 13, 18);
        }
        bx += bw;
      }

      // Graffiti-Mauer
      x.fillStyle = '#8f9396';
      x.fillRect(0, 212, W, 50);
      x.fillStyle = '#7d8184';
      for (let i = 0; i < W; i += 96) x.fillRect(i, 212, 3, 50);
      x.fillStyle = '#6f7376';
      x.fillRect(0, 208, W, 6);
      const TAGS = ['NK44', 'KIEZ', 'BLN', 'SPÄTI', 'WOW', '12045', 'LOVE', 'S41'];
      const GC = ['#ff4fa3', '#2ec4b6', '#ffbf00', '#7b2ff7', '#ff5d3a', '#3a86ff'];
      for (let i = 0; i < 6; i++) {
        const gx = 40 + i * 160 + hash(i + 9) * 30;
        x.fillStyle = GC[i % GC.length];
        G.ellipse(x, gx + 50, 238, 58, 14, -0.05);
        const word = TAGS[Math.floor(hash(i + 21) * TAGS.length)];
        // Skala 3 = genau 1 Welt-Pixel pro Schriftpixel
        G.Pix.text(x, word, gx + 50, 238, {
          scale: 3, color: GC[(i + 2) % GC.length], outline: '#1b1b1b', align: 'center', baseline: 'middle',
        });
      }

      // Gleisbett (fernes Gleis, auf dem die Züge durchfahren)
      x.fillStyle = '#7a7067';
      x.fillRect(0, 262, W, 40);
      x.fillStyle = '#4e3b2c';
      for (let i = 0; i < W; i += 24) x.fillRect(i, 286, 12, 10);
      x.fillStyle = '#b8bcc0';
      x.fillRect(0, 284, W, 3);
      x.fillRect(0, 296, W, 3);

      // Bahnsteigkante + Sicherheitslinie
      x.fillStyle = '#d8d8d2';
      x.fillRect(0, 300, W, 14);
      x.fillStyle = '#6f6f6a';
      x.fillRect(0, 314, W, 4);
      x.fillStyle = '#ffffff';
      x.fillRect(0, 322, W, 5);
      x.fillStyle = '#c9c9c3';
      x.fillRect(0, 331, W, 12);
      x.fillStyle = '#b5b5ae';
      for (let i = 0; i < W; i += 9) x.fillRect(i, 331, 4, 12);

      // Bahnsteigboden
      g = x.createLinearGradient(0, 343, 0, H);
      g.addColorStop(0, '#a9a9a3');
      g.addColorStop(1, '#bdbdb6');
      x.fillStyle = g;
      x.fillRect(0, 343, W, H - 343);
      x.strokeStyle = 'rgba(0,0,0,0.12)';
      x.lineWidth = 3;
      [372, 410, 460, 520].forEach((y) => G.line(x, 0, y, W, y));
      for (let k = -12; k <= 12; k++) G.line(x, 480 + k * 70, 343, 480 + k * 150, H);

      // Dach + Bahnhofsschild
      x.fillStyle = '#2f5b45';
      x.fillRect(0, 0, W, 26);
      x.fillStyle = '#244a37';
      x.fillRect(0, 26, W, 6);
      x.fillStyle = '#3d7058';
      for (let i = 12; i < W; i += 36) x.fillRect(i, 9, 6, 6);
      x.fillStyle = '#3a3a3a';
      x.fillRect(372, 32, 4, 18);
      x.fillRect(584, 32, 4, 18);
      x.fillStyle = '#1b1b1b';
      x.fillRect(309, 47, 342, 66);
      x.fillStyle = '#f4f4f0';
      x.fillRect(315, 53, 330, 54);
      G.Pix.text(x, 'NEUKÖLLN', 480, 80, { scale: 6, color: '#1b2a4a', align: 'center', baseline: 'middle' });
      // LED-Anzeiger (Gehäuse), hängt am Schild
      x.fillStyle = '#3a3a3a';
      x.fillRect(396, 113, 4, 9);
      x.fillRect(560, 113, 4, 9);
      x.fillStyle = '#4a4f55';
      x.fillRect(318, 120, 324, 39);
      x.fillStyle = '#111111';
      x.fillRect(324, 126, 312, 27);

      // Bänke
      for (const bx0 of [150, 690]) {
        x.fillStyle = '#3a3f45';
        x.fillRect(bx0 + 10, 418, 8, 34);
        x.fillRect(bx0 + 102, 418, 8, 34);
        x.fillStyle = '#c0392b';
        x.fillRect(bx0, 404, 120, 12);
        x.fillRect(bx0, 380, 120, 10);
        x.fillStyle = '#922b21';
        x.fillRect(bx0, 414, 120, 4);
      }
      // Mülleimer
      x.fillStyle = '#e67e22';
      x.fillRect(318, 404, 34, 48);
      x.fillStyle = '#ca6a14';
      x.fillRect(318, 404, 34, 6);
      x.fillStyle = '#1b1b1b';
      x.fillRect(326, 414, 18, 4);

      return c;
    }

    /** Alles vor dem Zug (Pfeiler, Uhr, Entwerter) */
    renderFg() {
      const [c, x] = this.newCanvas();
      for (const px of [70, 868]) {
        x.fillStyle = '#2f5b45';
        x.fillRect(px, 30, 22, 422);
        x.fillStyle = '#3d7058';
        x.fillRect(px + 3, 30, 5, 422);
        x.fillStyle = '#244a37';
        x.fillRect(px - 6, 440, 34, 12);
      }
      // Entwerter am rechten Pfeiler
      x.fillStyle = '#c0392b';
      x.fillRect(862, 300, 34, 46);
      x.fillStyle = '#1b1b1b';
      x.fillRect(870, 312, 18, 6);
      x.fillStyle = '#f2c14e';
      x.fillRect(870, 326, 18, 8);
      // Uhr am linken Pfeiler
      x.fillStyle = '#1b1b1b';
      G.circle(x, 81, 140, 30);
      x.fillStyle = '#ffffff';
      G.circle(x, 81, 140, 25);
      return c;
    }

    drawClockHands(ctx, t) {
      const cx = 81, cy = 140;
      const minutes = 17 * 60 + 42 + t / 6;
      const hA = (((minutes / 60) % 12) / 12) * Math.PI * 2 - Math.PI / 2;
      const mA = ((minutes % 60) / 60) * Math.PI * 2 - Math.PI / 2;
      const sA = ((Math.floor(t) % 60) / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.strokeStyle = '#1b1b1b';
      ctx.lineCap = 'square';
      ctx.lineWidth = 5;
      G.line(ctx, cx, cy, cx + Math.cos(hA) * 12, cy + Math.sin(hA) * 12);
      ctx.lineWidth = 3;
      G.line(ctx, cx, cy, cx + Math.cos(mA) * 19, cy + Math.sin(mA) * 19);
      ctx.strokeStyle = '#d63031';
      ctx.lineWidth = 2;
      G.line(ctx, cx, cy, cx + Math.cos(sA) * 21, cy + Math.sin(sA) * 21);
      ctx.restore();
    }

    /** Hörweite auf dem Boden: grün = frei, rot = jemand nah, blau = Zug übertönt */
    drawZone(ctx, state, t) {
      const { x, r } = G.ZONE, y = G.FLOOR_Y;
      const blink = Math.floor(t * 8) % 2;
      const col = state === 'train' ? '#5fb4ff'
        : state === 'ending' ? (blink ? '#5fb4ff' : '#ffd23f')
          : state === 'sniff' ? (blink ? '#ff8a3d' : '#ff4d4d')
            : state === 'near' ? '#ff4d4d' : '#6cc04a';
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = col;
      G.ellipse(ctx, x, y, r, 26);
      ctx.globalAlpha = state === 'near' ? 0.6 + 0.4 * blink : 0.75;
      ctx.fillStyle = col;
      const n = 28;
      for (let i = 0; i < n; i += 1) {
        if (i % 2) continue;
        const a = (i / n) * Math.PI * 2 + t * 0.4;
        ctx.fillRect(Math.round(x + Math.cos(a) * r - 4), Math.round(y + Math.sin(a) * 26 - 2), 9, 4);
      }
      ctx.restore();
    }

    /** Duftwolke am Boden: so weit riecht man's grad (Schleicha weit, lauter Schas kurz) */
    drawSmell(ctx, R, smell, t) {
      const x = G.ZONE.x, y = G.FLOOR_Y, ry = 30;
      ctx.save();
      ctx.globalAlpha = Math.min(0.25, smell * 0.35);
      ctx.fillStyle = '#8fbf3a';
      G.ellipse(ctx, x, y, R, ry);
      ctx.globalAlpha = Math.min(0.7, 0.25 + smell);
      ctx.fillStyle = '#7fae2e';
      const n = Math.max(16, Math.round(R / 9));
      for (let i = 0; i < n; i += 1) {
        if (i % 3) continue;
        const a = (i / n) * Math.PI * 2 - t * 0.3;
        ctx.fillRect(Math.round(x + Math.cos(a) * R - 3), Math.round(y + Math.sin(a) * ry - 3), 6, 6);
      }
      ctx.restore();
    }

    /** Zugzielanzeiger-Text (UI-Ebene) */
    drawDisplayText(ctx, t) {
      const tr = this.trains;
      const x = 324, y = 126, w = 312, h = 27;
      let msg, color = '#ffae2b';
      if (tr.state === 'announce') {
        msg = Math.floor(t * 4) % 2 ? 'VORSICHT! ZUGDURCHFAHRT!' : '';
        color = '#ff5c3a';
      } else if (tr.state === 'passing') {
        msg = '>>> ZUGDURCHFAHRT >>>';
      } else {
        const s = Math.max(0, Math.ceil(tr.eta));
        msg = 'DURCHFAHRT IN ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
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
