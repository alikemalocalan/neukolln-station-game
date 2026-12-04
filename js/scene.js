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

  /* =================== Bahnhof Neukölln (640×360 Hi-Bit Seitenansicht) =================== */
  class Station {
    constructor() {
      this.trains = new G.Trains();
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

      // 1) Spätnachmittags-Himmel (Golden-Hour Neukölln) + Sonne + geschichtete Pixel-Wolken
      let g = x.createLinearGradient(0, 0, 0, 262);
      g.addColorStop(0, '#6aa9cc');
      g.addColorStop(0.55, '#a8dce4');
      g.addColorStop(0.86, '#e6e4cb');
      g.addColorStop(1, '#f4d9b5');
      x.fillStyle = g;
      x.fillRect(0, 0, W, 262);

      // Dezente Abendsonne über dem Berliner Osten
      x.fillStyle = 'rgba(255, 240, 198, 0.22)';
      G.circle(x, 762, 114, 48);
      x.fillStyle = 'rgba(255, 248, 224, 0.38)';
      G.circle(x, 762, 114, 24);

      const drawCloud = (cx0, cy0, w) => {
        x.fillStyle = '#c5d3e3';
        x.fillRect(cx0 - w * 0.44, cy0 + 4, w * 0.88, 10);
        x.fillStyle = '#efe2cf';
        x.fillRect(cx0 - w * 0.48, cy0 + 1, w * 0.96, 8);
        x.fillStyle = '#fff6e3';
        x.fillRect(cx0 - w * 0.5, cy0 - 2, w, 7);
        x.fillRect(cx0 - w * 0.35, cy0 - 8, w * 0.65, 8);
        x.fillRect(cx0 - w * 0.14, cy0 - 13, w * 0.3, 6);
      };
      drawCloud(136, 72, 122);
      drawCloud(312, 48, 78);
      drawCloud(456, 62, 92);
      drawCloud(686, 78, 134);
      drawCloud(886, 48, 80);

      // Ferne Vögel am Himmel
      x.fillStyle = '#4f5a75';
      for (const [bx0, by0] of [[248, 62], [262, 54], [612, 46]]) {
        x.fillRect(bx0 - 4, by0, 3, 2);
        x.fillRect(bx0 - 1, by0 + 2, 2, 2);
        x.fillRect(bx0 + 1, by0, 3, 2);
      }

      // 2) Ferne Berliner & Neuköllner Skyline: Baustellenkran, Rathaus-Rixdorf-Turm, Fernsehturm, Estrel Tower
      x.fillStyle = '#9db3c6';
      for (let i = 0; i < 24; i++) {
        const h = 28 + hash(i) * 46;
        x.fillRect(i * 42, 262 - 90 - h, 40, h + 90);
      }

      // Berliner Baukran links in der Ferne
      x.fillStyle = '#7b8ea4';
      x.fillRect(148, 66, 4, 120);
      x.fillRect(126, 70, 56, 3);
      x.fillRect(172, 73, 2, 14);
      x.fillStyle = '#c45b4d';
      x.fillRect(130, 72, 10, 5);

      // Historischer Backstein-Rathausturm / Kindl-Turm mit Grünspan-Spitze (links)
      const rx0 = 228;
      x.fillStyle = '#8e6268';
      x.fillRect(rx0 - 14, 96, 28, 92);
      x.fillStyle = '#a87878';
      x.fillRect(rx0 - 14, 96, 7, 92);
      x.fillStyle = '#4c8577'; // Kupferpatina-Dach
      x.beginPath();
      x.moveTo(rx0 - 17, 96);
      x.lineTo(rx0, 52);
      x.lineTo(rx0 + 17, 96);
      x.closePath();
      x.fill();
      x.fillStyle = '#72b59f';
      x.fillRect(rx0 - 1, 44, 2, 12);
      x.fillStyle = '#f5e8cc';
      G.circle(x, rx0, 112, 6);
      x.fillStyle = '#33293d';
      x.fillRect(rx0 - 1, 108, 2, 5);
      x.fillRect(rx0, 112, 4, 2);

      // Berliner Fernsehturm (mit Abendsonnen-Glanz)
      const tx = 794;
      x.fillStyle = '#7e93aa';
      x.fillRect(tx - 4, 68, 8, 122);
      x.fillStyle = '#b4c7d6';
      x.fillRect(tx - 4, 68, 3, 122);
      x.fillStyle = '#6c7e96';
      G.circle(x, tx, 90, 15);
      x.fillStyle = '#c2d3e0';
      G.circle(x, tx - 2, 89, 12);
      x.fillStyle = '#ffe9c7';
      G.circle(x, tx - 4, 86, 6);
      x.fillStyle = '#c94c4c';
      x.fillRect(tx - 2, 26, 4, 50);
      x.fillStyle = '#fff5e4';
      x.fillRect(tx - 2, 36, 4, 6);
      x.fillRect(tx - 2, 50, 4, 6);
      x.fillStyle = '#ff6252';
      x.fillRect(tx - 2, 24, 4, 3);

      // Estrel Tower (176 m Neukölln-Wahrzeichen mit abgeschrägtem Dach)
      const ex0 = 844;
      x.fillStyle = '#687e99';
      x.beginPath();
      x.moveTo(ex0 - 16, 66);
      x.lineTo(ex0 + 16, 46);
      x.lineTo(ex0 + 16, 190);
      x.lineTo(ex0 - 16, 190);
      x.closePath();
      x.fill();
      x.fillStyle = '#9bb2ca'; // Sonnenlicht-Kante links
      x.fillRect(ex0 - 16, 66, 6, 124);
      x.fillStyle = '#4e627a'; // Schattenseite rechts
      x.fillRect(ex0 + 6, 52, 10, 138);
      for (let sy = 76; sy < 176; sy += 8) {
        x.fillStyle = sy === 84 ? '#ffe094' : 'rgba(220, 238, 252, 0.28)';
        x.fillRect(ex0 - 12, sy, 24, 3);
      }
      x.fillStyle = '#ff5c4d';
      x.fillRect(ex0 + 12, 43, 3, 3);

      // 3) Neuköllner Architektur hinter dem Viadukt: Altbauten mit Mansarddächern, Neuköllner Tor & Klunkerkranich-Dachterrasse
      const drawAltbau = (bx, bw, h, col, roofType, hasAwning) => {
        const top = 262 - h;
        const sh = G.mixColor(col, '#261b38', 0.28);
        const hi = G.mixColor(col, '#fff4dc', 0.25);

        // Mansarddach oder Satteldach + Schornsteine + Antenne
        if (roofType === 'mansard') {
          x.fillStyle = '#5c3438';
          x.fillRect(bx + 3, top - 22, bw - 9, 16);
          x.fillStyle = '#7d4445';
          x.fillRect(bx + 3, top - 22, bw - 20, 12);
          x.fillStyle = '#382a3b';
          x.fillRect(bx + 1, top - 24, bw - 5, 4);
          // Dachgauben (Fenster im Dach)
          for (let dx = bx + 16; dx < bx + bw - 26; dx += 32) {
            x.fillStyle = '#2c2238';
            x.fillRect(dx, top - 18, 14, 12);
            x.fillStyle = '#789cb8';
            x.fillRect(dx + 2, top - 16, 10, 9);
          }
        } else {
          x.fillStyle = '#3f3d52';
          x.fillRect(bx + 2, top - 14, bw - 7, 8);
          x.fillStyle = '#625e7a';
          x.fillRect(bx + 2, top - 14, bw - 18, 5);
        }
        // Schornstein & Antenne
        x.fillStyle = '#6e4747';
        x.fillRect(bx + 14, top - 30, 10, 14);
        x.fillStyle = '#3b374a';
        x.fillRect(bx + bw - 28, top - 34, 2, 20);
        x.fillRect(bx + bw - 34, top - 30, 14, 2);

        // Fassade mit Licht- & Schattenkante + Stockwerk-Sims
        x.fillStyle = col;
        x.fillRect(bx, top, bw - 3, h);
        x.fillStyle = hi;
        x.fillRect(bx, top, 8, h);
        x.fillStyle = sh;
        x.fillRect(bx + bw - 14, top, 11, h);
        x.fillStyle = G.mixColor(col, '#2c2238', 0.14);
        x.fillRect(bx, top + 34, bw - 3, 3);
        // Dachgesims
        x.fillStyle = '#2c2238';
        x.fillRect(bx - 2, top - 9, bw + 1, 10);
        x.fillStyle = G.mixColor(col, '#2c2238', 0.45);
        x.fillRect(bx - 1, top - 7, bw - 1, 6);

        // Fenster mit Sprossen, Reflexen, vereinzelt warmem Abendlicht & Blumenkästen
        for (let r = 0; r < 4; r++) {
          for (let k = 0; k * 26 + 28 < bw - 10; k++) {
            const wx = bx + 12 + k * 26, wy = top + 14 + r * 26;
            const lit = hash(wx * 3 + wy) > 0.72;
            x.fillStyle = '#2c2238';
            x.fillRect(wx - 1, wy - 1, 14, 18);
            x.fillStyle = lit ? '#f7c96b' : '#3f546e';
            x.fillRect(wx, wy, 12, 16);
            x.fillStyle = lit ? '#fff2bd' : '#7ea3bd';
            x.fillRect(wx + 1, wy + 1, 4, 12);
            x.fillStyle = '#ebe1d3';
            x.fillRect(wx - 2, wy + 16, 16, 2);
            if (!lit && hash(wx + wy * 7) > 0.8) {
              x.fillStyle = '#8b4a39';
              x.fillRect(wx + 1, wy + 13, 10, 3);
              x.fillStyle = '#53a353';
              x.fillRect(wx + 2, wy + 10, 8, 3);
              x.fillStyle = '#ff6b7a';
              x.fillRect(wx + 4, wy + 11, 2, 2);
            }
          }
        }

        // Späti-/Döner-Markise im Erdgeschoss hinter dem Viadukt
        if (hasAwning && top + h > 205) {
          const ay = 194;
          x.fillStyle = '#1d1529';
          x.fillRect(bx + 8, ay - 2, bw - 22, 18);
          for (let ax = bx + 10; ax < bx + bw - 20; ax += 10) {
            x.fillStyle = ((ax - bx) / 10) % 2 ? '#e05347' : '#fff5e0';
            x.fillRect(ax, ay, 10, 12);
          }
          x.fillStyle = '#ffe082';
          x.fillRect(bx + 18, ay - 9, 44, 6);
        }
      };

      drawAltbau(-16, 118, 126, '#e6c192', 'mansard', false);
      drawAltbau(98, 124, 152, '#d4876a', 'flat', true);      // Hoher Kiez-Altbau mit Markise
      drawAltbau(218, 112, 118, '#ebd8a6', 'mansard', false);
      drawAltbau(326, 118, 134, '#b0c49d', 'flat', false);
      drawAltbau(440, 120, 122, '#de9f99', 'mansard', false);
      drawAltbau(556, 114, 144, '#c7b4d4', 'flat', false);

      // „Neuköllner Tor“: Klinker- & Glasbau an der Karl-Marx-Straße (rechts)
      const ntx = 666, ntw = 114, nty = 118;
      x.fillStyle = '#9c4e44';
      x.fillRect(ntx, nty, ntw, 262 - nty);
      x.fillStyle = '#b86356';
      x.fillRect(ntx, nty, 8, 262 - nty);
      x.fillStyle = '#2c2238';
      x.fillRect(ntx - 2, nty - 6, ntw + 4, 7);
      x.fillStyle = '#4e7391';
      x.fillRect(ntx + 12, nty + 10, ntw - 24, 92);
      x.fillStyle = '#7ba8c7';
      x.fillRect(ntx + 16, nty + 14, 24, 84);
      x.fillStyle = '#ffd573';
      x.fillRect(ntx + 48, nty + 38, 38, 24);
      for (let fy = nty + 34; fy < nty + 100; fy += 24) {
        x.fillStyle = '#2c2238';
        x.fillRect(ntx + 12, fy, ntw - 24, 4);
      }

      // Rechts: Altbau mit „Klunkerkranich“-Dachgarten (Lichterkette & Holz-Pergola)
      drawAltbau(784, 112, 128, '#e3d5bf', 'flat', true);
      x.fillStyle = '#5c3b28';
      x.fillRect(790, 114, 96, 10);
      for (let lx = 794; lx < 884; lx += 18) {
        x.fillStyle = '#4a2e1f';
        x.fillRect(lx, 104, 3, 20);
        x.fillStyle = '#ffe585';
        x.fillRect(lx + 6, 106, 4, 4);
        x.fillStyle = '#589c54';
        x.fillRect(lx + 4, 118, 8, 6);
      }
      drawAltbau(892, 92, 140, '#c89b8e', 'mansard', false);

      // 4) Organische Pixel-Bäume (4-stufige Grüntöne)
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
      for (const tx0 of [42, 206, 344, 520, 650, 922]) {
        drawTree(tx0, 194 + Math.floor(hash(tx0) * 8), 21 + Math.floor(hash(tx0 + 2) * 7));
      }

      // 5) Ringbahn-Viadukt: Geländer, Ks-Signal & Graffiti-Backsteinmauer mit Efeu
      x.fillStyle = '#3d4254';
      x.fillRect(0, 198, W, 2);
      for (let gx = 10; gx < W; gx += 26) x.fillRect(gx, 198, 2, 12);

      // S-Bahn-Signal rechts neben dem Gleis (hinten) + Schaltkasten
      x.fillStyle = '#242736';
      x.fillRect(274, 152, 5, 62);
      x.fillStyle = '#151722';
      x.fillRect(268, 134, 17, 24);
      x.fillStyle = '#5eff8a'; // Fahrt frei!
      G.circle(x, 276, 141, 3);
      x.fillStyle = '#ffd54a';
      G.circle(x, 276, 151, 2);
      x.fillStyle = '#4b5063';
      x.fillRect(674, 184, 18, 28);
      x.fillStyle = '#73798c';
      x.fillRect(676, 186, 6, 22);

      // Realistische Berliner Ringbahn-Stütz- & Lärmschutzwand (Backstein & Beton-Pfeiler, ohne Kitsch-Graffiti)
      x.fillStyle = '#6d6974';
      x.fillRect(0, 212, W, 50);
      // Akustik-/Mauerwerk-Struktur & leichte Verwitterung
      x.fillStyle = '#5a5662';
      for (let py = 216; py < 260; py += 6) x.fillRect(0, py, W, 2);
      for (let rx = 0; rx < W; rx += 18) {
        if (hash(rx + 11) > 0.45) {
          x.fillStyle = 'rgba(42, 38, 52, 0.22)';
          x.fillRect(rx, 214, 12, 10 + Math.floor(hash(rx + 29) * 28));
        }
      }
      // Regelmäßige Beton-Stützpfeiler + Dehnungsfugen
      for (let px = 40; px < W; px += 156) {
        x.fillStyle = '#565866';
        x.fillRect(px, 210, 18, 52);
        x.fillStyle = '#7e8191';
        x.fillRect(px, 210, 4, 52);
        x.fillStyle = '#3e404d';
        x.fillRect(px + 15, 210, 3, 52);
      }
      // Kleine Hektometertafel der S-Bahn an einem Pfeiler
      x.fillStyle = '#1d1529';
      x.fillRect(354, 224, 14, 18);
      x.fillStyle = '#f5f2e8';
      x.fillRect(356, 226, 10, 14);
      x.fillStyle = '#1d1529';
      x.fillRect(358, 229, 6, 3);
      x.fillRect(358, 235, 6, 2);

      // Mauerkrone (Betonabdeckung)
      x.fillStyle = '#4a4d5c';
      x.fillRect(0, 208, W, 6);
      x.fillStyle = '#8d92a3';
      x.fillRect(0, 208, W, 2);
      // Organische Efeu-Ranken entlang der Fugen
      for (const vx of [24, 182, 336, 514, 672, 830]) {
        x.fillStyle = '#2d5742';
        G.circle(x, vx + 6, 212, 6);
        G.circle(x, vx + 14, 213, 5);
        G.circle(x, vx + 10, 220, 4);
        x.fillStyle = '#569c57';
        G.circle(x, vx + 5, 211, 4);
        G.circle(x, vx + 12, 216, 3);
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
        msg = Math.floor(t * 4) % 2 ? G.t('train.announceWarn') : tr.lineLabel;
        color = '#ff7254';
      } else if (tr.state === 'passing') {
        msg = G.t('train.passingBanner');
        color = '#ffd54a';
      } else {
        const s = Math.max(0, Math.ceil(tr.eta));
        msg = G.t('train.etaPrefix') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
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
