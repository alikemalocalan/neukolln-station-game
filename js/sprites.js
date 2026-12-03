/* Palette-indizierte Pixel-Art-Sprites (kompiliert in Offscreen-Canvases, gecacht).
 * Stil: dunkle Umrandung, 3-4 Farbstufen pro Material, Craftpix-inspirierte 3/4-Draufsicht. */
(function () {
  'use strict';
  const G = window.G;

  const cache = new Map();
  const OUTLINE = '#18141c';

  /** Farbrampe aus einer Basisfarbe erzeugen (Schatten, Mittel, Licht) */
  function ramp(hex, hiAmt, shAmt) {
    return {
      hi: G.mixColor(hex, '#fff8e8', hiAmt !== undefined ? hiAmt : 0.28),
      mid: hex,
      sh: G.mixColor(hex, '#141020', shAmt !== undefined ? shAmt : 0.34),
    };
  }

  /** String-Raster + Palette in ein Offscreen-Canvas kompilieren */
  function compile(id, rows, pal) {
    let pk = '';
    const keys = Object.keys(pal).sort();
    for (let i = 0; i < keys.length; i++) pk += keys[i] + '=' + pal[keys[i]] + ';';
    const key = id + '|' + pk;
    let entry = cache.get(key);
    if (entry) return entry;
    if (cache.size > 1200) cache.clear();

    const h = rows.length;
    let w = 0;
    for (let r = 0; r < h; r++) if (rows[r].length > w) w = rows[r].length;
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, w);
    cv.height = Math.max(1, h);
    const x = cv.getContext('2d');
    for (let r = 0; r < h; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.' || ch === ' ') continue;
        const col = pal[ch];
        if (!col) continue;
        x.fillStyle = col;
        x.fillRect(c, r, 1, 1);
      }
    }
    entry = { cv, w, h };
    cache.set(key, entry);
    return entry;
  }

  /** Sprite in Welt- oder Logik-Koordinaten zeichnen (Anker: unten Mitte) */
  function draw(ctx, spr, x, y, opts) {
    opts = opts || {};
    const sc = opts.scale || G.PIX;
    const w = spr.w * sc, h = spr.h * sc;
    const ax = opts.anchorX !== undefined ? opts.anchorX : 0.5;
    const ay = opts.anchorY !== undefined ? opts.anchorY : 1;
    const dx = Math.round(x - w * ax);
    const dy = Math.round(y - h * ay);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (opts.flipX) {
      ctx.translate(Math.round(x), dy);
      ctx.scale(-1, 1);
      ctx.drawImage(spr.cv, Math.round(-w * (1 - ax)), 0, w, h);
    } else {
      ctx.drawImage(spr.cv, dx, dy, w, h);
    }
    ctx.restore();
  }

  /* ==================== Basiskörper für NPCs (22×40 Welt-Pixel) ==================== */
  // Bein-Overlays (4 Walk-Frames) für kurze Hosen/Hosen und lange Mäntel/Röcke
  const LEGS_SHORT = [
    [ // Frame 0: neutral
      '......kk....kk........',
      '.....kBbk..kBbk.......',
      '.....kbnk..kbnk.......',
      '.....kbnk..kbnk.......',
      '.....kFFk..kFFk.......',
      '.....kffk..kffk.......',
      '......kk....kk........',
    ],
    [ // Frame 1: links vor
      '.....kk......kk.......',
      '....kBbk....kbnk......',
      '....kbnk....kbnk......',
      '....kFFk....kffk......',
      '....kffk.....kk.......',
      '.....kk...............',
      '......................',
    ],
    [ // Frame 2: neutral
      '......kk....kk........',
      '.....kBbk..kBbk.......',
      '.....kbnk..kbnk.......',
      '.....kbnk..kbnk.......',
      '.....kFFk..kFFk.......',
      '.....kffk..kffk.......',
      '......kk....kk........',
    ],
    [ // Frame 3: rechts vor
      '.......kk....kk.......',
      '......kbnk..kBbk......',
      '......kbnk..kbnk......',
      '......kffk..kFFk......',
      '.......kk...kffk......',
      '.............kk.......',
      '......................',
    ],
  ];

  // Körper-Basis (Zeilen 15..32) + Kopf-Basis (Zeilen 3..15)
  const BODY_STD = [
    '......kkkkkkkkkk......', // 15 Schultern/Kragen
    '.....kTTttttttTTk.....',
    '....kTttttttttttTk....',
    '....ktuTttttttTutk....',
    '...kssktTttttTtkssk...',
    '...ksskttttttttkssk...',
    '...kzzktttuutttkzzk...',
    '....kk.kttttttk.kk....',
    '.......kttuuutk.......',
    '.......kBBbbBnk.......',
    '.......kBbnbbnk.......', // 25
    '.......kBbnbbnk.......',
  ];

  const BODY_COAT = [
    '......kkkkkkkkkk......',
    '.....kTTttttttTTk.....',
    '....kTttttCttttttTk...',
    '....ktutttCtttuttk....',
    '...kssktuuCuuttkssk...',
    '...kssktuuCuuttkssk...',
    '...kzzktttCttttkzzk...',
    '....kkktuuCuuttkkk....',
    '.....kttttCtttttk.....',
    '.....kttuuCuuuttk.....',
    '.....kttuuCuuuttk.....',
    '.....kCCccCCccCCk.....',
  ];

  const BODY_DRESS = [
    '......kkkkkkkkkk......',
    '.....kTTttttttTTk.....',
    '....kTttttttttttTk....',
    '....ktutttCCttuttk....',
    '...kssktuCCCuutkssk...',
    '...kzzkttCCttttkzzk...',
    '....kk.kBBBBBBk.kk....',
    '......kBBbbbbBBk......',
    '......kBbbbbbbBk......',
    '......kBbbnnbbBk......',
    '......kbbnnnnbbk......',
    '.......kkkkkkkk.......',
  ];

  const HEAD_BASE = [
    '.......kkkkkkkk.......', // 4
    '......kSSSSSSSSk......',
    '.....kSSSSSSSSssk.....',
    '.....kSSkSSkSSssk.....',
    '.....kSSkSSkSSssk.....',
    '.....kSSSSSSSSzzk.....',
    '......kSSmmSSzzk......',
    '.......kzzzzzzk.......',
    '........kkkkkk........',
  ];

  /* ---------- Kopfbedeckungen & Frisuren (Zeilen 0..14) ---------- */
  const HAIR_LAYERS = {
    beanie: [
      '........kkkkkk........',
      '.......kAAaaAAk.......',
      '......kAAAaaAAvk......',
      '......kAAvvvvAAk......',
      '......kkkkkkkkkk......',
    ],
    cap: [
      '.......kkkkkkkk.......',
      '......kAAAaaAAvk......',
      '.....kAAvvvvvvAAk.....',
      '.....kkkkkkkkkkkkkk...',
    ],
    bucket: [
      '.......kkkkkkkk.......',
      '......kAAaaAAAvk......',
      '.....kAAvvvvvvAAk.....',
      '....kkkkkkkkkkkkkk....',
    ],
    mohawk: [
      '.........kkkk.........',
      '........kAAaAk........',
      '.......kAAaAvAk.......',
      '........kAAavk........',
      '.......kkkkkkkk.......',
    ],
    bun: [
      '.......kkkkkkkk.......',
      '......kHHhhHHhhk......',
      '.....kHHhhhhhHHhk.....',
      '....kHqh......hqHk....',
    ],
    hijab: [
      '.......kkkkkkkk.......',
      '......kAAaaAAaAk......',
      '.....kAAaSSSSaAvk.....',
      '....kAAaSkSSkSaAvk....',
      '....kAAaSkSSkSaAvk....',
      '....kAAvSSSSSSvAvk....',
      '.....kAAvSmmSvAvk.....',
      '......kAAvvvvAAk......',
      '.......kAAvvAAk.......',
    ],
    takke: [
      '........kkkkkk........',
      '.......kwwWWwwk.......',
      '......kwwWwwWwwk......',
      '......kkkkkkkkkk......',
    ],
    flatcap: [
      '.......kkkkkkkk.......',
      '......kAAaaAAAvk......',
      '.....kAAvvvvvvvAAk....',
      '......kkkkkkkkkkkk....',
    ],
    bob: [
      '.......kkkkkkkk.......',
      '......kHHhhHHqqk......',
      '.....kHHh....hqHk.....',
      '.....kHqh....hqqk.....',
      '.....kHqk....kqqk.....',
      '.....kkk......kkk.....',
    ],
    short: [
      '.......kkkkkkkk.......',
      '......kHHhhHHqqk......',
      '.....kHHhhhhhqqqk.....',
    ],
  };

  /** Baut ein NPC-Sprite-Raster pro Frame aus Schichten */
  function composeNpcRows(cfg, frame, reaction) {
    const W = 22, H = 40;
    const grid = Array.from({ length: H }, () => Array(W).fill('.'));
    const put = (rows, ox, oy) => {
      for (let r = 0; r < rows.length; r++) {
        const y = oy + r;
        if (y < 0 || y >= H) continue;
        const line = rows[r];
        for (let c = 0; c < line.length; c++) {
          const x = ox + c;
          if (x < 0 || x >= W) continue;
          const ch = line[c];
          if (ch !== '.' && ch !== ' ') grid[y][x] = ch;
        }
      }
    };

    const bob = (frame === 1 || frame === 3) ? -1 : 0;

    // Beine zuerst
    const legs = LEGS_SHORT[frame % 4];
    put(legs, 0, 29);

    // Körper
    const body = cfg.coat ? BODY_COAT : cfg.dress ? BODY_DRESS : BODY_STD;
    put(body, 0, 17 + bob);

    // Extra-Details am Oberkörper (Krawatte, Schal, Jorts-Layering, Weste)
    if (cfg.tie) {
      put(['..kCk.', '..kck.', '..kCk.', '..kdk.'], 8, 18 + bob);
    }
    if (cfg.scarf) {
      put(['.kAAaaAAk.', '.kAvvvvAk.'], 6, 16 + bob);
    }
    if (cfg.jorts) {
      // Gestreifte weite Hose unten + dunkle Wachs-Jorts darüber
      put(['.kCCccCCk.', '.kccddcck.'], 6, 25 + bob);
    }
    if (cfg.bag) {
      // Umhängetasche quer über Oberkörper
      put(['.kpk..', '..kpk.', '...kpk', '...kck'], 12, 20 + bob);
    }

    // Kopf + Bart + Haare / Kopfbedeckung
    if (cfg.headwear === 'hijab') {
      put(HAIR_LAYERS.hijab, 0, 5 + bob);
    } else {
      put(HEAD_BASE, 0, 7 + bob);
      if (cfg.beard) {
        put(['..kHhhHk..', '..kHqqHk..', '...kqqk...'], 6, 12 + bob);
      }
      if (cfg.glasses) {
        put(['.kppkkppk.'], 6, 9 + bob);
      }
      const hw = HAIR_LAYERS[cfg.headwear || 'short'];
      if (hw) {
        const yOff = cfg.headwear === 'mohawk' ? 2 : cfg.headwear === 'beanie' ? 3 : 4;
        put(hw, 0, yOff + bob);
      }
      if (cfg.headwear === 'bun') {
        put(['..kHhk..', '..kqqk..'], 8, 2 + bob);
      }
    }

    // Schlafsack-Rolle am Rücken für Sandler
    if (cfg.sleepingBag) {
      put(['kAAaaAAk', 'kvvvvvvk'], 7, 15 + bob);
    }

    // Zeigearm im Blame-Moment
    if (cfg.pointing) {
      put(['kkkkkkkk', 'kttttssk', 'kkkkkkkk'], 14, 19 + bob);
    }

    // Hand-Items
    if (cfg.item === 'phone') {
      put(['kCk', 'kwk', 'kkk'], 16, 21 + bob);
    } else if (cfg.item === 'bottle') {
      put(['.kyk', 'kGGk', 'kggk', 'kkkk'], 16, 20 + bob);
    } else if (cfg.item === 'tesbih') {
      put(['kyk', '.k.', 'kyk'], 16, 24 + bob);
    } else if (cfg.item === 'cane') {
      put(['kkk', '.k.', '.k.', '.k.', '.k.', '.k.', '.k.'], 17, 23 + bob);
    } else if (cfg.item === 'marketBag') {
      put(['kggk', 'kAAk', 'kAAk', 'kkkk'], 1, 24 + bob);
    } else if (cfg.item === 'tote') {
      put(['kwwk', 'kwwk', 'kcck', 'kkkk'], 16, 23 + bob);
    } else if (cfg.item === 'skate') {
      put(['kAAk', 'kAAk', 'kAAk', 'kAAk', 'kkkk'], 1, 19 + bob);
    }

    // Gesichtsausdruck bei Schock / Ekel / Ärger (leichte Farbänderung an Augen)
    if (reaction === 'sick') {
      grid[12 + bob][9] = 'G';
      grid[12 + bob][12] = 'G';
    } else if (reaction === 'angry') {
      grid[9 + bob][8] = 'k';
      grid[9 + bob][13] = 'k';
    }

    return grid.map((r) => r.join(''));
  }

  function makeNpcPalette(cfg) {
    const sk = ramp(cfg.skin || '#f1c27d', 0.22, 0.28);
    const tp = ramp(cfg.top || '#2b2b33', 0.25, 0.35);
    const bt = ramp(cfg.bottom || '#232630', 0.22, 0.35);
    const hr = ramp(cfg.hair || '#2e221b', 0.24, 0.38);
    const ac = ramp(cfg.acc || '#d94f70', 0.28, 0.32);
    const ct = ramp(cfg.coatCol || cfg.acc || '#4b4f5e', 0.24, 0.36);
    const sh = cfg.shoe || '#1e1b24';
    return {
      k: OUTLINE,
      S: sk.hi, s: sk.mid, z: sk.sh, m: G.mixColor(cfg.skin || '#f1c27d', '#8c3b3b', 0.45),
      T: tp.hi, t: tp.mid, u: tp.sh,
      B: bt.hi, b: bt.mid, n: bt.sh,
      H: hr.hi, h: hr.mid, q: hr.sh,
      A: ac.hi, a: ac.mid, v: ac.sh,
      C: ct.hi, c: ct.mid, d: ct.sh,
      F: sh, f: G.mixColor(sh, '#000000', 0.45),
      w: '#f4f4f0', W: '#d7d9de',
      y: '#f2c14e', p: cfg.charm || '#ff7aa2',
      G: '#7ed957', g: '#4ea334',
    };
  }

  function getNpcSprite(n, frame, reaction) {
    const id = 'npc_' + (n.spriteId || n.role) + '_f' + frame + '_' + (reaction || 'n') + (n.pointTo ? '_p' : '');
    const rows = composeNpcRows({
      coat: n.coat,
      dress: n.dress,
      tie: n.tie,
      scarf: n.scarf,
      jorts: n.jorts,
      bag: n.bag,
      beard: n.beard,
      glasses: n.glasses,
      headwear: n.headwear,
      sleepingBag: n.sleepingBag,
      item: n.item,
      pointing: !!n.pointTo,
    }, frame, reaction);
    return compile(id, rows, makeNpcPalette(n));
  }

  /* ==================== Protagonistin (26×46 Welt-Pixel, Berlin Street Style) ==================== */
  // ~35, schwarzer Leder/Vinyl-Minirock + Ketten-Gürtel, zerrissene Strumpfhose,
  // New-Rock-Plateaustiefel, oversized Mohair-Bomberjacke, pinke ovale Brille im Haar,
  // Nieten-Tasche mit Plüsch-Anhänger, Bob mit bunter Strähne
  const PLAYER_BASE = [
    '........kkkkkkkkkk........', // 0 Haare oben + Sonnenbrille
    '.......kHHhhHHhPPhk.......',
    '......kHHkggkkggkHhk......',
    '.....kHHhkppkkppkHqqk.....',
    '.....kHqhkkkkkkkkqHHk.....',
    '.....kHqSSssssssSSqHk.....', // 5 Kopf
    '.....kHqSSssssssSSqHk.....',
    '.....kHqSSssssssSSqHk.....',
    '.....kHqSSssssssSSqHk.....',
    '.....kHqzSssssssSzqHk.....',
    '......kHqzsssssszqHk......', // 10
    '......kqqkzzzzzzkqqk......',
    '.......kk.kssssk.kk.......',
    '.........kkcccckk.........', // Halsband/Choker
    '.....kkkkkkkkkkkkkkkk.....', // 14 Oversized Mohair-Bomber
    '....kMMmmMkkwwkkMmmMMk....',
    '...kMMmmmMkwwwwkMmmmMMk...',
    '...kMmumukMwwwwkMuumumk...',
    '..kMMmuukMMkkkkMMkuumMMk..',
    '..kMmuukMMmummumMMkuumMk..', // 19
    '..kssukMMmmmmmmmmMMkussk..',
    '..kssk.kMmuummuumMk.kssk..',
    '..kzzk.kLLyyLLyyLLk.kzzk..', // Ketten-Gürtel
    '...kk..kLLllLLllLLk..kk...', // Leder-Minirock
    '......kLLllLlllLlLLk......',
    '......kLlllLlllLllLk......', // 25
    '......kllLLlLLlLLllk......',
    '.......kkkkkkkkkkkk.......',
    '........kTtk..ktTk........', // zerrissene Strumpfhose / weiße Socken
    '........kttk..kttk........',
    '........kTsk..ksTk........', // 30
    '........kttk..kttk........',
    '........kwwk..kwwk........', // weiße Sockenrand
    '.......kFFfk..kfFFk.......', // New-Rock Plateaustiefel
    '.......kFFyk..kyFFk.......',
    '.......kfffk..kfffk.......', // 35
    '........kkk....kkk........',
  ];

  // Rock-Flattern bei lautem Pups + Arme vor's Gesicht bei 'shame'
  function getPlayerSprite(mood, loudFlutter, breatheOffset) {
    const rows = PLAYER_BASE.map((r) => r.split(''));
    // Nieten-Umhängetasche + pinker Plüsch-Anhänger an rechter Hüfte
    const bagOverlay = [
      [18, 21, 'k'], [19, 21, 'k'], [20, 21, 'k'],
      [18, 22, 'k'], [19, 22, 'y'], [20, 22, 'k'],
      [18, 23, 'k'], [19, 23, 'L'], [20, 23, 'k'],
      [19, 24, 'k'], [20, 24, 'p'], [21, 24, 'k'],
      [20, 25, 'k'], [21, 25, 'p'], [22, 25, 'k'],
    ];
    for (const [bx, by, ch] of bagOverlay) {
      if (rows[by] && rows[by][bx] !== undefined) rows[by][bx] = ch;
    }

    if (loudFlutter) {
      // Minirock flattert leicht auseinander
      rows[25][5] = 'k'; rows[25][6] = 'L'; rows[25][19] = 'L'; rows[25][20] = 'k';
      rows[26][5] = 'k'; rows[26][20] = 'k';
    }

    if (mood === 'shame') {
      // Hände vor dem Gesicht
      for (const [hx, hy, ch] of [
        [8, 7, 'k'], [9, 7, 's'], [10, 7, 's'], [11, 7, 'k'],
        [14, 7, 'k'], [15, 7, 's'], [16, 7, 's'], [17, 7, 'k'],
        [8, 8, 'k'], [9, 8, 'S'], [10, 8, 's'], [11, 8, 'k'],
        [14, 8, 'k'], [15, 8, 's'], [16, 8, 'S'], [17, 8, 'k'],
        [8, 9, 'k'], [9, 9, 'z'], [10, 9, 'z'], [11, 9, 'k'],
        [14, 9, 'k'], [15, 9, 'z'], [16, 9, 'z'], [17, 9, 'k'],
      ]) rows[hy][hx] = ch;
    }

    // Gesichtsausdruck
    if (mood !== 'shame') {
      if (mood === 'relief') {
        // Augen zu (zufrieden), lächeln
        rows[7][9] = 'k'; rows[7][10] = 'k'; rows[7][15] = 'k'; rows[7][16] = 'k';
        rows[9][9] = 'r'; rows[9][16] = 'r';
        rows[10][11] = 'R'; rows[10][12] = 'R'; rows[10][13] = 'R'; rows[10][14] = 'R';
      } else if (mood === 'sneak') {
        // Seitwärtsblick + zusammengepresste Lippen
        rows[7][9] = 'w'; rows[7][10] = 'k'; rows[7][15] = 'w'; rows[7][16] = 'k';
        rows[6][9] = 'k'; rows[6][10] = 'k'; rows[6][15] = 'k'; rows[6][16] = 'k';
        rows[10][12] = 'R'; rows[10][13] = 'R';
      } else if (mood === 'panic') {
        // Große Augen, offener Mund, Schweißtropfen
        rows[6][9] = 'w'; rows[6][10] = 'w'; rows[7][9] = 'w'; rows[7][10] = 'k';
        rows[6][15] = 'w'; rows[6][16] = 'w'; rows[7][15] = 'w'; rows[7][16] = 'k';
        rows[10][12] = 'k'; rows[10][13] = 'k';
        rows[6][18] = 'c'; rows[7][18] = 'c';
      } else if (mood === 'strain') {
        // Angespannte Brauen, zusammengebissene Zähne, Schweiß
        rows[6][9] = 'k'; rows[6][10] = 'k'; rows[6][15] = 'k'; rows[6][16] = 'k';
        rows[7][9] = 'k'; rows[7][10] = 'k'; rows[7][15] = 'k'; rows[7][16] = 'k';
        rows[10][11] = 'w'; rows[10][12] = 'w'; rows[10][13] = 'w'; rows[10][14] = 'w';
        rows[6][7] = 'c'; rows[7][7] = 'c';
      } else {
        // Normal
        rows[7][10] = 'k'; rows[7][15] = 'k';
        rows[10][11] = 'R'; rows[10][12] = 'R'; rows[10][13] = 'R'; rows[10][14] = 'R';
      }
    }

    const heat = mood === 'shame' ? 0.55 : breatheOffset || 0;
    const skHex = G.mixColor('#f1c9a5', '#ff5b4d', heat);
    const sk = ramp(skHex, 0.22, 0.28);
    const moh = ramp('#342e3b', 0.28, 0.38); // Charcoal/lila-schwarzer Mohair-Bomber
    const lea = ramp('#232028', 0.34, 0.4);  // Glänzender Leder-Minirock
    const hr = ramp('#2c1d1a', 0.26, 0.35);

    const pal = {
      k: OUTLINE,
      S: sk.hi, s: sk.mid, z: sk.sh,
      H: hr.hi, h: hr.mid, q: hr.sh,
      P: '#ff5ea8', // Bunte Strähne im Haar
      p: '#ff8ec4', // Pinke ovale Sonnenbrille & Plüsch-Anhänger
      g: '#382a34',
      M: moh.hi, m: moh.mid, u: moh.sh,
      L: lea.hi, l: lea.mid,
      T: '#2e2b36', t: '#1e1c24',
      F: '#26232d', f: '#141218',
      w: '#f2f0eb', y: '#d8dde6',
      R: '#c0392b', r: '#ff7b7b', c: '#5fb4ff',
    };
    const hk = Math.round(heat * 10);
    return compile('player_' + mood + '_' + (loudFlutter ? 'f' : 's') + '_' + hk, rows.map((r) => r.join('')), pal);
  }

  /* ==================== Weitere Sprites (Hund, Wagen, Props) ==================== */
  const DOG_FRAMES = [
    [
      '........kkk...',
      '.......kAAak..',
      '..kk..kAAkAk..',
      '.kAAkkAAAAkkk.',
      '.kAAAAAAAAvvk.',
      '..kAAvvvvAAk..',
      '..kAvk..kvAk..',
      '..kffk..kffk..',
      '...kk....kk...',
    ],
    [
      '........kkk...',
      '.kk....kAAak..',
      '.kAk..kAAkAk..',
      '..kAkkAAAAkkk.',
      '..kAAAAAAAvvk.',
      '..kAAvvvvAAk..',
      '.kAvk....kvAk.',
      '.kffk....kffk.',
      '..kk......kk..',
    ],
  ];

  function getDogSprite(frame, furCol) {
    const f = ramp(furCol || '#b8834a', 0.25, 0.35);
    return compile('dog_' + (frame % 2) + '_' + (furCol || 'd'), DOG_FRAMES[frame % 2], {
      k: OUTLINE, A: f.hi, a: f.mid, v: f.sh, f: '#3b2c22',
    });
  }

  // Einkaufswagen des Sandlers mit Pfandflaschen & Decke
  const PFAND_TROLLEY = [
    '......kkkkk....',
    '..kkkkGGgGGk...',
    '.kBBbGGgGGgAk..',
    'kBbbwGGyGwyAAk.',
    'kkyykyykyykyyk.',
    'k.yy.yy.yy.yyk.',
    'kyykyykyykyykk.',
    '.kkkkkkkkkkkk..',
    '..kffk..kffk...',
    '...kk....kk....',
  ];

  // Oma / Teyze Einkaufstrolley
  const OMA_TROLLEY = [
    '....kkkk...',
    '...k....k..',
    '...k....k..',
    '..kAAaaAAk.',
    '.kAAAaaAAvk',
    '.kAAvvvvAAk',
    '.kAAvvvvAAk',
    '.kAAvvvvAAk',
    '..kkkkkkkk.',
    '..kffkkffk.',
    '...kk..kk..',
  ];

  function getTrolleySprite(kind, col) {
    if (kind === 'pfand') {
      return compile('trolley_pfand', PFAND_TROLLEY, {
        k: OUTLINE, G: '#8be07a', g: '#4ea334', w: '#d9f2ff', y: '#a6b0ba',
        B: '#5fb4ff', b: '#357abd', A: '#d98a3a', f: '#2a2a30',
      });
    }
    const c = ramp(col || '#3867b5', 0.24, 0.34);
    return compile('trolley_oma_' + (col || 'b'), OMA_TROLLEY, {
      k: OUTLINE, A: c.hi, a: c.mid, v: c.sh, f: '#222228',
    });
  }

  /* ==================== Stations-Props ==================== */
  const PROP_GRIDS = {
    // Gusseiserner Pfeiler mit Schmuckkonsolen (18×52 Welt-Pixel)
    column: {
      rows: [
        'kkkkkkkkkkkkkkkkkk',
        'kCCccCCccccCCccCCk',
        'kCc..kCCccCCk..cCk',
        '.kk..kCccccCk..kk.',
        '.....kCccccCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '.....kCccddCk.....',
        '....kCCCccCCCk....',
        '...kCCccddddCCk...',
        '...kkkkkkkkkkkk...',
      ],
      pal: { k: OUTLINE, C: '#5d6573', c: '#3a414c', d: '#232830' },
    },
    // BVG/DB-Mülleimer (orange)
    bin: {
      rows: [
        '..kkkkkkkkkk..',
        '.kOOooooooOOk.',
        '.kOkkkkkkkkOk.',
        '.kOOooOOooOOk.',
        '.kOooooooooOk.',
        '.kOoooqqoooOk.',
        '.kOoooqqoooOk.',
        '.kOoooqqoooOk.',
        '.kOoooqqoooOk.',
        '.kOoooqqoooOk.',
        '..kqqqqqqqqk..',
        '..kkkkkkkkkk..',
      ],
      pal: { k: OUTLINE, O: '#ffa13b', o: '#e67e22', q: '#a65010' },
    },
    // Rote Bahnsteigbank (Draufsicht 3/4, 42×16)
    bench: {
      rows: [
        '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
        'kRRrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrRRk',
        'kRqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqRk',
        '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
        'kRRRRrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrRRRRk',
        'kRrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrRk',
        'kRqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqRk',
        '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
        '..kCCk..............................kCCk..',
        '..kddk..............................kddk..',
        '...kk................................kk...',
      ],
      pal: { k: OUTLINE, R: '#e35d4f', r: '#c0392b', q: '#822219', C: '#5d6573', d: '#2c313a' },
    },
    // Info-Ruf-Säule
    inforuf: {
      rows: [
        '..kkkkkkkk..',
        '.kBBbbbbBBk.',
        '.kBwwwwwwBk.',
        '.kBbbRRbbBk.',
        '.kBbbRRbbBk.',
        '.kBbbbbbbBk.',
        '.kBbbddbbBk.',
        '.kBbbddbbBk.',
        '.kBbbddbbBk.',
        '.kBbbddbbBk.',
        '.kddyyyyddk.',
        '.kddddddddk.',
        '..kkkkkkkk..',
      ],
      pal: { k: OUTLINE, B: '#4e89d9', b: '#255296', d: '#193766', w: '#f4f4f0', R: '#e5413b', y: '#ffd23f' },
    },
    // Gelbes Warnschild
    warnsign: {
      rows: [
        '....kkkk....',
        '...kYYYYk...',
        '..kYYkkYYk..',
        '..kYYkkYYk..',
        '.kYYYkkYYYk.',
        '.kYYYYYYYYk.',
        'kYYYYkkYYYYk',
        'kkkkkkkkkkkk',
        '....kCCk....',
        '....kddk....',
        '....kddk....',
        '.....kk.....',
      ],
      pal: { k: OUTLINE, Y: '#ffe047', y: '#d9a716', C: '#7a828f', d: '#3d424b' },
    },
    // Rot-weißer Poller
    bollard: {
      rows: [
        '..kkkk..',
        '.kRRRRk.',
        '.kwwwwk.',
        '.kRRRRk.',
        '.kwwwwk.',
        '.kRRRRk.',
        '.kqqqqk.',
        '..kkkk..',
      ],
      pal: { k: OUTLINE, R: '#e5413b', w: '#f4f4f0', q: '#8c221d' },
    },
    // Liniennetz-Säule mit Graffiti-Tags
    mapcol: {
      rows: [
        '..kkkkkkkkkkkkkk..',
        '.kCCccccccccccCCk.',
        '.kCwwwwwwwwwwwwCk.',
        '.kCwBBwRRwwGGwwCk.',
        '.kCwBwwwRwwGwwwCk.',
        '.kCwBBwRRwwGGwwCk.',
        '.kCwwwwwwwwwwwwCk.',
        '.kCCccccccccccCCk.',
        '.kCccPppCccYYccCk.',
        '.kCcpPPpcCCyYccCk.',
        '.kCccBBccAAcccCCk.',
        '.kCccbbccAaccccCk.',
        '.kddddddddddddddk.',
        '..kkkkkkkkkkkkkk..',
      ],
      pal: {
        k: OUTLINE, C: '#6a7280', c: '#454c57', d: '#292e36',
        w: '#f4f4f0', B: '#2d6cdf', R: '#e5413b', G: '#4ea334',
        P: '#ff4fa3', p: '#c72c79', Y: '#ffd23f', y: '#c99b18',
        A: '#2ec4b6', a: '#1b857b', b: '#1f4f9e',
      },
    },
  };

  function getProp(name) {
    const p = PROP_GRIDS[name];
    return compile('prop_' + name, p.rows, p.pal);
  }

  G.Sprites = {
    compile,
    draw,
    ramp,
    getNpcSprite,
    getPlayerSprite,
    getDogSprite,
    getTrolleySprite,
    getProp,
  };
})();
