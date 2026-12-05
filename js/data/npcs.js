/* NPC-Archetypen (Berliner Street-Style, Oma, Neuköllner Ältere, Sandler).
 * Sämtliche Texte und Dialog-Pools liegen zentral in `js/data/lang/*.js` (via G.t / G.tp). */
(function () {
  'use strict';
  const G = window.G;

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

  if (G.registerNpc) {
    YOUNG_TYPES.concat([OMA_TYPE], TEYZE_TYPES, AMCA_TYPES, [HOMELESS_TYPE]).forEach(G.registerNpc);
  }

  function localizedRole(def) {
    if (!def || !def.role) return def;
    const translated = G.I18n && G.I18n.raw('npc.roles.' + def.role);
    return translated ? Object.assign({}, def, { label: translated }) : def;
  }

  function pickArchetype(allowHomeless, level) {
    let base;
    if (allowHomeless && Math.random() < Math.min(0.32, 0.16 + level * 0.03)) {
      base = HOMELESS_TYPE;
    } else if (Math.random() < 0.32) {
      if (Math.random() < 0.4) {
        base = Math.random() < 0.5 ? G.pick(TEYZE_TYPES) : G.pick(AMCA_TYPES);
      } else {
        base = OMA_TYPE;
      }
    } else {
      base = G.pick(YOUNG_TYPES);
    }
    return localizedRole(base);
  }

  function pickYoungGrumble(n) {
    if (n.role === 'techno' && Math.random() < 0.45) return G.t('npc.technoLine');
    if (n.role === 'rapper') return G.tp('npc.rapperMild');
    return G.tp('npc.youngGrumble');
  }

  function pickMildLine(n) {
    if (n.role === 'teyze') return G.tp('npc.mildTeyze');
    if (n.role === 'amca') return G.tp('npc.mildAmca');
    return G.tp('npc.mildGeneral');
  }

  function pickPointLine(n, hasSmell) {
    if (n.role === 'rapper') return G.tp(hasSmell ? 'npc.rapperPointSmell' : 'npc.rapperPointTaunt');
    if (n.group === 'elder_immigrant') return G.tp(hasSmell ? 'npc.pointElderImm' : 'npc.tauntElderImm');
    return G.tp(hasSmell ? 'npc.pointGeneral' : 'npc.tauntGeneral');
  }

  function pickWarnLine(n) {
    if (n.group === 'elder_immigrant') return G.tp('npc.warnElderImm');
    if (n.role === 'techno' && Math.random() < 0.35) return G.t('npc.technoLine');
    if (n.role === 'rapper') return G.tp('npc.rapperWarn');
    return G.tp('npc.warnGeneral');
  }

  function pickFinalLine(n, reason, recentBlame) {
    if (recentBlame && (reason === 'caught' || reason === 'smell' || reason === 'silent')) return G.t('npc.repeatCaught');
    if (n.group === 'elder_immigrant' && reason !== 'burst') return G.tp('npc.warnElderImm');
    if (n.role === 'rapper' && reason !== 'burst') return G.tp('npc.rapperFinal');
    const key = 'npc.bubbles.' + (G.I18n.raw('npc.bubbles.' + reason) ? reason : 'caught');
    return G.tp(key);
  }

  function pickWatchLine(n) {
    if (n.kind === 'homeless') return G.tp('npc.watchSandler');
    if (n.role === 'rapper') return G.tp('npc.watchRapper');
    if (n.group === 'elder_immigrant') return G.tp('npc.watchElderImm');
    if (n.group === 'young') return G.tp('npc.watchYoung');
    return G.tp('npc.watchGeneral');
  }

  const RAPPER_TYPE = YOUNG_TYPES.find((t) => t.role === 'rapper');

  G.NpcData = {
    get HOMELESS_TYPE() {
      return localizedRole(HOMELESS_TYPE);
    },
    get RAPPER_TYPE() {
      return localizedRole(RAPPER_TYPE);
    },
    pickArchetype,
    pickYoungGrumble,
    pickMildLine,
    pickPointLine,
    pickWarnLine,
    pickFinalLine,
    pickWatchLine,
    pickRapperBushido: () => G.tp('npc.rapperBushido'),
    pickHomelessComeback: () => G.tp('npc.homelessComeback'),
  };
})();
