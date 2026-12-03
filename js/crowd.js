/* Leute auf dem Bahnsteig (Seitenansicht entlang G.FLOOR_Y, Hi-Bit PNG Sprite Sheets):
 * Berliner Street-Style, Neuköllner Nachbarn (40 % muslimische Ältere),
 * obdachloser Flaschensammler („Sandler“) als Sündenbock + Hund. */
(function () {
  'use strict';
  const G = window.G;

  const SMELL_MIN = (G.SMELL_MIN = 0.12);
  const SCAPEGOAT_R = 135;

  const YOUNG_TYPES = [
    { sheet: 'npc_techno', role: 'techno', label: 'TECHNO', group: 'young', pitch: 380 },
    { sheet: 'npc_sporty', role: 'sporty', label: 'SPORTY', group: 'young', pitch: 440 },
    { sheet: 'npc_wave', role: 'wave', label: 'WAVE', group: 'young', pitch: 410 },
    { sheet: 'npc_styler', role: 'styler', label: 'STYLER', group: 'young', pitch: 470 },
    { sheet: 'npc_punk', role: 'punk', label: 'PUNK', group: 'young', pitch: 350 },
    { sheet: 'npc_sara', role: 'sara', label: 'SARA', group: 'young', pitch: 520 },
    { sheet: 'npc_skater', role: 'skater', label: 'SKATER', group: 'young', pitch: 455 },
  ];

  const OMA_TYPE = {
    sheet: 'npc_oma', role: 'oma', label: 'OMA', group: 'elder_austrian', pitch: 540,
    trolleyIdx: 1, slow: true,
  };

  // Konservative muslimische Nachbarn aus Neukölln (40 % der Älteren)
  const TEYZE_TYPES = [
    { sheet: 'npc_teyze1', role: 'teyze', label: 'TEYZE', group: 'elder_immigrant', pitch: 510, slow: true },
    { sheet: 'npc_teyze2', role: 'teyze', label: 'TEYZE', group: 'elder_immigrant', pitch: 500, trolleyIdx: 2, slow: true },
    { sheet: 'npc_teyze3', role: 'teyze', label: 'TEYZE', group: 'elder_immigrant', pitch: 505, slow: true },
  ];
  const AMCA_TYPES = [
    { sheet: 'npc_amca1', role: 'amca', label: 'AMCA', group: 'elder_immigrant', pitch: 310, slow: true },
    { sheet: 'npc_amca2', role: 'amca', label: 'AMCA', group: 'elder_immigrant', pitch: 295, slow: true },
  ];

  const HOMELESS_TYPE = {
    sheet: 'npc_sandler', kind: 'homeless', role: 'sandler', label: 'SANDLER', group: 'homeless', pitch: 270,
    trolleyIdx: 0, slow: true,
  };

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
  const YOUNG_GRUMBLE = [
    'BAH, WOS RIACHT DO SO?!',
    'OIDA, PFUI!',
    'HEAST, GRAUSIG...',
    'WER STINKT DO SO?!',
    'NA GEH, OIDA...',
    'PUH, WOS IS DES?!',
  ];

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

  function pickYoungGrumble(n) {
    if (n.role === 'techno' && Math.random() < 0.45) return TECHNO_LINE;
    return G.pick(YOUNG_GRUMBLE);
  }

  function pickMildLine(n) {
    if (n.role === 'teyze') return G.pick(MILD_TEYZE);
    if (n.role === 'amca') return G.pick(MILD_AMCA);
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
      const hChance = Math.min(0.24, 0.1 + level * 0.025);
      if (Math.random() < hChance) return HOMELESS_TYPE;
    }
    if (Math.random() < 0.32) {
      if (Math.random() < 0.4) {
        return Math.random() < 0.5 ? G.pick(TEYZE_TYPES) : G.pick(AMCA_TYPES);
      }
      return OMA_TYPE;
    }
    return G.pick(YOUNG_TYPES);
  }

  class Crowd {
    constructor() {
      this.reset();
    }

    reset() {
      this.list = [];
      this.spawnT = 2.2;
      this.homelessCd = 18;
      this.remarkCd = 0;
      this.lastBlameAt = -99;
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

    hasHomeless() {
      return this.list.some((n) => n.kind === 'homeless');
    }

    spawn(level, forceType) {
      const p = this.params(level);
      const allowH = !this.hasHomeless() && this.homelessCd <= 0;
      const t = forceType || pickArchetype(allowH, level);
      const isHomeless = t.kind === 'homeless';
      if (isHomeless) this.homelessCd = 18;

      const useEsc = !isHomeless && Math.random() < 0.25;
      const dir = useEsc ? (Math.random() < 0.65 ? -1 : 1) : (Math.random() < 0.5 ? 1 : -1);
      const startX = useEsc ? G.ESCALATOR_X : (dir > 0 ? -60 : G.W + 60);

      let stopX = null;
      if (isHomeless || Math.random() < p.stopChance) {
        if (isHomeless && Math.random() < 0.55) {
          stopX = G.BIN_X + G.rand(-18, 18);
        } else if (isHomeless) {
          const side = Math.random() < 0.5 ? -1 : 1;
          stopX = G.ZONE.x + side * G.rand(55, SCAPEGOAT_R - 18);
        } else if (Math.random() < 0.6) {
          const side = Math.random() < 0.5 ? -1 : 1;
          stopX = G.ZONE.x + side * G.rand(55, G.ZONE.r - 15);
        } else {
          stopX = G.rand(130, 830);
        }
        if ((dir > 0 && stopX < startX) || (dir < 0 && stopX > startX)) stopX = null;
      }

      const hasDog = isHomeless && Math.random() < 0.55;
      const npc = Object.assign({}, t, {
        x: startX,
        y: G.FLOOR_Y,
        headH: 170,
        dir,
        face: dir,
        speed: (isHomeless ? 36 : t.slow ? 40 : 58) + G.rand(0, 32),
        phase: Math.random() * 6,
        seed: Math.random() * 6,
        state: 'walk',
        stopX,
        waitT: isHomeless ? G.rand(3.8, 6.2) : G.rand(p.waitMin, p.waitMax),
        sick: 0,
        look: null,
        pointTo: null,
        pointT: 0,
        blamed: false,
        remarked: false,
        hasDog,
        dogX: startX - dir * 50,
      });
      this.list.push(npc);
      return npc;
    }

    isNear(n) {
      return n.kind !== 'homeless' && Math.abs(n.x - G.ZONE.x) < G.ZONE.r;
    }

    anyNear() {
      return this.list.some((n) => this.isNear(n));
    }

    inSmell(n, R) {
      return n.kind !== 'homeless' && Math.abs(n.x - G.ZONE.x) < R;
    }

    anyInSmell(R) {
      return R > 0 && this.list.some((n) => this.inSmell(n, R));
    }

    scapegoat() {
      for (const n of this.list) {
        if (n.kind === 'homeless' && !n.blamed && Math.abs(n.x - G.ZONE.x) <= SCAPEGOAT_R) {
          return n;
        }
      }
      return null;
    }

    nearest(includeHomeless) {
      let best = null, d = Infinity;
      for (const n of this.list) {
        if (!includeHomeless && n.kind === 'homeless') continue;
        const dd = Math.abs(n.x - G.ZONE.x);
        if (dd < d && n.x > 20 && n.x < G.W - 20) {
          d = dd;
          best = n;
        }
      }
      return best || (includeHomeless ? null : this.nearest(true));
    }

    triggerScapegoat(sandler, timeNow, quiet) {
      sandler.blamed = true;
      sandler.state = 'walk';
      sandler.stopX = null;
      sandler.dir = sandler.x < G.ZONE.x ? -1 : 1;
      sandler.face = sandler.dir;
      sandler.speed = 96;
      this.lastBlameAt = timeNow;

      let accuser = null, bestD = Infinity;
      for (const n of this.list) {
        if (n === sandler || n.kind === 'homeless') continue;
        const d = Math.abs(n.x - sandler.x);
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
        if (!frozen && n.kind !== 'homeless' && this.inSmell(n, smellR)) {
          if (smell > SMELL_MIN) {
            n.sick = 1.2;
            if (n.state === 'wait') n.waitT -= dt * 2;
          }
          const noFinal = !G.Dialog.hasFinal() && !(gameTime - this.lastBlameAt < 2.2);
          // Nicht-Ältere grummeln sofort in einer Box, sobald sie auch nur leicht was riechen
          if (n.group === 'young' && smell > 0.04 && !n.remarked && noFinal) {
            n.remarked = true;
            const strong = smell >= 0.45;
            G.Dialog.say(n, strong ? pickWarnLine(n) : pickYoungGrumble(n), {
              kind: 'speech',
              color: strong ? '#d35400' : '#2b2b2b',
              life: 2.3,
            });
          } else if (n.group !== 'young' && smell > SMELL_MIN && !n.remarked && this.remarkCd <= 0 && noFinal) {
            n.remarked = true;
            this.remarkCd = 2.5;
            const strong = smell >= 0.45;
            G.Dialog.say(n, strong ? pickWarnLine(n) : pickMildLine(n), {
              kind: 'speech',
              color: strong ? '#d35400' : '#2b2b2b',
              life: 2.4,
            });
          }
        }
        if (n.state === 'walk') {
          const hurry = n.blamed ? 1.55 : n.sick > 0 ? 1.6 : 1;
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
          if (Math.random() < dt * 0.4) n.face = -n.face;
          if (n.waitT <= 0) {
            n.state = 'walk';
            n.face = n.dir;
          }
        }
        if (n.hasDog) {
          const goalX = n.x - n.face * 50;
          n.dogX += (goalX - n.dogX) * Math.min(1, dt * 4.5);
        }
      }
    }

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

    draw(ctx, t) {
      for (const n of this.list) {
        if (n.hasDog) {
          const walking = n.state === 'walk' && !n.look;
          const df = walking ? 1 + (Math.floor(n.phase * 0.9) % 2) : 0;
          ctx.fillStyle = 'rgba(22, 16, 32, 0.24)';
          G.ellipse(ctx, Math.round(n.dogX), G.FLOOR_Y + 1, 16, 4);
          G.Sprites.drawFrame(ctx, 'npc_dog', df, Math.round(n.dogX), G.FLOOR_Y, {
            flipX: n.face < 0, scale: G.PIX,
          });
        }
        drawPerson(ctx, n, t);
      }
    }
  }

  function drawPerson(ctx, n, t) {
    const walking = n.state === 'walk' && !n.look;
    const frame = n.pointTo ? 5 : walking ? (1 + (Math.floor(n.phase) % 4)) : 0;
    const reaction = n.look || (n.sick > 0 ? 'sick' : null);
    const x = Math.round(n.x);

    ctx.save();
    ctx.fillStyle = 'rgba(22, 16, 32, 0.25)';
    G.ellipse(ctx, x, G.FLOOR_Y + 1, 24, 5);

    if (n.trolleyIdx !== undefined) {
      const tx = x + n.face * (n.trolleyIdx === 0 ? 42 : -30);
      G.Sprites.drawFrame(ctx, 'trolleys', n.trolleyIdx, tx, G.FLOOR_Y, {
        flipX: n.face < 0, scale: G.PIX,
      });
    }

    G.Sprites.drawFrame(ctx, n.sheet, frame, x, G.FLOOR_Y, {
      flipX: n.face < 0, scale: G.PIX,
    });

    if (reaction) {
      G.drawFace(ctx, reaction, x, G.FLOOR_Y - 174, 13);
    }
    ctx.restore();
  }

  G.Crowd = Crowd;
})();
