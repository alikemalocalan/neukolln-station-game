/* Leute auf dem Bahnsteig: laufen vorbei, bleiben stehen, schnüffeln, gucken. */
(function () {
  'use strict';
  const G = window.G;

  const TYPES = [
    { style: 'beanie', hair: '#6b4a2b', acc: '#e1a32b', top: '#3d7068', bottom: '#2b2b2b', skin: '#f1c27d', beard: true },
    { style: 'bun', hair: '#d9d9d9', top: '#8e6bbf', bottom: '#5a4a7a', skin: '#f0c8a0', item: 'trolley', slow: true },
    { style: 'mohawk', hair: '#222', acc: '#ff4fa3', top: '#222222', bottom: '#3a3a3a', skin: '#ffdbac' },
    { style: 'cap', acc: '#2d6cdf', hair: '#222', top: '#f4a259', bottom: '#3b5ba5', skin: '#8d5524', item: 'skate' },
    { style: 'short', hair: '#3b2a1a', top: '#3a3f55', bottom: '#3a3f55', skin: '#e0ac69', item: 'case', tie: true },
    { style: 'headphones', acc: '#ff6b35', hair: '#111', top: '#5bc0be', bottom: '#2b2b2b', skin: '#c68642' },
    { style: 'scarf', acc: '#2a9d8f', top: '#7a4a8a', bottom: '#3a2f4a', skin: '#e0ac69', long: true },
    { style: 'cap', acc: '#e74c3c', hair: '#c9772e', top: '#f2d16b', bottom: '#c9a15e', skin: '#ffdbac', item: 'map' },
    { style: 'long', hair: '#2b1d14', top: '#e86f6f', bottom: '#2b3a5a', skin: '#f1c27d', item: 'bottle' },
  ];

  // Spielende (rot)
  const BUBBLES = {
    caught: ['OIDA!', 'HEAST, WOS WOA DES?!', 'GEH BITTE!', 'NA SERVAS!'],
    smell: ['PFUI TEIFE!', 'WER HOT DO GSCHASST?!', 'DES STINKT JO UR!', 'BAH, IS DES GRAUSIG!'],
    silent: ['A SCHLEICHA! I RIACH DES!', "HEAST, DES WOARST DU, GEL?!", "DU WOARST DES! I HOB'S GRIACHN!"],
    burst: ['JESSASMARIA!', 'I GLAUB I STEH IM WOID!', 'NA BUMM, OIDA!'],
  };
  // Leichter Geruch: was Omas und Mamas in Österreich zum Kind sagen, das an Schas lossn hot
  const MILD = [
    'HOPPALA! WER HOT DO A SCHASERL LOSSN?',
    'PFUI GACKI!',
    "WOS KA MIET' ZOIT, MUASS AUSSE!",
    'NA, HOST A LÜFTERL LOSSN?',
    "GSUND IS', GEL?",
    'JA WER WOA DENN DES, HM?',
  ];
  // Starker Geruch: Warnung, gleich ist's vorbei
  const WARN = ['OIDA, WOS RIACHT DO SO?!', 'PFUI DEIXL!', 'HEAST, DO STINKT WOS!', 'NA GEH, DES IS JO GRAUSIG!'];
  const SMELL_MIN = (G.SMELL_MIN = 0.12); // ab hier riecht man's

  class Crowd {
    constructor() {
      this.reset();
    }

    reset() {
      this.list = [];
      this.spawnT = 2.2;
      this.bubble = null; // { npc, text, t, life?, kind: 'mild'|'warn'|'final' }
      this.remarkCd = 0;
    }

    params(level) {
      return {
        interval: Math.max(1.5, 4.6 - level * 0.4),
        max: Math.min(6, 2 + Math.floor(level / 2)),
        stopChance: Math.min(0.75, 0.35 + level * 0.06),
        waitMin: 2.2 + level * 0.2,
        waitMax: 4.5 + level * 0.45,
      };
    }

    spawn(level) {
      const p = this.params(level);
      const t = G.pick(TYPES);
      const dir = Math.random() < 0.5 ? 1 : -1;
      let stopX = null;
      if (Math.random() < p.stopChance) {
        if (Math.random() < 0.6) {
          // in ihrer Nähe stehen bleiben (aber nicht in ihr drin)
          const side = Math.random() < 0.5 ? -1 : 1;
          stopX = G.ZONE.x + side * G.rand(55, G.ZONE.r - 15);
        } else {
          stopX = G.rand(130, 830);
        }
        // nur Stopps, die in Laufrichtung liegen
        if ((dir > 0 && stopX < 0) || (dir < 0 && stopX > G.W)) stopX = null;
      }
      this.list.push(Object.assign({}, t, {
        x: dir > 0 ? -60 : G.W + 60,
        dir,
        face: dir,
        speed: (t.slow ? 38 : 58) + G.rand(0, 34),
        phase: Math.random() * 6,
        seed: Math.random() * 6,
        state: 'walk',
        stopX,
        waitT: G.rand(p.waitMin, p.waitMax),
        sick: 0,
        look: null,
      }));
    }

    isNear(n) {
      return Math.abs(n.x - G.ZONE.x) < G.ZONE.r;
    }

    anyNear() {
      return this.list.some((n) => this.isNear(n));
    }

    /** Steht wer in der Duftwolke (Radius R)? */
    inSmell(n, R) {
      return Math.abs(n.x - G.ZONE.x) < R;
    }

    anyInSmell(R) {
      return R > 0 && this.list.some((n) => this.inSmell(n, R));
    }

    nearest() {
      let best = null, d = Infinity;
      for (const n of this.list) {
        const dd = Math.abs(n.x - G.ZONE.x);
        if (dd < d && n.x > 20 && n.x < G.W - 20) {
          d = dd;
          best = n;
        }
      }
      return best;
    }

    update(dt, level, smell, smellR, frozen) {
      if (this.bubble) {
        this.bubble.t += dt;
        if (this.bubble.life && this.bubble.t > this.bubble.life) this.bubble = null;
      }
      this.remarkCd -= dt;
      if (!frozen) {
        const p = this.params(level);
        this.spawnT -= dt;
        if (this.spawnT <= 0) {
          if (this.list.length < p.max) this.spawn(level);
          this.spawnT = p.interval * G.rand(0.7, 1.3);
        }
      }

      for (let i = this.list.length - 1; i >= 0; i--) {
        const n = this.list[i];
        n.sick = Math.max(0, n.sick - dt);
        if (n.look) {
          // dreht sich zur Spielerin
          n.face = n.x < G.ZONE.x ? 1 : -1;
          continue;
        }
        if (!frozen && smell > SMELL_MIN && this.inSmell(n, smellR)) {
          n.sick = 1.2;
          if (n.state === 'wait') n.waitT -= dt * 2; // Gestank vertreibt
          // jeder sagt höchstens einmal was – erst Oma-Sprüche, bei viel Gstank Warnungen
          if (!n.remarked && this.remarkCd <= 0 && (!this.bubble || this.bubble.kind !== 'final')) {
            n.remarked = true;
            this.remarkCd = 2.5;
            const strong = smell >= 0.45;
            this.bubble = { npc: n, text: G.pick(strong ? WARN : MILD), t: 0, life: 2.4, kind: strong ? 'warn' : 'mild' };
          }
        }
        if (n.state === 'walk') {
          const hurry = n.sick > 0 ? 1.6 : 1;
          n.x += n.dir * n.speed * hurry * dt;
          n.phase += dt * n.speed * hurry * 0.13;
          if (n.stopX !== null && (n.dir > 0 ? n.x >= n.stopX : n.x <= n.stopX)) {
            n.state = 'wait';
            n.stopX = null;
          }
          if (n.x < -90 || n.x > G.W + 90) this.list.splice(i, 1);
        } else {
          n.waitT -= dt;
          n.phase = 0;
          // beim Warten gucken sie mal nach links, mal nach rechts
          if (Math.random() < dt * 0.4) n.face = -n.face;
          if (n.waitT <= 0) {
            n.state = 'walk';
            n.face = n.dir;
          }
        }
      }
    }

    /** Am Spielende: alle gucken sie an, die Nächste meckert */
    lookAll(reason) {
      const faces = reason === 'smell' || reason === 'silent' ? ['sick'] : reason === 'burst' ? ['shock', 'laugh'] : ['shock', 'laugh', 'angry'];
      for (const n of this.list) n.look = G.pick(faces);
      const n = this.nearest();
      if (n) this.bubble = { npc: n, text: G.pick(BUBBLES[reason] || BUBBLES.caught), t: 0, kind: 'final' };
    }

    draw(ctx, t) {
      for (const n of this.list) drawPerson(ctx, n, t);
    }

    drawBubble(ctx) {
      const b = this.bubble;
      if (!b) return;
      const sc = b.text.length > 14 ? 2 : 3;
      const tw = G.Pix.measure(b.text, sc);
      const w = tw + 24, h = 7 * sc + 18;
      let cx = G.clamp(b.npc.x, w / 2 + 12, G.W - w / 2 - 12);
      const cy = G.FLOOR_Y - 238;
      const pop = G.easeOutBack(Math.min(1, b.t * 5));
      ctx.save();
      ctx.translate(Math.round(cx), cy);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#000000';
      ctx.fillRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6);
      const tx = G.clamp(b.npc.x - cx, -w / 2 + 12, w / 2 - 24);
      ctx.fillRect(tx, h / 2, 12, 6);
      ctx.fillRect(tx + 3, h / 2 + 6, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillRect(tx + 3, h / 2 - 3, 6, 6);
      const col = b.kind === 'mild' ? '#2b2b2b' : b.kind === 'warn' ? '#d35400' : '#c1121f';
      G.Pix.text(ctx, b.text, 0, 0, { scale: sc, color: col, align: 'center', baseline: 'middle' });
      ctx.restore();
    }
  }

  /* ---------- Seitenansicht einer Person (blickt nach rechts, gespiegelt bei face<0) ---------- */
  function drawPerson(ctx, n, t) {
    const walking = n.state === 'walk' && !n.look;
    const sw = walking ? Math.sin(n.phase) * 0.5 : 0;
    const bob = walking ? -Math.abs(Math.sin(n.phase)) * 4 : Math.round(Math.sin(t * 2 + n.seed));
    ctx.save();
    ctx.translate(Math.round(n.x), G.FLOOR_Y);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    G.ellipse(ctx, 0, 1, 22, 5);
    ctx.scale(n.face, 1);

    if (n.item === 'trolley') {
      ctx.fillStyle = '#2d6cdf';
      G.roundRect(ctx, -52, -54, 26, 40, 5);
      ctx.fill();
      ctx.fillStyle = '#1b1b1b';
      G.circle(ctx, -39, -10, 7);
      ctx.strokeStyle = '#555';
      ctx.lineWidth = 3;
      G.line(ctx, -30, -54, -12, -84);
    }

    const leg = (ang, col) => {
      ctx.save();
      ctx.translate(0, -60);
      ctx.rotate(ang);
      ctx.fillStyle = col;
      ctx.fillRect(-6, 0, 12, 54);
      ctx.fillStyle = '#1b1b1b';
      ctx.fillRect(-6, 52, 19, 8);
      ctx.restore();
    };
    const arm = (ang, col) => {
      ctx.save();
      ctx.translate(0, -110 + bob);
      ctx.rotate(ang);
      ctx.fillStyle = col;
      ctx.fillRect(-5, 0, 10, 44);
      ctx.fillStyle = n.skin;
      G.circle(ctx, 0, 47, 5);
      ctx.restore();
    };

    const dark = G.mixColor(n.top, '#000000', 0.3);
    arm(-sw, dark);
    leg(-sw, G.mixColor(n.bottom, '#000000', 0.25));
    leg(sw, n.bottom);

    // Rumpf
    ctx.fillStyle = n.top;
    G.roundRect(ctx, -16, -120 + bob, 32, n.long ? 86 : 64, 8);
    ctx.fill();
    if (n.tie) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(8, -118 + bob, 8, 18);
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(11, -116 + bob, 4, 26);
    }

    // Kopf
    const hy = -138 + bob;
    ctx.fillStyle = n.skin;
    ctx.fillRect(-5, -126 + bob, 10, 8);
    if (n.style === 'scarf') {
      ctx.fillStyle = n.acc;
      G.circle(ctx, 0, hy, 21);
      ctx.fillRect(-18, hy, 30, 26);
      ctx.fillStyle = n.skin;
      G.ellipse(ctx, 8, hy + 2, 11, 14);
    } else {
      G.circle(ctx, 2, hy, 19);
      G.circle(ctx, 19, hy + 4, 4); // Nase
      hairSide(ctx, n, hy);
    }
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(10, hy - 4, 4, 5); // Auge
    if (n.beard) {
      ctx.fillStyle = n.hair;
      ctx.beginPath();
      ctx.arc(4, hy + 4, 15, 0.1, Math.PI * 0.95);
      ctx.closePath();
      ctx.fill();
    }

    // Gegenstände vorne
    if (n.item === 'case') {
      ctx.fillStyle = '#5a3a1a';
      ctx.fillRect(sw * 30 - 12, -70, 28, 22);
    } else if (n.item === 'skate') {
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(-24, -108 + bob, 8, 56);
    } else if (n.item === 'map') {
      ctx.fillStyle = '#f4f4f0';
      ctx.fillRect(14, -104 + bob, 26, 20);
      ctx.fillStyle = '#6cc04a';
      ctx.fillRect(18, -100 + bob, 8, 6);
    } else if (n.item === 'bottle') {
      ctx.fillStyle = '#e1a32b';
      ctx.fillRect(14, -96 + bob, 8, 18);
      ctx.fillStyle = '#1b1b1b';
      ctx.fillRect(16, -102 + bob, 4, 6);
    }
    arm(sw, n.top);

    // Reaktion über dem Kopf
    const face = n.look || (n.sick > 0 ? 'sick' : null);
    if (face) {
      ctx.scale(n.face, 1); // Gesicht nicht spiegeln
      G.drawFace(ctx, face, 0, hy - 42, 15);
    }
    ctx.restore();
  }

  function hairSide(ctx, n, hy) {
    const acc = n.acc || '#c0392b';
    ctx.fillStyle = n.hair || '#222';
    const cap = () => {
      ctx.beginPath();
      ctx.arc(0, hy - 2, 20, Math.PI * 0.95, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-20, hy - 4, 12, 16);
    };
    switch (n.style) {
      case 'beanie':
        cap();
        ctx.fillStyle = acc;
        ctx.beginPath();
        ctx.arc(0, hy - 4, 21, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f5f5f5';
        G.circle(ctx, -4, hy - 26, 6);
        break;
      case 'bun':
        cap();
        G.circle(ctx, -18, hy - 12, 8);
        break;
      case 'mohawk':
        ctx.fillStyle = acc;
        ctx.fillRect(-14, hy - 30, 26, 14);
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          ctx.moveTo(-14 + i * 7, hy - 30);
          ctx.lineTo(-11 + i * 7, hy - 40);
          ctx.lineTo(-7 + i * 7, hy - 30);
        }
        ctx.fill();
        break;
      case 'cap':
        cap();
        ctx.fillStyle = acc;
        ctx.beginPath();
        ctx.arc(0, hy - 5, 21, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(10, hy - 9, 20, 5);
        break;
      case 'headphones':
        cap();
        ctx.fillStyle = '#222';
        ctx.fillRect(-4, hy - 24, 6, 18);
        ctx.fillStyle = acc;
        G.circle(ctx, -1, hy, 8);
        break;
      case 'long':
        cap();
        ctx.fillRect(-21, hy - 4, 16, 44);
        break;
      default:
        cap();
    }
  }

  G.Crowd = Crowd;
})();
