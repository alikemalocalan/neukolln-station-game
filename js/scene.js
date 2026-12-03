/* S-Bahnhof Neukölln (3/4-Draufsicht): Mittelbahnsteig mit zwei Gleisen, Holzdach,
 * Gusseisen-Pfeilern, Rolltreppe, blauen DB-Anzeigern, Uhr, Props und Zügen. */
(function () {
  'use strict';
  const G = window.G;

  G.PLATFORM = { top: 174, bot: 426, walkTop: 204, walkBot: 408 };
  G.ZONE = { x: 480, y: 318, r: 108 }; // 2D-Hörweite um die Spielerin
  G.ESCALATOR = {
    x: 480, y: 202, w: 112, h: 48,
    leftExit: { x: 398, y: 214 },
    rightExit: { x: 562, y: 214 },
  };
  G.BINS = [{ x: 296, y: 224 }, { x: 664, y: 396 }];
  G.BENCHES = [{ x: 200, y: 224 }, { x: 760, y: 224 }];

  const hash = (i) => {
    const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  /* ---------- Reaktions-Gesichter über Köpfen (klein & knackig) ---------- */
  G.drawFace = function (ctx, kind, x, y, r) {
    ctx.save();
    ctx.fillStyle = '#18141c';
    G.circle(ctx, x, y, r + 2);
    ctx.fillStyle = kind === 'sick' ? '#8fd16a' : kind === 'angry' ? '#ff7a5c' : '#ffd23f';
    G.circle(ctx, x, y, r);
    ctx.fillStyle = '#18141c';
    ctx.strokeStyle = '#18141c';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    if (kind === 'sick') {
      G.line(ctx, x - 6, y - 4, x - 2, y - 2);
      G.line(ctx, x + 6, y - 4, x + 2, y - 2);
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 4);
      ctx.lineTo(x - 2, y + 2);
      ctx.lineTo(x, y + 5);
      ctx.lineTo(x + 2, y + 2);
      ctx.lineTo(x + 6, y + 4);
      ctx.stroke();
    } else if (kind === 'laugh') {
      ctx.beginPath();
      ctx.arc(x - 4, y - 1, 3, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 4, y - 1, 3, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y + 2, 5, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'angry') {
      G.line(ctx, x - 7, y - 6, x - 2, y - 3);
      G.line(ctx, x + 7, y - 6, x + 2, y - 3);
      G.circle(ctx, x - 4, y - 1, 2);
      G.circle(ctx, x + 4, y - 1, 2);
      G.line(ctx, x - 4, y + 6, x + 4, y + 6);
    } else {
      ctx.fillStyle = '#ffffff';
      G.circle(ctx, x - 4, y - 3, 3);
      G.circle(ctx, x + 4, y - 3, 3);
      ctx.fillStyle = '#18141c';
      G.circle(ctx, x - 4, y - 3, 1.5);
      G.circle(ctx, x + 4, y - 3, 1.5);
      G.ellipse(ctx, x, y + 5, 3, 3.5);
    }
    ctx.restore();
  };

  /* =================== Züge auf zwei Gleisen =================== */
  const CAR_W = 360;
  const TRACK_LINES = {
    1: ['S41 RING >', 'S42 RING >'],
    2: ['S47 SPINDLER.', 'S46 WUSTERH.', 'S45 SÜDKREUZ'],
  };

  class Trains {
    constructor() {
      this.reset();
    }

    reset() {
      this.state = 'idle'; // idle | announce | passing
      this.timer = G.rand(6, 8);
      this.track = 1; // 1 = oben (S41/S42), 2 = unten (S45/S46/S47)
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

    /** Übertönt ein Zug gerade alles? (inkl. kurzem Nachhall) */
    get covering() {
      return this.state === 'passing' || this.echo > 0;
    }

    /** Sekunden bis zur nächsten Durchfahrt */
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
        this.track = Math.random() < 0.5 ? 1 : 2;
        this.lineLabel = G.pick(TRACK_LINES[this.track]);
        if (!quiet) G.Audio.chime();
      } else if (this.state === 'announce' && this.timer <= 0) {
        this.state = 'passing';
        this.cars = level >= 7 ? 2 : level >= 4 ? 3 : 4;
        this.speed = 640 + Math.min(level, 10) * 30;
        this.dir = this.track === 1
          ? (this.lineLabel.startsWith('S41') ? 1 : -1)
          : (Math.random() < 0.5 ? 1 : -1);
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

    drawTrack(ctx, trackNum) {
      if (this.state !== 'passing' || this.track !== trackNum) return;
      const top = trackNum === 1 ? 58 : 440;
      for (let i = 0; i < this.cars; i++) {
        const lead = this.dir > 0 ? i === this.cars - 1 : i === 0;
        const tail = this.dir > 0 ? i === 0 : i === this.cars - 1;
        this.drawCar(ctx, Math.round(this.x + i * CAR_W), top, lead, tail);
      }
    }

    drawCar(ctx, x, top, lead, tail) {
      const w = CAR_W - 6;
      if (x > G.W || x + w < 0) return;

      // Schatten auf dem Gleisbett
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(x + 2, top + 76, w - 4, 12);

      // Dach (3/4-Draufsicht: leicht schräg sichtbar)
      ctx.fillStyle = '#474c54';
      ctx.fillRect(x + 4, top, w - 8, 22);
      ctx.fillStyle = '#5e646e';
      ctx.fillRect(x + 8, top + 2, w - 16, 14);
      ctx.fillStyle = '#33373e';
      for (let vx = 30; vx < w - 30; vx += 64) ctx.fillRect(x + vx, top + 6, 28, 6);

      // Seitenwand oben (Ocker) & unten (Rot)
      ctx.fillStyle = '#e5b83b';
      ctx.fillRect(x, top + 20, w, 30);
      ctx.fillStyle = '#d9a521';
      ctx.fillRect(x, top + 24, w, 26);
      ctx.fillStyle = '#b82530';
      ctx.fillRect(x, top + 50, w, 28);
      ctx.fillStyle = '#871821';
      ctx.fillRect(x, top + 74, w, 6);

      // Fenster mit Passagier-Silhouetten
      for (let k = 0; k < 4; k++) {
        const wx = x + 22 + k * 84;
        ctx.fillStyle = '#18141c';
        ctx.fillRect(wx - 2, top + 24, 54, 24);
        ctx.fillStyle = '#2d3a4a';
        ctx.fillRect(wx, top + 26, 50, 20);
        // Fahrgast-Silhouetten im Fenster
        ctx.fillStyle = '#1c2430';
        ctx.fillRect(wx + 10, top + 34, 10, 12);
        ctx.fillRect(wx + 12, top + 28, 6, 6);
        if (k % 2 === 0) {
          ctx.fillRect(wx + 32, top + 35, 10, 11);
          ctx.fillRect(wx + 34, top + 29, 6, 6);
        }
        // Glanzstreifen
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(wx + 2, top + 26, 6, 20);
      }

      // Doppeltüren
      for (const dx of [104, 260]) {
        ctx.fillStyle = '#18141c';
        ctx.fillRect(x + dx - 2, top + 22, 38, 56);
        ctx.fillStyle = '#991e27';
        ctx.fillRect(x + dx, top + 24, 34, 52);
        ctx.fillStyle = '#2d3a4a';
        ctx.fillRect(x + dx + 2, top + 28, 12, 24);
        ctx.fillRect(x + dx + 20, top + 28, 12, 24);
      }

      // Front / Heck
      const noseX = this.dir > 0 ? x + w - 18 : x;
      if (lead || tail) {
        ctx.fillStyle = '#18141c';
        ctx.fillRect(noseX, top + 20, 18, 58);
        ctx.fillStyle = '#d9a521';
        ctx.fillRect(noseX + 2, top + 22, 14, 28);
        ctx.fillStyle = '#2d3a4a';
        ctx.fillRect(noseX + 4, top + 26, 10, 18);
        ctx.fillStyle = '#a8202a';
        ctx.fillRect(noseX + 2, top + 50, 14, 24);
        ctx.fillStyle = lead ? '#fff6b0' : '#ff3b3b';
        ctx.fillRect(noseX + (this.dir > 0 ? 8 : 2), top + 64, 6, 6);
      }
    }
  }

  /* =================== Bahnhof Neukölln (3/4-Draufsicht) =================== */
  class Station {
    constructor() {
      this.trains = new Trains();
      this.bg = this.renderBg();
      this.canopy = this.renderCanopy();
      this.props = this.buildProps();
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

    /** Gleisbett mit Schotter, Schwellen, Schienen und Stromschiene */
    drawRails(x, yTop, h) {
      x.fillStyle = '#5c554f';
      x.fillRect(0, yTop, G.W, h);
      // Schotter-Textur
      for (let i = 0; i < 420; i++) {
        const sx = Math.floor(hash(i + yTop) * G.W / 2) * 2;
        const sy = yTop + Math.floor(hash(i * 3 + yTop) * (h / 2)) * 2;
        x.fillStyle = i % 3 === 0 ? '#736b63' : i % 3 === 1 ? '#47413c' : '#665e57';
        x.fillRect(sx, sy, 4, 2);
      }
      // Schwellen
      const sy0 = yTop + 14;
      for (let px = 4; px < G.W; px += 22) {
        x.fillStyle = '#3d2e23';
        x.fillRect(px, sy0, 10, h - 24);
        x.fillStyle = '#544032';
        x.fillRect(px + 2, sy0 + 2, 6, h - 28);
      }
      // Schienen
      const r1 = yTop + Math.round(h * 0.28);
      const r2 = yTop + Math.round(h * 0.72);
      for (const ry of [r1, r2]) {
        x.fillStyle = '#2c2d33';
        x.fillRect(0, ry + 2, G.W, 2);
        x.fillStyle = '#aeb6bf';
        x.fillRect(0, ry, G.W, 2);
      }
      // Stromschiene (ocker/gelb)
      x.fillStyle = '#b57b24';
      x.fillRect(0, yTop + 6, G.W, 4);
    }

    /** Boden & Bahnsteigkanten & Hintergrund (hinter Zügen und Figuren) */
    renderBg() {
      const [c, x] = this.newCanvas();
      const W = G.W;

      // 1) Hintergrund-Streifen (y = 0..64): Himmel, Altbauten, Bäume, Graffiti-Mauer
      x.fillStyle = '#92c5eb';
      x.fillRect(0, 0, W, 32);
      const FACADES = ['#e0be96', '#d48a6a', '#ebd9a7', '#b5c7a3', '#d99e9a', '#c4b3d4'];
      let bx = -10;
      for (let i = 0; bx < W; i++) {
        const bw = 96 + Math.floor(hash(i + 40) * 44);
        const col = FACADES[i % FACADES.length];
        x.fillStyle = col;
        x.fillRect(bx, 4, bw - 4, 34);
        x.fillStyle = G.mixColor(col, '#18141c', 0.35);
        x.fillRect(bx - 2, 0, bw, 6);
        x.fillStyle = '#485b73';
        for (let k = 0; k * 24 + 22 < bw; k++) x.fillRect(bx + 10 + k * 24, 12, 10, 12);
        bx += bw;
      }
      // Fernsehturm-Spitze
      x.fillStyle = '#9aa6b2';
      x.fillRect(808, 0, 6, 30);
      x.fillStyle = '#c8d1da';
      G.circle(x, 811, 14, 7);

      // Graffiti-Mauer entlang der Böschung
      x.fillStyle = '#7f8387';
      x.fillRect(0, 26, W, 38);
      x.fillStyle = '#676b6f';
      x.fillRect(0, 24, W, 4);
      const TAGS = ['NK44', 'KIEZ', 'SPÄTI', '12045', 'S41', 'BLN'];
      const GC = ['#ff4fa3', '#2ec4b6', '#ffbf00', '#9b5de5', '#ff6b4a', '#3a86ff'];
      for (let i = 0; i < 6; i++) {
        const gx = 88 + i * 158;
        x.fillStyle = GC[i % GC.length];
        G.ellipse(x, gx, 46, 40, 10, -0.04);
        G.Pix.text(x, TAGS[i], gx, 46, {
          scale: 2, color: '#ffffff', outline: '#18141c', align: 'center', baseline: 'middle',
        });
      }
      // Pixel-Laubbäume zwischen den Graffiti-Tags (4-stufige Grüntöne)
      const drawBush = (bx, by, w) => {
        const cols = ['#18141c', '#2a5932', '#3f8541', '#65b352', '#8fd669'];
        x.fillStyle = cols[0];
        x.fillRect(bx - w / 2 - 2, by - 14, w + 4, 24);
        x.fillRect(bx - w / 2 + 4, by - 20, w - 8, 8);
        x.fillStyle = cols[1];
        x.fillRect(bx - w / 2, by - 12, w, 20);
        x.fillRect(bx - w / 2 + 6, by - 18, w - 12, 8);
        x.fillStyle = cols[2];
        x.fillRect(bx - w / 2 + 2, by - 12, w - 6, 14);
        x.fillRect(bx - w / 2 + 8, by - 16, w - 16, 6);
        x.fillStyle = cols[3];
        x.fillRect(bx - w / 2 + 4, by - 14, w - 14, 8);
        x.fillStyle = cols[4];
        x.fillRect(bx - w / 2 + 8, by - 14, Math.max(6, w - 24), 4);
      };
      for (const tx of [22, 166, 326, 482, 642, 798, 938]) {
        drawBush(tx, 20 + Math.floor(hash(tx) * 6), 44 + Math.floor(hash(tx + 3) * 14));
      }

      // 2) Gleis 1 (oben: S41/S42 Ring)
      this.drawRails(x, 64, 86);

      // 3) Mittelbahnsteig (y = 150..426)
      // Obere Kante + weiße & gelbe taktile Leitstreifen
      x.fillStyle = '#18141c';
      x.fillRect(0, 148, W, 4);
      x.fillStyle = '#d4d3cc';
      x.fillRect(0, 152, W, 12);
      x.fillStyle = '#f2f2ec';
      x.fillRect(0, 164, W, 4);
      x.fillStyle = '#ffd23f';
      x.fillRect(0, 168, W, 6);
      x.fillStyle = '#d9a825';
      for (let px = 0; px < W; px += 8) x.fillRect(px, 168, 4, 6);

      // Dunkle Steinplatten mit hellen Mosaikstreifen
      x.fillStyle = '#6f737a';
      x.fillRect(0, 174, W, 240);
      for (let ty = 174; ty < 414; ty += 24) {
        for (let tx = 0; tx < W; tx += 32) {
          const v = hash(tx * 7 + ty * 13);
          const mosaic = ((tx / 32) | 0) % 6 === 0 || ((ty - 174) / 24 | 0) === 4;
          x.fillStyle = mosaic
            ? (v > 0.5 ? '#979ca3' : '#8a8f96')
            : (v > 0.65 ? '#7a7e85' : v < 0.25 ? '#656970' : '#70747b');
          x.fillRect(tx, ty, 30, 22);
          x.fillStyle = '#575b61';
          x.fillRect(tx, ty + 22, 32, 2);
          x.fillRect(tx + 30, ty, 2, 24);
        }
      }

      // Sonnenflecken an den Bahnsteig-Enden + Dachschattenband in der Mitte
      x.fillStyle = 'rgba(255, 245, 200, 0.14)';
      x.fillRect(0, 174, 118, 240);
      x.fillRect(W - 118, 174, 118, 240);
      x.fillStyle = 'rgba(20, 18, 30, 0.18)';
      x.fillRect(96, 174, W - 192, 46);

      // Untere Bahnsteigkante + Leitstreifen + Südwand
      x.fillStyle = '#ffd23f';
      x.fillRect(0, 412, W, 6);
      x.fillStyle = '#d9a825';
      for (let px = 0; px < W; px += 8) x.fillRect(px, 412, 4, 6);
      x.fillStyle = '#f2f2ec';
      x.fillRect(0, 418, W, 4);
      x.fillStyle = '#d4d3cc';
      x.fillRect(0, 422, W, 10);
      x.fillStyle = '#4e5259';
      x.fillRect(0, 432, W, 10);
      x.fillStyle = '#18141c';
      x.fillRect(0, 440, W, 4);

      // 4) Gleis 2 (unten: S45/S46/S47)
      this.drawRails(x, 444, 96);

      return c;
    }

    /** Warmes Holzdach (Cutaway-Streifen oben) + Bahnhofsschild + DB-Anzeiger + Uhrgehäuse */
    renderCanopy() {
      const [c, x] = this.newCanvas();
      const left = 84, w = G.W - 168, top = 112, h = 42;

      // Dachschatten auf Gleis 1 / Kante
      x.fillStyle = 'rgba(0,0,0,0.28)';
      x.fillRect(left + 4, top + h, w - 8, 8);

      // Warmes Holzdach (Bretter & dunkle Balken — kein grünes Dach mehr!)
      x.fillStyle = '#18141c';
      x.fillRect(left - 2, top - 2, w + 4, h + 4);
      x.fillStyle = '#8b5734';
      x.fillRect(left, top, w, h);
      for (let py = top + 4; py < top + h; py += 6) {
        x.fillStyle = py % 12 === 0 ? '#9e663f' : '#734427';
        x.fillRect(left, py, w, 4);
      }
      // Quer-Sparren + dunkelgraue Metall-Blende vorne
      for (let rx = left + 20; rx < left + w; rx += 56) {
        x.fillStyle = '#4f2c17';
        x.fillRect(rx, top, 8, h);
      }
      x.fillStyle = '#2d313a';
      x.fillRect(left, top + h - 8, w, 8);
      x.fillStyle = '#4a505e';
      x.fillRect(left, top + h - 8, w, 2);

      // Bahnhofsschild "NEUKÖLLN" in der Mitte des Dachs
      x.fillStyle = '#18141c';
      x.fillRect(408, top + 6, 144, 28);
      x.fillStyle = '#f4f4f0';
      x.fillRect(410, top + 8, 140, 24);
      x.fillStyle = '#1b2a4a';
      x.fillRect(412, top + 10, 136, 20);
      G.Pix.text(x, 'NEUKÖLLN', 480, top + 20, { scale: 2, color: '#ffffff', align: 'center', baseline: 'middle' });

      // Zwei blaue DB-Zugzielanzeiger (links S41/S42, rechts S45/S46/S47)
      for (const ax of [152, 604]) {
        x.fillStyle = '#18141c';
        x.fillRect(ax - 2, top + 6, 208, 30);
        x.fillStyle = '#1d4ed8';
        x.fillRect(ax, top + 8, 204, 26);
        x.fillStyle = '#102a6b';
        x.fillRect(ax + 4, top + 12, 196, 18);
      }

      // Runde Bahnhofsuhr am Dach
      const cx = 382, cy = top + 22;
      x.fillStyle = '#18141c';
      G.circle(x, cx, cy, 16);
      x.fillStyle = '#3a414c';
      G.circle(x, cx, cy, 14);
      x.fillStyle = '#f4f4f0';
      G.circle(x, cx, cy, 11);

      return c;
    }

    /** Stationsobjekte für Y-Sortierung */
    buildProps() {
      const list = [];
      const add = (kind, x, y) => list.push({ kind, x, y, spr: G.Sprites.getProp(kind) });
      // Gusseiserne Säulen unter dem Dach
      for (const cx of [124, 342, 618, 836]) add('column', cx, 204);
      // Bänke & Mülleimer
      for (const b of G.BENCHES) add('bench', b.x, b.y);
      for (const bin of G.BINS) add('bin', bin.x, bin.y);
      // Info-Ruf, Liniennetz-Säule, Warnschilder, Poller (oberhalb der Touch-Felder)
      add('inforuf', 704, 224);
      add('mapcol', 86, 336);
      add('warnsign', 354, 338);
      add('warnsign', 602, 224);
      add('bollard', 416, 232);
      add('bollard', 544, 232);
      return list;
    }

    /** Rolltreppe + Treppe in der Mitte des Bahnsteigs (mit animierten Stufen) */
    drawEscalator(ctx, t) {
      const E = G.ESCALATOR;
      const x = E.x - E.w / 2, y = E.y - E.h / 2;
      // Bodenrahmen + Schatten
      ctx.fillStyle = '#18141c';
      ctx.fillRect(x - 2, y - 2, E.w + 4, E.h + 4);
      ctx.fillStyle = '#373d47';
      ctx.fillRect(x, y, E.w, E.h);

      // Linke Hälfte: feste Treppe (Stufen)
      ctx.fillStyle = '#5c6470';
      ctx.fillRect(x + 4, y + 6, 48, E.h - 12);
      for (let sx = 8; sx < 48; sx += 8) {
        ctx.fillStyle = '#7e8796';
        ctx.fillRect(x + sx, y + 8, 4, E.h - 16);
        ctx.fillStyle = '#2d323b';
        ctx.fillRect(x + sx + 4, y + 8, 4, E.h - 16);
      }

      // Rechte Hälfte: Rolltreppe mit laufenden Stufen
      const ex = x + 58;
      ctx.fillStyle = '#232830';
      ctx.fillRect(ex, y + 6, 50, E.h - 12);
      const off = Math.floor(t * 24) % 8;
      for (let sx = 0; sx < 46; sx += 8) {
        const px = ex + ((sx + off) % 46);
        ctx.fillStyle = '#8b95a5';
        ctx.fillRect(px, y + 8, 4, E.h - 16);
      }

      // Metall- und Glasgeländer oben & unten
      ctx.fillStyle = 'rgba(130, 200, 240, 0.45)';
      ctx.fillRect(x + 2, y + 2, E.w - 4, 4);
      ctx.fillRect(x + 2, y + E.h - 6, E.w - 4, 4);
      ctx.fillStyle = '#c4cdd9';
      ctx.fillRect(x, y, E.w, 2);
      ctx.fillRect(x, y + E.h - 2, E.w, 2);
      // Pfeil-Markierung auf dem Boden vor den Ausgängen
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(x - 10, E.y + 4, 6, 4);
      ctx.fillRect(x + E.w + 4, E.y + 4, 6, 4);
    }

    /** Flimmerndes Licht an der Bahnsteigkante bei Zugdurchfahrt */
    drawTrainFlicker(ctx, t) {
      const tr = this.trains;
      if (tr.state !== 'passing') return;
      const flicker = Math.sin(t * 52 + tr.x * 0.08) > 0;
      if (!flicker) return;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 242, 180, 0.14)';
      if (tr.track === 1) ctx.fillRect(0, 166, G.W, 24);
      else ctx.fillRect(0, 402, G.W, 24);
      ctx.restore();
    }

    drawClockHands(ctx, t) {
      const cx = 382, cy = 134;
      const minutes = 17 * 60 + 42 + t / 6;
      const hA = (((minutes / 60) % 12) / 12) * Math.PI * 2 - Math.PI / 2;
      const mA = ((minutes % 60) / 60) * Math.PI * 2 - Math.PI / 2;
      const sA = ((Math.floor(t) % 60) / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.strokeStyle = '#18141c';
      ctx.lineCap = 'square';
      ctx.lineWidth = 2;
      G.line(ctx, cx, cy, cx + Math.cos(hA) * 5, cy + Math.sin(hA) * 5);
      G.line(ctx, cx, cy, cx + Math.cos(mA) * 8, cy + Math.sin(mA) * 8);
      ctx.strokeStyle = '#d63031';
      G.line(ctx, cx, cy, cx + Math.cos(sA) * 9, cy + Math.sin(sA) * 9);
      ctx.restore();
    }

    /** 2D-Hörweite-Kreis auf dem Bahnsteigboden */
    drawZone(ctx, state, t) {
      const { x, y, r } = G.ZONE;
      const blink = Math.floor(t * 8) % 2;
      const col = state === 'train' ? '#5fb4ff'
        : state === 'ending' ? (blink ? '#5fb4ff' : '#ffd23f')
          : state === 'sniff' ? (blink ? '#ff8a3d' : '#ff4d4d')
            : state === 'near' ? '#ff4d4d' : '#6cc04a';
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = col;
      G.circle(ctx, x, y, r);
      ctx.globalAlpha = state === 'near' ? 0.65 + 0.35 * blink : 0.78;
      ctx.fillStyle = col;
      const n = 36;
      for (let i = 0; i < n; i++) {
        if (i % 2) continue;
        const a = (i / n) * Math.PI * 2 + t * 0.4;
        ctx.fillRect(Math.round(x + Math.cos(a) * r - 3), Math.round(y + Math.sin(a) * r - 3), 6, 6);
      }
      ctx.restore();
    }

    /** 2D-Duftwolke auf dem Boden */
    drawSmell(ctx, R, smell, t) {
      const { x, y } = G.ZONE;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, G.PLATFORM.top - 10, G.W, G.PLATFORM.bot - G.PLATFORM.top + 20);
      ctx.clip();
      ctx.globalAlpha = Math.min(0.24, smell * 0.34);
      ctx.fillStyle = '#8fbf3a';
      G.circle(ctx, x, y, R);
      ctx.globalAlpha = Math.min(0.7, 0.25 + smell);
      ctx.fillStyle = '#7fae2e';
      const n = Math.max(20, Math.round(R / 7));
      for (let i = 0; i < n; i++) {
        if (i % 3) continue;
        const a = (i / n) * Math.PI * 2 - t * 0.3;
        ctx.fillRect(Math.round(x + Math.cos(a) * R - 2), Math.round(y + Math.sin(a) * R - 2), 4, 4);
      }
      ctx.restore();
    }

    /** Blaue DB-Zugzielanzeiger (UI-Ebene für scharfe Pixelschrift) */
    drawDisplayText(ctx, t) {
      const tr = this.trains;
      const s = Math.max(0, Math.ceil(tr.eta));
      const etaStr = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

      const drawBox = (bx, msg, col) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(bx, 124, 196, 18);
        ctx.clip();
        if (msg) G.Pix.text(ctx, msg, bx + 98, 133, { scale: 2, color: col, align: 'center', baseline: 'middle' });
        ctx.restore();
      };

      const blink = Math.floor(t * 4) % 2;
      if (tr.state === 'announce') {
        const msg = blink ? tr.lineLabel : 'ZUGDURCHFAHRT!';
        if (tr.track === 1) {
          drawBox(156, msg, '#ff6b4a');
          drawBox(608, 'HERMANNSTR.', '#ffffff');
        } else {
          drawBox(156, 'S41 RING >', '#ffffff');
          drawBox(608, msg, '#ff6b4a');
        }
      } else if (tr.state === 'passing') {
        const msg = '>> DURCHFAHRT >>';
        if (tr.track === 1) {
          drawBox(156, msg, '#ffd23f');
          drawBox(608, 'S47 SPINDLER.', '#ffffff');
        } else {
          drawBox(156, 'S41 RING >', '#ffffff');
          drawBox(608, msg, '#ffd23f');
        }
      } else {
        drawBox(156, 'S41 RING ' + etaStr, '#ffffff');
        drawBox(608, 'S47 SPINDLER.', '#ffffff');
      }
    }
  }

  G.Station = Station;
})();
