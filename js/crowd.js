/* Leute auf dem Bahnsteig (3/4-Draufsicht, 2D-Bewegung):
 * Berliner Street-Style, Neuköllner Nachbarn (inkl. 40 % muslimische Ältere),
 * obdachloser Flaschensammler („Sandler“) als Sündenbock + optionaler Hund. */
(function () {
  'use strict';
  const G = window.G;

  const SMELL_MIN = (G.SMELL_MIN = 0.12);
  const SCAPEGOAT_R = 105; // ~100 px Sündenbock-Reichweite

  /* ---------- Charakter-Vorlagen ---------- */
  const YOUNG_TYPES = [
    { role: 'techno', label: 'TECHNO', group: 'young', pitch: 380, headwear: 'bucket', hair: '#1d1c22', acc: '#2b2b34', top: '#1e1e24', bottom: '#23252c', skin: '#f1c27d', bag: true, charm: '#2ec4b6' },
    { role: 'sporty', label: 'SPORTY', group: 'young', pitch: 440, headwear: 'cap', hair: '#241a14', acc: '#2d6cdf', top: '#e65c4f', bottom: '#2b3240', skin: '#c68642', bag: true, item: 'phone' },
    { role: 'wave', label: 'WAVE', group: 'young', pitch: 410, headwear: 'short', hair: '#5a3a28', acc: '#a8324a', top: '#6d727d', bottom: '#2e313b', skin: '#ffdbac', coat: true, coatCol: '#8a8e99', scarf: true, tie: true },
    { role: 'styler', label: 'STYLER', group: 'young', pitch: 470, headwear: 'bob', hair: '#3b241d', acc: '#ff7aa2', top: '#3c3445', bottom: '#262b38', skin: '#e0ac69', jorts: true, tie: true, glasses: true, bag: true, charm: '#ff7aa2' },
    { role: 'punk', label: 'PUNK', group: 'young', pitch: 350, headwear: 'mohawk', hair: '#1c1b20', acc: '#ff4fa3', top: '#242329', bottom: '#343640', skin: '#ffdbac', item: 'bottle' },
    { role: 'sara', label: 'SARA', group: 'young', pitch: 520, headwear: 'bob', hair: '#4a2b1d', acc: '#ffbf00', top: '#e85d75', bottom: '#2f5d8a', skin: '#f1c27d', dress: true, item: 'tote' },
    { role: 'skater', label: 'SKATER', group: 'young', pitch: 455, headwear: 'cap', hair: '#221c18', acc: '#e74c3c', top: '#f4a259', bottom: '#3b5ba5', skin: '#8d5524', item: 'skate' },
  ];

  // Österreichische Oma (60 % der Älteren)
  const OMA_TYPE = {
    role: 'oma', label: 'OMA', group: 'elder_austrian', pitch: 540,
    headwear: 'bun', hair: '#d8d8de', acc: '#8e6bbf', top: '#7d5ba6', bottom: '#4d3e66',
    skin: '#f2cbb0', coat: true, coatCol: '#8a68b3', trolley: 'oma', trolleyCol: '#3867b5', slow: true,
  };

  // Konservative muslimische Nachbarn aus Neukölln (40 % der Älteren)
  const TEYZE_TYPES = [
    { role: 'teyze', label: 'TEYZE', group: 'elder_immigrant', pitch: 510, headwear: 'hijab', acc: '#b89c78', top: '#857766', bottom: '#473e34', skin: '#e6b894', coat: true, coatCol: '#918270', item: 'marketBag', slow: true },
    { role: 'teyze', label: 'TEYZE', group: 'elder_immigrant', pitch: 500, headwear: 'hijab', acc: '#6f3654', top: '#2b3d63', bottom: '#222b42', skin: '#dda882', coat: true, coatCol: '#324670', trolley: 'oma', trolleyCol: '#7b3a59', slow: true },
  ];
  const AMCA_TYPES = [
    { role: 'amca', label: 'AMCA', group: 'elder_immigrant', pitch: 310, headwear: 'takke', hair: '#c8ccd4', acc: '#f4f4f0', top: '#4a5568', bottom: '#2c313d', skin: '#deb089', beard: true, coat: true, coatCol: '#59657a', item: 'tesbih', slow: true, preferBench: true },
    { role: 'amca', label: 'AMCA', group: 'elder_immigrant', pitch: 295, headwear: 'flatcap', hair: '#b8bdc7', acc: '#4f463d', top: '#5a4a3f', bottom: '#33302c', skin: '#d8a57d', beard: true, coat: true, coatCol: '#69584c', item: 'cane', slow: true, preferBench: true },
  ];

  // Obdachloser Flaschensammler („Sandler“)
  const HOMELESS_TYPE = {
    kind: 'homeless', role: 'sandler', label: 'SANDLER', group: 'homeless', pitch: 270,
    headwear: 'beanie', hair: '#735842', acc: '#8c5332', top: '#4e5948', bottom: '#383d3a',
    skin: '#d9a47e', beard: true, coat: true, coatCol: '#5b6654', sleepingBag: true,
    trolley: 'pfand', slow: true,
  };

  /* ---------- Dialog-Texte (Wienerisch + Neuköllner Mischung, Option B) ---------- */
  const BUBBLES = {
    caught: ['OIDA!', 'HEAST, WOS WOA DES?!', 'GEH BITTE!', 'NA SERVAS!'],
    smell: ['PFUI TEIFE!', 'WER HOT DO GSCHASST?!', 'DES STINKT JO UR!', 'BAH, IS DES GRAUSIG!'],
    silent: ['A SCHLEICHA! I RIACH DES!', 'HEAST, DES WOARST DU, GEL?!', "DU WOARST DES! I HOB'S GRIACHN!"],
    burst: ['JESSASMARIA!', 'I GLAUB I STEH IM WOID!', 'NA BUMM, OIDA!'],
  };
  const MILD_GENERAL = [
    'HOPPALA! WER HOT DO A SCHASERL LOSSN?',
    'PFUI GACKI!',
    "WOS KA MIET' ZOIT, MUASS AUSSE!",
    'NA, HOST A LÜFTERL LOSSN?',
    "GSUND IS', GEL?",
    'JA WER WOA DENN DES, HM?',
  ];
  const MILD_TEYZE = ['ALLAH ALLAH, WER WOA DES?', 'TÖVBE TÖVBE!', 'AYIP, AYIP!'];
  const MILD_AMCA = ['MASCHALLAH, DES RIACHT ABA!', 'YALLAH, I GEH WEITA...'];
  const WARN_GENERAL = ['OIDA, WOS RIACHT DO SO?!', 'PFUI DEIXL!', 'HEAST, DO STINKT WOS!', 'NA GEH, DES IS JO GRAUSIG!'];
  const WARN_ELDER_IMM = ['ALLAH ALLAH, DES IS JO GRAUSIG!', 'HEAST, SCHÄM DI!'];
  const TECHNO_LINE = 'DES IS JA WIE IM BERGHAIN-KLO!';

  const BLAME_BYSTANDER = [
    'DES WOA SICHA DA SANDLER!',
    'OIDA, DA HAWERER DO STINKT SCHO WIEDA!',
    'GEH, SCHLEICH DI!',
  ];
  const HOMELESS_COMEBACK = [
    "I WOA'S NED, HEAST!",
    'DES WOA DE FESCHE DO!',
    'I RIACH NUR NOCH PFAND!',
  ];
  const REPEAT_CAUGHT = 'HEAST, DER IS SCHO WEG... DU WOARST DES!';

  function pickMildLine(n) {
    if (n.role === 'teyze') return G.pick(MILD_TEYZE);
    if (n.role === 'amca') return G.pick(MILD_AMCA);
    if (n.role === 'techno' && Math.random() < 0.45) return TECHNO_LINE;
    return G.pick(MILD_GENERAL);
  }

  function pickWarnLine(n) {
    if (n.group === 'elder_immigrant') return G.pick(WARN_ELDER_IMM);
    if (n.role === 'techno' && Math.random() < 0.35) return TECHNO_LINE;
    return G.pick(WARN_GENERAL);
  }

  function pickFinalLine(n, reason, recentBlame) {
    if (recentBlame && (reason === 'caught' || reason === 'smell' || reason === 'silent')) return REPEAT_CAUGHT;
    if (n.group === 'elder_immigrant' && reason !== 'burst') return G.pick(WARN_ELDER_IMM);
    return G.pick(BUBBLES[reason] || BUBBLES.caught);
  }

  function pickArchetype(allowHomeless, level) {
    if (allowHomeless) {
      const hChance = Math.min(0.26, 0.11 + level * 0.025);
      if (Math.random() < hChance) return HOMELESS_TYPE;
    }
    // ~32 % Ältere: 60 % österreichische Oma, 40 % Neuköllner muslimische Ältere
    if (Math.random() < 0.32) {
      if (Math.random() < 0.4) {
        return Math.random() < 0.5 ? G.pick(TEYZE_TYPES) : G.pick(AMCA_TYPES);
      }
      return OMA_TYPE;
    }
    return G.pick(YOUNG_TYPES);
  }

  function insideEscalator(x, y) {
    const E = G.ESCALATOR;
    return Math.abs(x - E.x) < E.w / 2 + 14 && Math.abs(y - E.y) < E.h / 2 + 12;
  }

  class Crowd {
    constructor() {
      this.reset();
    }

    reset() {
      this.list = [];
      this.spawnT = 1.8;
      this.homelessCd = 12;
      this.remarkCd = 0;
      this.lastBlameAt = -99;
    }

    params(level) {
      return {
        interval: Math.max(1.25, 3.8 - level * 0.38),
        max: Math.min(8, 3 + Math.floor((level + 1) / 2)),
        stopChance: Math.min(0.82, 0.46 + level * 0.06),
        waitMin: 2.3 + level * 0.22,
        waitMax: 4.8 + level * 0.44,
      };
    }

    hasHomeless() {
      return this.list.some((n) => n.kind === 'homeless');
    }

    spawn(level, forceType) {
      const p = this.params(level);
      const allowH = !this.hasHomeless() && this.homelessCd <= 0;
      const t = forceType || pickArchetype(allowH, level);
      const isHomeless = t.kind === 'homeless';
      if (isHomeless) this.homelessCd = 18;

      // Startpunkt: linker/rechter Bahnsteigrand oder Rolltreppe (nur normale NPCs)
      let x, y, dir, tx, ty;
      const useEsc = !isHomeless && Math.random() < 0.28;
      if (useEsc) {
        const right = Math.random() < 0.5;
        const ex = right ? G.ESCALATOR.rightExit : G.ESCALATOR.leftExit;
        x = ex.x;
        y = ex.y;
        dir = right ? 1 : -1;
      } else {
        dir = Math.random() < 0.5 ? 1 : -1;
        x = dir > 0 ? -42 : G.W + 42;
        y = G.rand(G.PLATFORM.walkTop + 8, G.PLATFORM.walkBot - 6);
      }

      // Zielpunkt zum Stehenbleiben oder Durchgehen
      let stopX = null, stopY = null;
      if (isHomeless || Math.random() < p.stopChance) {
        if (isHomeless && Math.random() < 0.55) {
          const bin = G.pick(G.BINS);
          stopX = bin.x + G.rand(-26, 26);
          stopY = G.clamp(bin.y + G.rand(6, 22), G.PLATFORM.walkTop + 8, G.PLATFORM.walkBot - 6);
        } else if (isHomeless) {
          const ang = G.rand(-Math.PI, Math.PI);
          const dist = G.rand(48, SCAPEGOAT_R - 14);
          stopX = G.ZONE.x + Math.cos(ang) * dist;
          stopY = G.clamp(G.ZONE.y + Math.sin(ang) * dist, G.PLATFORM.walkTop + 8, G.PLATFORM.walkBot - 6);
        } else if (t.preferBench && Math.random() < 0.45) {
          const bn = G.pick(G.BENCHES);
          stopX = bn.x + G.rand(-24, 24);
          stopY = bn.y + 18;
        } else if (Math.random() < 0.62) {
          const ang = G.rand(0, Math.PI * 2);
          const dist = G.rand(44, G.ZONE.r - 12);
          stopX = G.ZONE.x + Math.cos(ang) * dist;
          stopY = G.clamp(G.ZONE.y + Math.sin(ang) * dist, G.PLATFORM.walkTop + 8, G.PLATFORM.walkBot - 6);
        } else {
          stopX = G.rand(120, 840);
          stopY = G.rand(G.PLATFORM.walkTop + 8, G.PLATFORM.walkBot - 6);
        }
        if (insideEscalator(stopX, stopY)) stopY = 248;
      }

      // Ausgang nach dem Warten (Rand oder Rolltreppe)
      const exitEsc = !isHomeless && Math.random() < 0.25;
      const exitRight = Math.random() < 0.5;
      const exitTarget = exitEsc
        ? (exitRight ? G.ESCALATOR.rightExit : G.ESCALATOR.leftExit)
        : { x: (stopX !== null ? (Math.random() < 0.5 ? (dir > 0 ? G.W + 50 : -50) : (exitRight ? G.W + 50 : -50)) : (dir > 0 ? G.W + 50 : -50)), y: G.rand(G.PLATFORM.walkTop + 10, G.PLATFORM.walkBot - 8) };

      if (stopX !== null) {
        tx = stopX;
        ty = stopY;
      } else {
        tx = exitTarget.x;
        ty = exitTarget.y;
      }

      const id = t.role + '_' + (t.acc || '') + '_' + (t.coatCol || '');
      const hasDog = isHomeless && Math.random() < 0.55;
      const npc = Object.assign({}, t, {
        spriteId: id,
        x, y,
        dir,
        face: tx >= x ? 1 : -1,
        speed: (isHomeless ? 34 : t.slow ? 40 : 58) + G.rand(0, 26),
        phase: Math.random() * 6,
        seed: Math.random() * 6,
        state: 'walk', // walk | wait | exit
        stopX, stopY,
        tx, ty,
        exitTarget,
        exitEsc,
        waitT: isHomeless ? G.rand(3.8, 6.2) : G.rand(p.waitMin, p.waitMax),
        sick: 0,
        look: null,
        pointTo: null,
        pointT: 0,
        blamed: false,
        remarked: false,
        hasDog,
        dogX: x - dir * 24,
        dogY: y + 6,
        dogCol: G.pick(['#b8834a', '#5e4b3c', '#d4b483']),
      });
      this.list.push(npc);
      return npc;
    }

    isNear(n) {
      return n.kind !== 'homeless' && G.dist(n.x, n.y, G.ZONE.x, G.ZONE.y) < G.ZONE.r;
    }

    anyNear() {
      return this.list.some((n) => this.isNear(n));
    }

    /** Steht wer in der 2D-Duftwolke (Radius R)? */
    inSmell(n, R) {
      return n.kind !== 'homeless' && G.dist(n.x, n.y, G.ZONE.x, G.ZONE.y) < R;
    }

    anyInSmell(R) {
      return R > 0 && this.list.some((n) => this.inSmell(n, R));
    }

    /** Berechtigter Sandler in der Nähe (~100 px) für den Sündenbock-Effekt */
    scapegoat() {
      for (const n of this.list) {
        if (n.kind === 'homeless' && !n.blamed && G.dist(n.x, n.y, G.ZONE.x, G.ZONE.y) <= SCAPEGOAT_R) {
          return n;
        }
      }
      return null;
    }

    nearest(includeHomeless) {
      let best = null, d = Infinity;
      for (const n of this.list) {
        if (!includeHomeless && n.kind === 'homeless') continue;
        const dd = G.dist(n.x, n.y, G.ZONE.x, G.ZONE.y);
        if (dd < d && n.x > 20 && n.x < G.W - 20) {
          d = dd;
          best = n;
        }
      }
      return best || (includeHomeless ? null : this.nearest(true));
    }

    /** Sündenbock auslösen: Passant beschimpft Sandler, Sandler kontert & haut schneller ab */
    triggerScapegoat(sandler, timeNow, quiet) {
      sandler.blamed = true;
      sandler.state = 'exit';
      sandler.stopX = null;
      sandler.tx = sandler.x < G.ZONE.x ? -55 : G.W + 55;
      sandler.ty = sandler.y;
      sandler.speed = 92;
      this.lastBlameAt = timeNow;

      // Nächsten Passanten als Ankläger wählen
      let accuser = null, bestD = Infinity;
      for (const n of this.list) {
        if (n === sandler || n.kind === 'homeless') continue;
        const d = G.dist(n.x, n.y, sandler.x, sandler.y);
        if (d < bestD && n.x > 30 && n.x < G.W - 30) {
          bestD = d;
          accuser = n;
        }
      }
      if (accuser) {
        accuser.pointTo = sandler;
        accuser.pointT = 1.4;
        accuser.face = sandler.x >= accuser.x ? 1 : -1;
        G.Dialog.say(accuser, G.pick(BLAME_BYSTANDER), { kind: 'shout', color: '#d35400', life: 2.4, quiet });
      }
      G.Dialog.say(sandler, G.pick(HOMELESS_COMEBACK), { kind: 'speech', color: '#1b1b1b', life: 2.6, quiet });
    }

    update(dt, level, smell, smellR, frozen, gameTime) {
      this.remarkCd -= dt;
      this.homelessCd = Math.max(0, this.homelessCd - dt);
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
        if (n.pointT > 0) {
          n.pointT -= dt;
          if (n.pointT <= 0) n.pointTo = null;
        }

        if (n.look) {
          n.face = n.x < G.ZONE.x ? 1 : -1;
          continue;
        }

        if (!frozen && n.kind !== 'homeless' && smell > SMELL_MIN && this.inSmell(n, smellR)) {
          n.sick = 1.2;
          if (n.state === 'wait') n.waitT -= dt * 2;
          if (!n.remarked && this.remarkCd <= 0 && !G.Dialog.hasFinal() && !(gameTime - this.lastBlameAt < 2.2)) {
            n.remarked = true;
            this.remarkCd = 2.6;
            const strong = smell >= 0.45;
            G.Dialog.say(n, strong ? pickWarnLine(n) : pickMildLine(n), {
              kind: strong ? 'speech' : 'whisper',
              color: strong ? '#d35400' : '#2b2b2b',
              life: 2.5,
            });
          }
        }

        if (n.state === 'walk' || n.state === 'exit') {
          const hurry = n.blamed ? 1.5 : n.sick > 0 ? 1.55 : 1;
          const dx = n.tx - n.x, dy = n.ty - n.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 3) {
            const step = Math.min(dist, n.speed * hurry * dt);
            let nx = n.x + (dx / dist) * step;
            let ny = n.y + (dy / dist) * step;
            // Rolltreppe umgehen, außer beim Verlassen dorthin
            if (!n.exitEsc && insideEscalator(nx, ny)) {
              ny = Math.max(240, ny + 26 * dt);
            }
            // Spielerin leicht umrunden
            const pd = G.dist(nx, ny, G.ZONE.x, G.ZONE.y);
            if (pd < 28 && pd > 0.1) {
              ny += (ny >= G.ZONE.y ? 1 : -1) * 32 * dt;
            }
            n.x = nx;
            n.y = G.clamp(ny, G.PLATFORM.walkTop, G.PLATFORM.walkBot);
            if (Math.abs(dx) > 2) n.face = dx >= 0 ? 1 : -1;
            n.phase += dt * n.speed * hurry * 0.14;
          } else if (n.state === 'walk' && n.stopX !== null) {
            n.state = 'wait';
            n.stopX = null;
          } else {
            // Am Ausgang angekommen → entfernen
            this.list.splice(i, 1);
            continue;
          }

          if (n.x < -70 || n.x > G.W + 70) {
            this.list.splice(i, 1);
            continue;
          }
        } else {
          n.waitT -= dt;
          n.phase = 0;
          if (Math.random() < dt * 0.4) n.face = -n.face;
          if (n.waitT <= 0) {
            n.state = 'exit';
            n.tx = n.exitTarget.x;
            n.ty = n.exitTarget.y;
          }
        }

        // Hund folgt dem Sandler
        if (n.hasDog) {
          const goalX = n.x - n.face * 24;
          const goalY = G.clamp(n.y + 6, G.PLATFORM.walkTop, G.PLATFORM.walkBot);
          n.dogX += (goalX - n.dogX) * Math.min(1, dt * 4.5);
          n.dogY += (goalY - n.dogY) * Math.min(1, dt * 4.5);
        }
      }
    }

    /** Am Spielende: alle schauen sie an, der Nächste schreit */
    lookAll(reason, gameTime) {
      const faces = reason === 'smell' || reason === 'silent' ? ['sick'] : reason === 'burst' ? ['shock', 'laugh'] : ['shock', 'laugh', 'angry'];
      for (const n of this.list) n.look = G.pick(faces);
      const n = this.nearest(false);
      const recentBlame = (gameTime - this.lastBlameAt) <= 4.5;
      if (n) {
        G.Dialog.say(n, pickFinalLine(n, reason, recentBlame), {
          kind: 'shout',
          color: '#c1121f',
          final: true,
        });
      }
    }

    /** Einzeleinträge für Y-Sortierung mit Props & Spielerin sammeln */
    collectDrawables(t) {
      const out = [];
      for (const n of this.list) {
        if (n.hasDog) {
          out.push({
            y: n.dogY,
            draw: (ctx) => {
              const walking = n.state !== 'wait' && !n.look;
              const df = walking ? Math.floor(n.phase * 0.9) % 2 : 0;
              ctx.fillStyle = 'rgba(0,0,0,0.22)';
              G.ellipse(ctx, Math.round(n.dogX), Math.round(n.dogY + 1), 11, 4);
              G.Sprites.draw(ctx, G.Sprites.getDogSprite(df, n.dogCol), Math.round(n.dogX), Math.round(n.dogY), {
                flipX: n.face < 0, scale: G.PIX,
              });
            },
          });
        }
        out.push({
          y: n.y,
          draw: (ctx) => drawPerson(ctx, n, t),
        });
      }
      return out;
    }
  }

  function drawPerson(ctx, n, t) {
    const walking = (n.state === 'walk' || n.state === 'exit') && !n.look;
    const frame = walking ? Math.floor(n.phase) % 4 : 0;
    const breathe = !walking ? Math.round(Math.sin(t * 2 + n.seed)) * G.PIX * 0.5 : 0;
    const reaction = n.look || (n.sick > 0 ? 'sick' : null);
    const x = Math.round(n.x), y = Math.round(n.y + breathe);

    ctx.save();
    // Bodenschatten
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    G.ellipse(ctx, x, Math.round(n.y + 1), 16, 5);

    // Einkaufswagen hinter oder neben der Figur
    if (n.trolley) {
      const tx = x + n.face * 22;
      const sprT = G.Sprites.getTrolleySprite(n.trolley, n.trolleyCol);
      G.Sprites.draw(ctx, sprT, tx, y + 2, { flipX: n.face < 0, scale: G.PIX });
    }

    const spr = G.Sprites.getNpcSprite(n, frame, reaction);
    G.Sprites.draw(ctx, spr, x, y, { flipX: n.face < 0, scale: G.PIX });

    // Kleines Reaktions-Symbol über dem Kopf
    if (reaction) {
      G.drawFace(ctx, reaction, x, y - 84, 10);
    }
    ctx.restore();
  }

  G.Crowd = Crowd;
})();
