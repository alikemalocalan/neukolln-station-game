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
    { sheet: 'npc_rapper', role: 'rapper', label: 'RAPPER', group: 'young', pitch: 325, eatAnim: true },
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
  const RAPPER_MILD = [
    'EY BRUDER, WAS STINKT HIER SO?!',
    'VALLA, MIR VERGEHT DER DÖNER!',
    'HAYDA, NICHT BEIM ESSEN, LAN!',
    'DIGGA, WAS FÜR EIN FILM IS DAS?!',
    'ABOW, EINFACH BEIM DÖNER...',
  ];
  const RAPPER_WARN = [
    'VALLA KRISE! MEIN DÖNER, BRUDER!',
    'EY HABIBI, BIST DU DES WAHNSINNS?!',
    'LAN, LUFT BLEIBT WEG! YUH BE!',
  ];
  const RAPPER_FINAL = [
    'VALLA ERWISCHT! KOMPLETT EHRENLOS!',
    'EY BRUDER, GEHT GAR NICHT, LAN!',
  ];
  const RAPPER_POINT_SMELL = [
    'EY BRUDER, VALLA DER DA WAR DAS!',
    'SAFE DER TYP MIT DEM WAGEN, LAN!',
  ];
  const RAPPER_POINT_TAUNT = [
    'HAYDE BRUDER, SCHIEB AB!',
    'ABOW, CHECKT MAL SEINEN WAGEN...',
  ];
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
  const POINT_ELDER_IMM = [
    'TÖVBE TÖVBE, DES WOA SICHA ER!',
    'ALLAH ALLAH, SCHAU DEN ON!',
    'AYIP, YALLAH WEG MIT DEIM WAGAL!',
  ];
  const POINT_GENERAL = [
    'DES WOA SICHA DA SANDLER!',
    'SCHAU DEN ON, DA HAWERER WAR DES!',
    'GEH, SCHLEICH DI MIT DEIM WAGAL!',
  ];
  const TAUNT_ELDER_IMM = [
    'AYIP, KRAM NED IM MÜLL!',
    'TÖVBE, SCHAU DEN HAWERER ON!',
  ];
  const TAUNT_GENERAL = [
    'SCHLEICH DI MIT DEIM WAGAL!',
    'GEH WEIDA, HAWERER!',
  ];
  const HOMELESS_COMEBACK = [
    'SCHEISS KAPITALISMUS! IMMER AUF DIE KLOAN!',
    'DRECKS-KAPITALISMUS! I HOB NUR PFAND GSUACHT!',
    "SO A SCHEISS-SYSTEM, IMMER KRIEGT'S DA SANDLER!",
    'OIDA, DES SCHEISS-SYSTEM IS SO HINIG!',
  ];
  const REPEAT_CAUGHT = 'HEAST, DER IS SCHO WEG... DU WOARST DES!';

  function pickYoungGrumble(n) {
    if (n.role === 'techno' && Math.random() < 0.45) return TECHNO_LINE;
    if (n.role === 'rapper') return G.pick(RAPPER_MILD);
    return G.pick(YOUNG_GRUMBLE);
  }

  function pickMildLine(n) {
    if (n.role === 'teyze') return G.pick(MILD_TEYZE);
    if (n.role === 'amca') return G.pick(MILD_AMCA);
    return G.pick(MILD_GENERAL);
  }

  function pickPointLine(n, hasSmell) {
    if (n.role === 'rapper') return G.pick(hasSmell ? RAPPER_POINT_SMELL : RAPPER_POINT_TAUNT);
    if (n.group === 'elder_immigrant') return G.pick(hasSmell ? POINT_ELDER_IMM : TAUNT_ELDER_IMM);
    return G.pick(hasSmell ? POINT_GENERAL : TAUNT_GENERAL);
  }

  function pickWarnLine(n) {
    if (n.group === 'elder_immigrant') return G.pick(WARN_ELDER_IMM);
    if (n.role === 'techno' && Math.random() < 0.35) return TECHNO_LINE;
    if (n.role === 'rapper') return G.pick(RAPPER_WARN);
    return G.pick(WARN_GENERAL);
  }

  function pickFinalLine(n, reason, recentBlame) {
    if (recentBlame && (reason === 'caught' || reason === 'smell' || reason === 'silent')) return REPEAT_CAUGHT;
    if (n.group === 'elder_immigrant' && reason !== 'burst') return G.pick(WARN_ELDER_IMM);
    if (n.role === 'rapper' && reason !== 'burst') return G.pick(RAPPER_FINAL);
    return G.pick(BUBBLES[reason] || BUBBLES.caught);
  }

  function pickArchetype(allowHomeless, level) {
    if (allowHomeless) {
      const hChance = Math.min(0.32, 0.16 + level * 0.03);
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
      this.homelessCd = 14;
      this.homelessCount = 0;
      this.remarkCd = 0;
      this.tauntCd = 0;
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
      const t = forceType === 'homeless' ? HOMELESS_TYPE : (forceType || pickArchetype(allowH, level));
      const isHomeless = t.kind === 'homeless';
      if (isHomeless) {
        this.homelessCd = 14;
        this.homelessCount++;
      }

      const useEsc = !isHomeless && Math.random() < 0.25;
      // Sandler kommt von links, checkt den orangenen Mülleimer und schiebt weiter
      const dir = isHomeless ? 1 : useEsc ? (Math.random() < 0.65 ? -1 : 1) : (Math.random() < 0.5 ? 1 : -1);
      const startX = useEsc ? G.ESCALATOR_X : (dir > 0 ? -60 : G.W + 60);

      let stopX = null;
      if (isHomeless) {
        stopX = G.BIN_X + 26;
      } else if (Math.random() < p.stopChance) {
        if (Math.random() < 0.6) {
          const side = Math.random() < 0.5 ? -1 : 1;
          stopX = G.ZONE.x + side * G.rand(55, G.ZONE.r - 15);
        } else {
          stopX = G.rand(130, 830);
        }
        if ((dir > 0 && stopX < startX) || (dir < 0 && stopX > startX)) stopX = null;
      }

      const hasDog = isHomeless && Math.random() < 0.55;
      const getsBottle = isHomeless && (this.homelessCount % 2 === 1);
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
        getsBottle,
        checkedBin: false,
        binT: 0,
        parkedCartX: null,
        eating: false,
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
        if (n.kind === 'homeless' && !n.blamed && n.x > 25 && n.x < G.W - 25) {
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
      sandler.parkedCartX = null;
      sandler.dir = sandler.x < G.ZONE.x ? -1 : 1;
      sandler.face = sandler.dir;
      sandler.speed = 74;
      this.lastBlameAt = timeNow;

      const others = this.list
        .filter((n) => n !== sandler && n.kind !== 'homeless' && n.x > 30 && n.x < G.W - 30)
        .sort((a, b) => Math.abs(a.x - sandler.x) - Math.abs(b.x - sandler.x));
      for (let i = 0; i < Math.min(2, others.length); i++) {
        const b = others[i];
        b.pointTo = sandler;
        b.pointT = 2.4;
        b.face = sandler.x >= b.x ? 1 : -1;
        b.remarked = true;
        if (i === 0) {
          G.Dialog.say(b, pickPointLine(b, true), { kind: 'shout', color: '#d35400', life: 3.0, rate: 18, quiet });
        }
      }
      G.Dialog.say(sandler, G.pick(HOMELESS_COMEBACK), {
        kind: 'speech', color: '#1b1b1b', life: 3.2, rate: 14, delay: 0.45, quiet,
      });
    }

    update(dt, level, smell, smellR, frozen, gameTime) {
      this.remarkCd -= dt;
      this.tauntCd = Math.max(0, this.tauntCd - dt);
      this.homelessCd = Math.max(0, this.homelessCd - dt);
      if (!frozen) {
        const p = this.params(level);
        this.spawnT -= dt;
        if (this.spawnT <= 0) {
          if (this.list.length < p.max) this.spawn(level);
          this.spawnT = p.interval * G.rand(0.7, 1.3);
        }
      }

      const activeSandler = this.list.find(
        (s) => s.kind === 'homeless' && !s.blamed && s.x > 30 && s.x < G.W - 30
      ) || null;
      const pointAtSandler = (n, hasSmell) => {
        if (!activeSandler) return;
        n.pointTo = activeSandler;
        n.pointT = 1.8;
        n.face = activeSandler.x >= n.x ? 1 : -1;
        G.Dialog.say(n, pickPointLine(n, hasSmell), {
          kind: 'speech',
          color: hasSmell ? '#d35400' : '#2b2b2b',
          life: 2.5,
        });
      };

      for (let i = this.list.length - 1; i >= 0; i--) {
        const n = this.list[i];
        n.sick = Math.max(0, n.sick - dt);
        if (n.pointT > 0) {
          n.pointT -= dt;
          if (n.pointTo) n.face = n.pointTo.x >= n.x ? 1 : -1;
          if (n.pointT <= 0) n.pointTo = null;
        }
        if (n.look) {
          n.face = n.x < G.ZONE.x ? 1 : -1;
          continue;
        }
        const noFinal = !G.Dialog.hasFinal() && !(gameTime - this.lastBlameAt < 2.2);
        if (!frozen && n.kind !== 'homeless' && this.inSmell(n, smellR)) {
          if (smell > SMELL_MIN) {
            n.sick = 1.2;
            if (n.state === 'wait') n.waitT -= dt * 2;
          }
          const isElder = n.group !== 'young';
          // Ältere reagieren besonders empfindlich (>0.02) und grummeln sofort; ist ein Sandler da, zeigen sie auf ihn
          const sens = isElder ? 0.02 : 0.04;
          if (smell > sens && !n.remarked && noFinal) {
            n.remarked = true;
            if (activeSandler && Math.abs(activeSandler.x - n.x) < 380) {
              pointAtSandler(n, true);
            } else {
              const strong = smell >= 0.45;
              const line = isElder
                ? (strong ? pickWarnLine(n) : pickMildLine(n))
                : (strong ? pickWarnLine(n) : pickYoungGrumble(n));
              G.Dialog.say(n, line, {
                kind: 'speech',
                color: strong ? '#d35400' : '#2b2b2b',
                life: 2.4,
              });
            }
          }
        } else if (!frozen && activeSandler && n.kind !== 'homeless' && !n.remarked && !n.pointTo && this.tauntCd <= 0 && noFinal) {
          // Auch ohne Gstank: Wenn ein Sandler im Sichtfeld ist, zeigen Passanten/Ältere auf ihn & werfen einen Spruch
          const dist = Math.abs(activeSandler.x - n.x);
          const chance = n.group !== 'young' ? 0.65 : 0.3;
          if (dist > 36 && dist < 210 && n.x > 40 && n.x < G.W - 40 && Math.random() < dt * chance) {
            n.remarked = true;
            this.tauntCd = 4.5;
            pointAtSandler(n, false);
          }
        }
        if (n.state === 'walk') {
          if (n.pointTo && !n.blamed) {
            n.phase = 0;
          } else {
            const hurry = n.blamed ? 1.55 : n.sick > 0 ? 1.6 : 1;
            n.x += n.dir * n.speed * hurry * dt;
            n.phase += dt * n.speed * hurry * 0.13;
            if (n.stopX !== null && (n.dir > 0 ? n.x >= n.stopX : n.x <= n.stopX)) {
              n.x = n.stopX;
              n.stopX = null;
              if (n.kind === 'homeless' && !n.blamed && !n.checkedBin) {
                n.checkedBin = true;
                n.state = 'bin';
                n.binT = 0;
                n.face = -1;
                n.parkedCartX = n.x + 46;
              } else {
                n.state = 'wait';
                if (n.eatAnim) n.eating = Math.random() < 0.8;
              }
            }
            if (n.x < -90 || n.x > G.W + 90) this.list.splice(i, 1);
          }
        } else if (n.state === 'bin') {
          n.binT += dt;
          n.phase = 0;
          n.face = -1;
          const dur = n.getsBottle ? 3.2 : 2.1;
          if (n.binT >= dur) {
            n.state = 'walk';
            n.face = n.dir;
            n.parkedCartX = null;
          }
        } else {
          n.waitT -= dt;
          n.phase = 0;
          if (n.trolleyIdx !== 0 && !n.pointTo && Math.random() < dt * 0.4) n.face = -n.face;
          if (n.waitT <= 0) {
            n.state = 'walk';
            n.face = n.dir;
            n.eating = false;
          }
        }
        if (n.hasDog) {
          const parked = n.parkedCartX !== null && n.parkedCartX !== undefined;
          const goalX = parked ? n.parkedCartX + 42 : n.x - n.face * 50;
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
    let frame = 0;
    if (n.pointTo) {
      frame = 5;
    } else if (n.state === 'bin' && !n.look) {
      // Mülleimer wühlen (6/7), dann jeder 2. Sandler grüne Flasche (8) hochhalten
      if (n.getsBottle && n.binT >= 1.55 && n.binT < 2.85) frame = 8;
      else if (n.binT >= (n.getsBottle ? 2.85 : 1.75)) frame = 0;
      else frame = 6 + (Math.floor(n.binT * 4) % 2);
    } else if (n.eating && n.state === 'wait' && !n.look) {
      frame = 6 + (Math.floor(t * 3.2) % 2);
    } else if (walking) {
      frame = 1 + (Math.floor(n.phase) % 4);
    }
    const reaction = n.look || (n.sick > 0 ? 'sick' : null);
    const x = Math.round(n.x);

    ctx.save();
    ctx.fillStyle = 'rgba(22, 16, 32, 0.25)';
    G.ellipse(ctx, x, G.FLOOR_Y + 1, 24, 5);

    if (n.trolleyIdx !== undefined) {
      const parked = n.parkedCartX !== null && n.parkedCartX !== undefined;
      const tx = parked ? Math.round(n.parkedCartX) : x + n.face * (n.trolleyIdx === 0 ? 46 : -30);
      G.Sprites.drawFrame(ctx, 'trolleys', n.trolleyIdx, tx, G.FLOOR_Y, {
        flipX: parked ? false : n.face < 0, scale: G.PIX,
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
