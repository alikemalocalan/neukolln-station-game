/* Pure Daten: NPC-Profile (Berliner Street-Style, Oma, Neuköllner Ältere, Sandler)
 * und alle Dialekt-/Kiez-Dialogpools an einem zentralen Ort. */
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

  G.NpcData = {
    HOMELESS_TYPE,
    pickArchetype,
    pickYoungGrumble,
    pickMildLine,
    pickPointLine,
    pickWarnLine,
    pickFinalLine,
    pickHomelessComeback: () => G.pick(HOMELESS_COMEBACK),
  };
})();
