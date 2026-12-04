/* Deutsches Sprachpaket (`de`): Standarddeutsch für Menüs/UI,
 * österreichischer Wiener Schmäh & Kreuzberger Kiez-Slang für In-Game-Dialoge. */
(function () {
  'use strict';
  const G = window.G;

  G.I18n.register('de', {
    meta: {
      locale: 'de-DE',
      htmlTitle: 'SCHAS-ALARM – S-Bahnhof Neukölln',
      canvasAria: 'SCHAS-ALARM Spielfeld',
    },

    ui: {
      rotateHint: 'BITTE HANDY QUER HALTEN!',
      back: 'ZURÜCK',
      backHint: 'Zurück zum Menü (Esc)',
      pause: 'PAUSE',
      pauseHint: 'Pause (P)',
      muteHint: 'Ton an/aus (M)',
      soundOn: 'TON: AN',
      soundOff: 'TON: AUS',
      fullscreen: 'VOLLBILD',
    },

    menu: {
      title: 'SCHAS-ALARM',
      tag: 'S-BAHNHOF NEUKÖLLN · BAHNSTEIG',
      intro: 'Sie wartet auf die S-Bahn und muss dringend einen fahren lassen. Aber bloß nicht, wenn jemand daneben steht – sonst wird es richtig peinlich!',
      howto1: '<b>LAUT:</b> <kbd>LEERTASTE</kbd> / rechte Seite <b>halten</b> → kräftig: geht schnell, riecht nur kurz. Steht jemand im <b class="red">Kreis</b> → <b>erwischt!</b>',
      howto2: '<b>LEISE:</b> <kbd>L</kbd> / <kbd>SHIFT</kbd> / linke Seite <b>halten</b> → leise: stumm, geht langsam, aber der <b>Gestank zieht weit</b>. Wer in der grünen Wolke steht, riecht es – nicht zu viel!',
      howto3: 'Fährt ein <b>Zug</b> durch, geht <b>alles</b>: laut und leise, kaum Gestank, <b>Punkte ×2</b>',
      howto4: 'Ist ein <b>Obdachloser</b> auf dem Bahnsteig, bekommt er die Schuld (<b>Sündenbock +500</b>)!',
      howto5: 'Bauchdruck <b>100 %</b> = sie <b>platzt</b>. Der Gestank bleibt eine Weile hängen.',
      howto6: 'Lange durchhalten = <b>Combo</b>. Die Anzeige verrät, wann der nächste Zug kommt.',
      start: 'LOS!',
      watch: 'ZÜGE SCHAUEN',
      board: 'BESTENLISTE',
      best: 'Rekord',
      worldBest: 'Weltrekord',
    },

    pause: {
      title: 'PAUSE',
      resume: 'WEITER',
      mainMenu: 'Hauptmenü',
    },

    over: {
      trainsLabel: 'ZÜGE ABGEWARTET',
      score: 'Punkte',
      best: 'Rekord',
      time: 'Zeit',
      level: 'Level',
      newRecord: '★ NEUER REKORD! ★',
      boardPrompt: 'Bestenliste:',
      namePlaceholder: 'DEIN NAME',
      save: 'EINTRAGEN',
      restart: 'NOCHMAL!',
      timeUnit: 's',
      reasons: {
        caught: {
          title: 'ERWISCHT!',
          text: 'Jemand stand direkt neben ihr – und weit und breit kein Zug, der das Geräusch übertönt hätte.',
        },
        smell: {
          title: 'AM GERUCH ERKANNT!',
          text: 'Die Geruchswolke hing noch in der Luft. Alle wussten sofort, wer es war.',
        },
        silent: {
          title: 'ZU VIEL GESCHLICHEN!',
          text: 'Leise war er zwar – aber wer daneben steht, riecht es trotzdem!',
        },
        burst: {
          title: 'GEPLATZT!',
          text: 'Sie konnte es nicht mehr halten … der ganze Bahnsteig hat es gehört!',
        },
      },
    },

    board: {
      title: 'BESTENLISTE',
      defaultSub: 'Top 10 am Bahnsteig',
      globalSub: 'Weltweite Top 10 (Cloudflare)',
      localSub: 'Lokale Top 10 auf diesem Gerät',
      colRank: '#',
      colName: 'Name',
      colScore: 'Punkte',
      colTrains: 'Züge',
      colTime: 'Zeit',
      empty: 'Noch keine Einträge — starte eine Runde!',
      saving: 'Wird gespeichert …',
      errInvalidName: 'Bitte 2–12 Zeichen eingeben.',
      errImplausible: 'Punktzahl ungültig.',
      errFailed: 'Speichern fehlgeschlagen.',
      rankPrefix: 'Platz {rank} — ',
      savedGlobal: 'in der Welt-Bestenliste gespeichert!',
      savedLocal: 'lokal gespeichert!',
    },

    hud: {
      score: 'PUNKTE',
      level: 'LEVEL',
      best: 'REKORD',
      pressure: 'BAUCHDRUCK',
      help: 'HILFE!',
      suspicion: 'VERDACHT',
      status: {
        free: 'FREI',
        train: 'JETZT!',
        ending: 'GLEICH WEG!',
        sniff: 'STINKT!',
        near: 'ACHTUNG!',
        announce: 'ZUG KOMMT',
      },
      levelTitle: 'LEVEL {level}',
      levelSubs: ['MEHR LEUTE!', 'STOSSZEIT!', 'WENIGER ZÜGE!', 'VOLLER BAHNSTEIG!', 'HOCHBETRIEB!'],
      pads: {
        silent: 'LEISE',
        silentSub: 'HALTEN · SCHLEICHER',
        loud: 'LAUT',
        loudSub: 'HALTEN · KRÄFTIG',
      },
      hint: {
        touch: 'LINKS HALTEN = LEISE  ·  RECHTS HALTEN = LAUT',
        desktop: 'LEERTASTE = LAUT  ·  L ODER SHIFT = LEISE',
        line1: 'LAUT: NUR WENN NIEMAND IM KREIS IST – ODER BEIM ZUG!',
        line2: 'LEISE: GEHT LANGSAM, RIECHT ABER WEIT – NICHT ZU VIEL!',
        line3: 'FÄHRT EIN ZUG DURCH, GEHT ALLES · OBDACHLOSER = SÜNDENBOCK!',
      },
    },

    game: {
      trainBonus: 'ZUGLÄRM X2',
      scapegoatBonus: 'SÜNDENBOCK +500',
      burstWord: 'BOOOM!',
    },

    train: {
      lines: ['S41 RING >', 'S42 RING >', 'S47 SPINDLER.', 'S46 WUSTERH.'],
      announceWarn: 'VORSICHT! ZUGDURCHFAHRT!',
      passingBanner: '>>> ZUGDURCHFAHRT >>>',
      etaPrefix: 'S41 RING  ·  IN ',
    },

    player: {
      label: 'SIE',
      growl: '*GRUMML*',
      soundWords: ['PRRT!', 'PFFFF', 'BRRAP!', 'PÖÖT!', 'SCHAS!', 'TRÖÖT!', 'BRRRT!'],
      silentWords: ['*PSSST*', '*FSSS*', '*SCHLEICH*'],
      thoughts: ['NUR NO A BISSL...', 'GLEI PLATZ I...', 'WO BLEIBT DA ZUG?!', 'HOIT NO AUS!'],
      doneLines: [
        'PUH! ENDLI VOABEI!',
        'GOTT SEI DANK, NO AMOI GUAT GANGA!',
        "SO, DES WOAR'S ENDLI!",
        'NA ENDLI! WOS FÜR A ERLÖSUNG!',
      ],
      cheerLines: [
        'MEI, DESWENG LIAB I DE SANDLER IN NEUKÖLLN SO!',
        'SO A MASL! I LIAB DE NEUKÖLLNER SANDLER EIFOCH!',
        'JÖSSAS, WIA FEIN - HOCH LEBN DE NEUKÖLLNER SANDLER!',
        'DANKE, MEI LIABA! DESWENG TAUGT MA NEUKÖLLN SO!',
        'MOI, SO A GLÜCK - DE SANDLER DO SAN EIFOCH GOLD WERT!',
      ],
    },

    npc: {
      roles: {
        techno: 'TECHNO',
        sporty: 'SPORTY',
        wave: 'WAVE',
        styler: 'STYLER',
        punk: 'PUNK',
        sara: 'SARA',
        skater: 'SKATER',
        rapper: 'RAPPER',
        oma: 'OMA',
        teyze: 'TEYZE',
        amca: 'AMCA',
        sandler: 'SANDLER',
      },
      bubbles: {
        caught: ['OIDA!', 'HEAST, WOS WOA DES?!', 'GEH BITTE!', 'NA SERVAS!'],
        smell: ['PFUI TEIFE!', 'WER HOT DO GSCHASST?!', 'DES STINKT JO UR!', 'BAH, IS DES GRAUSIG!'],
        silent: ['A SCHLEICHA! I RIACH DES!', 'HEAST, DES WOARST DU, GEL?!', "DU WOARST DES! I HOB'S GRIACHN!"],
        burst: ['JESSASMARIA!', 'I GLAUB I STEH IM WOID!', 'NA BUMM, OIDA!'],
      },
      mildGeneral: [
        'HOPPALA! WER HOT DO A SCHASERL LOSSN?',
        'PFUI GACKI!',
        "WOS KA MIET' ZOIT, MUASS AUSSE!",
        'NA, HOST A LÜFTERL LOSSN?',
        "GSUND IS', GEL?",
        'JA WER WOA DENN DES, HM?',
      ],
      mildTeyze: ['ALLAH ALLAH, WER WOA DES?', 'TÖVBE TÖVBE!', 'AYIP, AYIP!'],
      mildAmca: ['MASCHALLAH, DES RIACHT ABA!', 'YALLAH, I GEH WEITA...'],
      warnGeneral: ['OIDA, WOS RIACHT DO SO?!', 'PFUI DEIXL!', 'HEAST, DO STINKT WOS!', 'NA GEH, DES IS JO GRAUSIG!'],
      warnElderImm: ['ALLAH ALLAH, DES IS JO GRAUSIG!', 'HEAST, SCHÄM DI!'],
      technoLine: 'DES IS JA WIE IM BERGHAIN-KLO!',
      rapperMild: [
        'EY BRUDER, WAS STINKT HIER SO?!',
        'VALLA, MIR VERGEHT DER DÖNER!',
        'HAYDA, NICHT BEIM ESSEN, LAN!',
        'DIGGA, WAS FÜR EIN FILM IS DAS?!',
        'ABOW, EINFACH BEIM DÖNER...',
      ],
      rapperWarn: [
        'VALLA KRISE! MEIN DÖNER, BRUDER!',
        'EY HABIBI, BIST DU DES WAHNSINNS?!',
        'LAN, LUFT BLEIBT WEG! YUH BE!',
      ],
      rapperFinal: [
        'VALLA ERWISCHT! KOMPLETT EHRENLOS!',
        'EY BRUDER, GEHT GAR NICHT, LAN!',
      ],
      rapperPointSmell: [
        'EY BRUDER, VALLA DER DA WAR DAS!',
        'SAFE DER TYP MIT DEM WAGEN, LAN!',
      ],
      rapperPointTaunt: [
        'HAYDE BRUDER, SCHIEB AB!',
        'ABOW, CHECKT MAL SEINEN WAGEN...',
      ],
      youngGrumble: [
        'BAH, WOS RIACHT DO SO?!',
        'OIDA, PFUI!',
        'HEAST, GRAUSIG...',
        'WER STINKT DO SO?!',
        'NA GEH, OIDA...',
        'PUH, WOS IS DES?!',
      ],
      pointElderImm: [
        'TÖVBE TÖVBE, DES WOA SICHA ER!',
        'ALLAH ALLAH, SCHAU DEN ON!',
        'AYIP, YALLAH WEG MIT DEIM WAGAL!',
      ],
      pointGeneral: [
        'DES WOA SICHA DA SANDLER!',
        'SCHAU DEN ON, DA HAWERER WAR DES!',
        'GEH, SCHLEICH DI MIT DEIM WAGAL!',
      ],
      tauntElderImm: [
        'AYIP, KRAM NED IM MÜLL!',
        'TÖVBE, SCHAU DEN HAWERER ON!',
      ],
      tauntGeneral: [
        'SCHLEICH DI MIT DEIM WAGAL!',
        'GEH WEIDA, HAWERER!',
      ],
      homelessComeback: [
        'SCHEISS KAPITALISMUS! IMMER AUF DIE KLOAN!',
        'DRECKS-KAPITALISMUS! I HOB NUR PFAND GSUACHT!',
        "SO A SCHEISS-SYSTEM, IMMER KRIEGT'S DA SANDLER!",
        'OIDA, DES SCHEISS-SYSTEM IS SO HINIG!',
      ],
      repeatCaught: 'HEAST, DER IS SCHO WEG... DU WOARST DES!',
    },
  });
})();
