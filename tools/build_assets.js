/* Generates Hi-Bit pixel-art PNG sprite sheets into assets/sprites/ and packs
 * them as file://-safe base64 Data URIs into js/sprite_atlas.js.
 * Usage: node tools/build_assets.js */
'use strict';
const fs = require('fs');
const path = require('path');
const { PixBuf, hex2rgb, mix, makeRamp } = require('./pixlib');

const ROOT = path.join(__dirname, '..');
const SPR_DIR = path.join(ROOT, 'assets', 'sprites');
fs.mkdirSync(SPR_DIR, { recursive: true });

/* ==================== 1. PROTAGONISTIN (Frontansicht, 56×124 px, 12 Frames) ==================== */
// Küllü kumral Mittelscheitel-Frisur, langer brauner Wildledermantel mit Kunstfell-Kragen & -Manschetten,
// cremefarbene Plisseebluse, Indigo-Jeans, spitze schwarze Stiefeletten mit Absatz & geflochtene Hobo-Tasche
function drawPlayerFrame(mood, loudFlutter) {
  const W = 56, H = 124;
  const b = new PixBuf(W, H);
  const cx = 28;

  const skHeat = mood === 'shame' ? 0.42 : mood === 'strain' ? 0.25 : mood === 'panic' ? 0.18 : 0;
  const sk = makeRamp(skHeat > 0 ? '#f0a695' : '#f4cbb2', '#fff3e6', '#5e2c3e');
  const hair = makeRamp('#967c56', '#d6be8e', '#4d3b24');     // Küllü kumral / açık kahve saç
  const coat = makeRamp('#3f2921', '#634336', '#1f120f');     // Uzun kahverengi süet kaban
  const fur = makeRamp('#ada08e', '#ebe3d3', '#544a3e');      // Kürk yaka ve manşet
  const topR = makeRamp('#efebe3', '#ffffff', '#948d82');     // Krem pileli bluz / manşet ucu
  const jeans = makeRamp('#27364f', '#4e678f', '#121929');    // Koyu indigo düz kot
  const boot = makeRamp('#191820', '#58566b', '#0b0a10');     // Belirgin topuklu sivri burun siyah bot
  const bag = makeRamp('#1c1a24', '#585469', '#0c0b10');      // Siyah örgü saplı hobo çanta
  const sil = makeRamp('#cfd6e3', '#ffffff', '#3d4559');

  const br = (mood === 'strain' || mood === 'panic') ? 1 : 0;
  const sq = (mood === 'strain' || mood === 'panic') ? 1 : 0;

  // 1) Hintere glatte Haare (schwingen leicht bei loudFlutter)
  const hs = loudFlutter ? 2 : 0;
  b.ellipse(cx + hs, 24 + br, 12.5, 13, hair.sh1);
  b.poly([
    [cx - 11 + hs, 16 + br], [cx + 11 + hs, 16 + br],
    [cx + 13 + hs, 41 + br], [cx + 8 + hs, 42 + br],
    [cx - 8 + hs, 42 + br], [cx - 13 + hs, 41 + br],
  ], hair.sh1);
  b.rect(cx - 10 + hs, 22 + br, 3, 17, hair.mid);
  b.rect(cx + 8 + hs, 22 + br, 3, 17, hair.mid);

  // 2) Indigo-Jeans & spitze Absatz-Stiefeletten
  const legSpread = 5 - sq;
  for (const s of [-1, 1]) {
    const hipX = cx + s * legSpread;
    const kneeX = cx + s * (legSpread + 0.5);
    const footX = cx + s * (legSpread + 1);
    b.capsule(hipX, 60, 4.1, kneeX, 88, 3.8, jeans);
    b.capsule(kneeX, 88, 3.8, footX, 108, 3.5, jeans);
    b.rect(footX + (s > 0 ? 0 : -1), 66, 2, 39, jeans.hi1);

    // Schaft der Stiefelette
    b.poly([
      [footX - 2, 107], [footX + 2, 107],
      [footX + (s > 0 ? 3 : 2), 116], [footX - (s < 0 ? 3 : 2), 116],
    ], boot.mid);
    b.rect(footX + (s > 0 ? 0 : -1), 109, 2, 6, boot.hi1);

    // Deutlicher Absatz
    const heelX = footX - s * 2;
    b.rect(heelX - (s < 0 ? 1 : 0), 116, 2, 6, boot.sh2);
    b.set(heelX, 117, boot.sh1);

    // Scharf zulaufende Schuhspitze & Glanzkante
    const tipX = footX + s * 7;
    b.poly([
      [footX - s * 1, 115],
      [footX + s * 3, 116],
      [tipX, 120],
      [tipX - s * 1, 122],
      [footX + s * 1, 121],
      [footX - s * 1, 118],
    ], boot.mid);
    b.capsule(footX + s * 1, 121, 0.7, tipX - s * 1, 121.5, 0.7, boot.sh2);
    b.capsule(footX + s * 1, 116.5, 0.7, tipX - s * 2, 119.5, 0.6, boot.hi1);
    b.set(footX + s * 3, 117, boot.hi2);
    b.set(tipX, 120, boot.sh1);
  }

  // 3) Cremefarbene Plisseebluse
  b.poly([
    [cx - 7, 31 + br], [cx + 7, 31 + br],
    [cx + 8, 61], [cx - 8, 61],
  ], topR.mid);
  b.rect(cx - 5, 32 + br, 10, 28, topR.hi1);
  for (let px = cx - 4; px <= cx + 4; px += 2) {
    b.rect(px, 34 + br, 1, 25 - br, topR.sh1);
  }

  // 4) Langer offener Wildledermantel mit Knöpfen (flattert bei loudFlutter)
  const fl = loudFlutter ? 4 : 0;
  for (const s of [-1, 1]) {
    const innerTopX = cx + s * 4;
    const innerBotX = cx + s * (4 + fl * 0.5);
    const outerTopX = cx + s * 13;
    const outerBotX = cx + s * (14 + fl);
    b.poly([
      [innerTopX, 32 + br], [outerTopX, 32 + br],
      [outerBotX, 95], [innerBotX, 95],
    ], coat.mid);
    b.poly([
      [innerTopX + s, 36 + br], [innerTopX + s * 5, 36 + br],
      [innerBotX + s * 5, 93], [innerBotX + s, 93],
    ], s < 0 ? coat.hi1 : coat.sh1);
    b.rect(outerTopX - (s > 0 ? 2 : 0), 34 + br, 2, 22 - br, coat.sh1);
  }
  for (const by of [47, 58, 69, 80]) {
    b.rect(cx - 5, by, 2, 2, coat.sh2);
    b.set(cx - 5, by, sil.mid);
  }

  // 5) Großer Kunstfell-Schalkragen mit Dither-Textur
  for (const s of [-1, 1]) {
    const pts = s < 0
      ? [[cx - 15, 29 + br], [cx - 3, 28 + br], [cx - 4, 44 + br], [cx - 14, 38 + br]]
      : [[cx + 3, 28 + br], [cx + 15, 29 + br], [cx + 14, 38 + br], [cx + 4, 44 + br]];
    b.poly(pts, fur.mid);
    const xMin = s < 0 ? cx - 14 : cx + 5;
    b.ditherRect(xMin, 30 + br, 9, 10, fur.hi1, fur.sh1, 'sparse');
    b.rect(xMin + 1, 30 + br, 7, 3, fur.hi2);
    b.set(cx + s * 15, 32 + br, fur.hi1);
    b.set(cx + s * 15, 35 + br, fur.mid);
    b.set(cx + s * 14, 39 + br, fur.hi1);
  }

  const drawCuffAndHand = (hx, hy, handDx, smallCuff) => {
    const cw = smallCuff ? 3.2 : 4.2;
    b.ellipse(hx, hy, cw, 3.3, fur);
    b.ditherRect(hx - 3, hy - 2, 6, 4, fur.hi1, fur.sh1, 'sparse');
    b.set(hx - 2, hy - 2, fur.hi2);
    b.rect(hx - 3, hy + 2, 6, 2, topR.hi2);
    b.set(hx - 2, hy + 3, topR.sh1);
    b.set(hx + 1, hy + 3, topR.sh1);
    b.ellipse(hx + (handDx || 0), hy + 5.5, 2.3, 2.8, sk);
  };

  // 6) Arme mit Fellmanschetten & weißen Rüschenbündchen
  if (mood === 'shame') {
    for (const s of [-1, 1]) {
      b.capsule(cx + s * 13, 34 + br, 3.2, cx + s * 16, 42 + br, 2.9, coat);
      b.capsule(cx + s * 16, 42 + br, 2.9, cx + s * 7, 25 + br, 2.5, coat);
      b.ellipse(cx + s * 8, 26 + br, 3.6, 2.7, fur);
      b.set(cx + s * 8, 25 + br, fur.hi2);
      b.ellipse(cx + s * 5, 20 + br, 3.0, 3.8, sk);
    }
  } else if (mood === 'hair_play') {
    b.capsule(cx - 13, 34 + br, 3.3, cx - 15, 45 + br, 3.0, coat);
    b.capsule(cx - 15, 45 + br, 3.0, cx - 14, 52 + br, 2.5, coat);
    drawCuffAndHand(cx - 14, 53 + br, 0);
    b.capsule(cx + 13, 34 + br, 3.2, cx + 17, 40 + br, 2.8, coat);
    b.capsule(cx + 17, 40 + br, 2.8, cx + 12, 27 + br, 2.4, coat);
    b.ellipse(cx + 13, 28 + br, 3.5, 2.6, fur);
    b.set(cx + 13, 27 + br, fur.hi2);
    b.ellipse(cx + 11, 24 + br, 2.3, 2.7, sk);
  } else if (mood === 'phone_look') {
    for (const s of [-1, 1]) {
      b.capsule(cx + s * 13, 34 + br, 3.2, cx + s * 15, 43 + br, 2.8, coat);
      b.capsule(cx + s * 15, 43 + br, 2.8, cx + s * 7, 39 + br, 2.4, coat);
      b.ellipse(cx + s * 8, 41 + br, 3.6, 2.8, fur);
      b.set(cx + s * 8, 40 + br, fur.hi2);
      b.rect(cx + s * 6 - 1, 38 + br, 3, 2, topR.hi2);
      b.ellipse(cx + s * 4, 38 + br, 2.1, 2.3, sk);
    }
    b.rect(cx - 3, 31 + br, 6, 10, hex2rgb('#34496e'));
    b.rect(cx - 2, 32 + br, 4, 8, hex2rgb('#46608f'));
    b.rect(cx, 32 + br, 3, 3, hex2rgb('#1f2638'));
    b.set(cx + 1, 33 + br, hex2rgb('#96c2ff'));
  } else if (mood === 'wipe_a' || mood === 'wipe_b') {
    b.capsule(cx - 13, 34 + br, 3.3, cx - 15, 44 + br, 2.9, coat);
    b.capsule(cx - 15, 44 + br, 2.9, cx - 12, 52 + br, 2.4, coat);
    drawCuffAndHand(cx - 12, 52 + br, 0, true);
    b.capsule(cx + 13, 34 + br, 3.2, cx + 17, 29 + br, 2.8, coat);
  } else if (mood === 'cheer') {
    // Rechten Arm fröhlich hochheben, linker Arm locker in die Hüfte gestützt
    b.capsule(cx - 13, 34 + br, 3.3, cx - 16, 44 + br, 2.9, coat);
    b.capsule(cx - 16, 44 + br, 2.9, cx - 12, 52 + br, 2.4, coat);
    drawCuffAndHand(cx - 12, 52 + br, 0, true);
    b.capsule(cx + 13, 34 + br, 3.2, cx + 19, 25 + br, 2.9, coat);
    b.capsule(cx + 19, 25 + br, 2.9, cx + 17, 13 + br, 2.4, coat);
    b.ellipse(cx + 17, 14 + br, 3.6, 2.7, fur);
    b.ditherRect(cx + 14, 12 + br, 6, 3, fur.hi1, fur.sh1, 'sparse');
    b.rect(cx + 15, 10 + br, 5, 2, topR.hi2);
    b.ellipse(cx + 17, 8 + br, 2.6, 3.0, sk);
    b.set(cx + 19, 7 + br, sk.hi1);
  } else {
    const ain = sq * 1.5;
    for (const s of [-1, 1]) {
      const shX = cx + s * 13;
      const elX = cx + s * (15 - ain);
      const haX = cx + s * (14 - ain);
      b.capsule(shX, 34 + br, 3.3, elX, 45 + br, 3.1, coat);
      b.capsule(elX, 45 + br, 3.0, haX, 51 + br, 2.6, coat);
      drawCuffAndHand(haX, 52 + br, 0);
    }
  }

  // 7) Schwarze glänzende Hobo-Tasche mit geflochtenem Henkel in der Armbeuge
  b.capsule(cx + 14, 42 + br, 1.5, cx + 19, 53, 1.5, bag);
  b.capsule(cx + 17, 46 + br, 1.4, cx + 21, 55, 1.4, bag);
  for (let sy = 43 + br; sy <= 53; sy += 3) b.set(cx + 16, sy, bag.hi1);
  b.poly([[cx + 14, 54], [cx + 24, 53], [cx + 25, 63], [cx + 15, 64]], bag.mid);
  b.ellipse(cx + 19, 61, 4.8, 4.2, bag);
  b.rect(cx + 16, 56, 5, 2, bag.hi2);
  b.rect(cx + 18, 60, 4, 2, bag.hi1);
  b.rect(cx + 15, 65, 8, 2, bag.sh2);
  b.set(cx + 17, 65, bag.hi1);
  b.set(cx + 21, 65, bag.hi1);
  b.rect(cx + 24, 54, 2, 4, bag.sh2);

  // 8) Hals & Gesicht
  b.rect(cx - 2, 26 + br, 5, 6, sk.sh1);
  b.rect(cx - 2, 26 + br, 5, 2, sk.sh2);
  b.ellipse(cx, 18 + br, 7.3, 8.8, sk);
  b.ellipse(cx - 1, 17 + br, 5.4, 6.4, sk.mid);
  b.rect(cx - 4, 13 + br, 7, 4, sk.hi1);

  const fy = 17 + br;
  if (mood === 'shame') {
    b.rect(cx - 6, fy + 2, 3, 2, hex2rgb('#e87888'));
    b.rect(cx + 3, fy + 2, 3, 2, hex2rgb('#e87888'));
  } else if (mood === 'relief') {
    b.rect(cx - 5, fy + 1, 3, 1, hair.sh2);
    b.rect(cx + 2, fy + 1, 3, 1, hair.sh2);
    b.rect(cx - 6, fy + 3, 3, 2, mix(sk.mid, [255, 110, 130], 0.4));
    b.rect(cx + 3, fy + 3, 3, 2, mix(sk.mid, [255, 110, 130], 0.4));
    b.rect(cx - 2, fy + 6, 4, 1, hex2rgb('#b84c56'));
  } else if (mood === 'sneak') {
    b.rect(cx - 5, fy - 1, 4, 3, [248, 246, 245]);
    b.rect(cx + 1, fy - 1, 4, 3, [248, 246, 245]);
    b.rect(cx - 3, fy, 2, 2, hex2rgb('#4a5c46'));
    b.rect(cx + 3, fy, 2, 2, hex2rgb('#4a5c46'));
    b.set(cx - 3, fy, [255, 255, 255]);
    b.set(cx + 3, fy, [255, 255, 255]);
    b.rect(cx - 5, fy - 2, 4, 1, hair.sh2);
    b.rect(cx + 1, fy - 3, 4, 1, hair.sh2);
    b.rect(cx - 2, fy + 6, 4, 1, hex2rgb('#ad4c58'));
  } else if (mood === 'panic') {
    b.rect(cx - 6, fy - 1, 4, 4, [250, 250, 255]);
    b.rect(cx + 2, fy - 1, 4, 4, [250, 250, 255]);
    b.rect(cx - 5, fy, 2, 2, hex2rgb('#2d382c'));
    b.rect(cx + 3, fy, 2, 2, hex2rgb('#2d382c'));
    b.set(cx - 5, fy, [255, 255, 255]);
    b.set(cx + 3, fy, [255, 255, 255]);
    b.rect(cx - 1, fy + 5, 3, 3, hex2rgb('#702430'));
    b.rect(cx + 7, fy - 2, 2, 4, hex2rgb('#7fd0ff'));
    b.set(cx + 7, fy - 2, [255, 255, 255]);
  } else if (mood === 'strain') {
    b.rect(cx - 5, fy - 1, 3, 1, hair.sh2);
    b.rect(cx + 2, fy - 1, 3, 1, hair.sh2);
    b.rect(cx - 5, fy + 1, 3, 1, hair.sh2);
    b.rect(cx + 2, fy + 1, 3, 1, hair.sh2);
    b.rect(cx - 3, fy + 5, 6, 2, [245, 242, 240]);
    b.rect(cx - 8, fy - 2, 2, 4, hex2rgb('#7fd0ff'));
    b.set(cx - 8, fy - 2, [255, 255, 255]);
  } else if (mood === 'phone_look') {
    b.rect(cx - 5, fy, 3, 2, [248, 246, 245]);
    b.rect(cx + 2, fy, 3, 2, [248, 246, 245]);
    b.rect(cx - 4, fy + 1, 2, 1, hex2rgb('#4a5c46'));
    b.rect(cx + 2, fy + 1, 2, 1, hex2rgb('#4a5c46'));
    b.rect(cx - 5, fy - 2, 3, 1, hair.sh2);
    b.rect(cx + 2, fy - 2, 3, 1, hair.sh2);
    b.rect(cx - 2, fy + 5, 4, 1, hex2rgb('#b85560'));
  } else if (mood === 'wipe_a' || mood === 'wipe_b') {
    b.rect(cx - 5, fy + 1, 3, 1, hair.sh2);
    b.rect(cx + 2, fy + 1, 3, 1, hair.sh2);
    b.rect(cx - 6, fy + 3, 3, 2, mix(sk.mid, [255, 110, 130], 0.4));
    b.rect(cx + 3, fy + 3, 3, 2, mix(sk.mid, [255, 110, 130], 0.4));
    b.rect(cx - 2, fy + 6, 4, 1, hex2rgb('#b84c56'));
  } else if (mood === 'look_train') {
    b.rect(cx - 5, fy - 1, 3, 3, [248, 246, 245]);
    b.rect(cx + 2, fy - 1, 3, 3, [248, 246, 245]);
    b.rect(cx - 3, fy - 1, 2, 2, hex2rgb('#4a5c46'));
    b.rect(cx + 3, fy - 1, 2, 2, hex2rgb('#4a5c46'));
    b.set(cx - 3, fy - 1, [255, 255, 255]);
    b.set(cx + 3, fy - 1, [255, 255, 255]);
    b.rect(cx - 5, fy - 2, 3, 1, hair.sh2);
    b.rect(cx + 2, fy - 2, 3, 1, hair.sh2);
    b.rect(cx - 2, fy + 6, 4, 1, hex2rgb('#b85560'));
  } else if (mood === 'cheer') {
    // Überglückliches Zwinkern/Lachen & rote Wangen
    b.rect(cx - 5, fy, 3, 1, hair.sh2);
    b.rect(cx + 2, fy, 3, 1, hair.sh2);
    b.set(cx - 4, fy - 1, hair.sh2);
    b.set(cx + 3, fy - 1, hair.sh2);
    b.rect(cx - 6, fy + 3, 3, 2, mix(sk.mid, [255, 110, 130], 0.5));
    b.rect(cx + 3, fy + 3, 3, 2, mix(sk.mid, [255, 110, 130], 0.5));
    b.rect(cx - 2, fy + 5, 5, 2, [250, 246, 245]);
    b.rect(cx - 2, fy + 7, 5, 1, hex2rgb('#b84c56'));
  } else {
    b.rect(cx - 5, fy - 1, 3, 3, [248, 246, 245]);
    b.rect(cx + 2, fy - 1, 3, 3, [248, 246, 245]);
    b.rect(cx - 4, fy - 1, 2, 3, hex2rgb('#4a5c46'));
    b.rect(cx + 2, fy - 1, 2, 3, hex2rgb('#4a5c46'));
    b.set(cx - 4, fy - 1, [255, 255, 255]);
    b.set(cx + 2, fy - 1, [255, 255, 255]);
    b.rect(cx - 5, fy - 2, 3, 1, hair.sh2);
    b.rect(cx + 2, fy - 2, 3, 1, hair.sh2);
    b.set(cx, fy + 3, sk.sh1);
    b.rect(cx - 2, fy + 5, 4, 1, hex2rgb('#b85560'));
    b.rect(cx - 1, fy + 6, 2, 1, hex2rgb('#db7b84'));
  }

  // 9) Mittelscheitel, seitliche Curtain Bangs & goldene Creolen
  b.ellipse(cx, 10 + br, 9.2, 3.4, hair.mid);
  b.poly([[cx - 9, 9 + br], [cx - 1, 10 + br], [cx - 2, 15 + br], [cx - 10, 21 + br]], hair.mid);
  b.poly([[cx + 1, 10 + br], [cx + 9, 9 + br], [cx + 10, 21 + br], [cx + 2, 15 + br]], hair.mid);
  b.poly([[cx - 10, 14 + br], [cx - 6, 14 + br], [cx - 7, 30 + br], [cx - 11, 29 + br]], hair.mid);
  b.poly([[cx + 6, 14 + br], [cx + 10, 14 + br], [cx + 11, 29 + br], [cx + 7, 30 + br]], hair.mid);
  b.rect(cx - 6, 9 + br, 5, 2, hair.hi1);
  b.rect(cx + 1, 9 + br, 5, 2, hair.hi1);
  b.rect(cx, 8 + br, 1, 3, hair.sh2);
  b.set(cx, 11 + br, sk.mid);
  b.rect(cx - 8, 17 + br, 1, 9, hair.hi2);
  b.rect(cx + 7, 17 + br, 1, 9, hair.hi2);
  b.rect(cx - 8, 20 + br, 1, 3, hex2rgb('#f5c94c'));
  b.rect(cx + 7, 20 + br, 1, 3, hex2rgb('#f5c94c'));

  if (mood === 'wipe_a' || mood === 'wipe_b') {
    const hx = mood === 'wipe_a' ? cx - 1 : cx + 5;
    b.capsule(cx + 17, 29 + br, 2.7, hx + 4, 14 + br, 2.2, coat);
    b.ellipse(hx + 4, 15 + br, 2.9, 2.2, fur);
    b.ellipse(hx, 13 + br, 3.4, 2.1, sk);
    b.rect(hx + (mood === 'wipe_a' ? 5 : -6), 12 + br, 3, 1, sil.hi2);
    b.set(cx + (mood === 'wipe_a' ? 7 : 9), 15 + br, hex2rgb('#7fd0ff'));
  }

  b.applySelOut();
  return b;
}

function buildPlayerSheet() {
  const FW = 56, FH = 124;
  const moods = [
    ['normal', false], ['strain', false], ['panic', false],
    ['relief', false], ['sneak', false], ['shame', false], ['relief', true],
    ['hair_play', false], ['phone_look', false], ['look_train', false],
    ['wipe_a', false], ['wipe_b', false], ['cheer', false],
  ];
  const sheet = new PixBuf(FW * moods.length, FH);
  moods.forEach(([m, fl], i) => sheet.blit(drawPlayerFrame(m, fl), i * FW, 0));
  return { sheet, fw: FW, fh: FH, count: moods.length };
}

/* ==================== 1b. ORTLER DAMENRAD (Seitenansicht nach links, 112×88 px) ==================== */
function buildBikeSheet() {
  const FW = 112, FH = 88;
  const b = new PixBuf(FW, FH);

  const frame = makeRamp('#1c1e26', '#4a5063', '#0b0c12');
  const chrome = makeRamp('#cfd6e3', '#ffffff', '#586278');
  const tire = makeRamp('#23242b', '#454854', '#101116');
  const cream = makeRamp('#dbd4bf', '#f5f0e1', '#8f8773');
  const orange = makeRamp('#f27829', '#ffb35c', '#9e3811');
  const red = makeRamp('#d63838', '#ff7070', '#701818');
  const meshCol = hex2rgb('#1b1d24');
  const meshHi = hex2rgb('#3b404f');

  const drawWheel = (cx, cy) => {
    const rOuter = 20.3, rSide = 18.8, rRim = 17.0, rInner = 15.6;
    // Spokes (thin semi-transparent silver rays)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.18;
      const steps = 16;
      for (let s = 2; s <= steps; s++) {
        const t = (s / steps) * rInner;
        b.set(cx + Math.cos(a) * t, cy + Math.sin(a) * t, chrome.hi1, 145);
      }
    }
    // Orange spoke reflectors (2 per wheel)
    for (const a of [0.85, 3.95]) {
      const rx = cx + Math.cos(a) * 10.5;
      const ry = cy + Math.sin(a) * 10.5;
      b.ellipse(rx, ry, 1.6, 1.2, orange);
    }
    // Tire tread, cream sidewall, silver rim
    for (let py = cy - rOuter - 1; py <= cy + rOuter + 1; py++) {
      for (let px = cx - rOuter - 1; px <= cx + rOuter + 1; px++) {
        const d = Math.hypot(px - cx, py - cy);
        if (d <= rOuter && d > rSide) {
          b.set(px, py, py < cy ? tire.hi1 : tire.mid);
        } else if (d <= rSide && d > rRim) {
          b.set(px, py, py < cy ? cream.hi1 : cream.mid);
        } else if (d <= rRim && d > rInner) {
          b.set(px, py, py < cy ? chrome.hi2 : chrome.mid);
        }
      }
    }
    b.ellipse(cx, cy, 2.2, 2.2, chrome);
  };

  const drawFender = (cx, cy, r, aStart, aEnd) => {
    for (let a = aStart; a <= aEnd; a += 0.04) {
      const fx = cx + Math.cos(a) * r;
      const fy = cy + Math.sin(a) * r;
      b.ellipse(fx, fy, 1.1, 1.1, frame);
    }
  };

  const fx = 26, rx = 84, wy = 65;

  // 1) Rear rack & black wire-mesh basket (behind saddle/stays)
  b.capsule(69, 43, 0.9, 98, 43, 0.9, frame);
  b.capsule(95, 43, 0.8, 84, 65, 0.8, frame);
  b.capsule(74, 43, 0.8, 84, 65, 0.8, frame);
  // Wire basket (wider at top: x=71..107 at y=28, x=74..103 at y=42)
  for (let y = 28; y <= 42; y++) {
    const t = (y - 28) / 14;
    const xL = Math.round(71 + t * 3);
    const xR = Math.round(107 - t * 4);
    for (let x = xL; x <= xR; x++) {
      const isBorder = y === 28 || y === 42 || x === xL || x === xR;
      const isWire = (x % 3 === 0) || (y % 3 === 0);
      if (isBorder) {
        b.set(x, y, y === 28 ? meshHi : meshCol);
      } else if (isWire) {
        b.set(x, y, ((x + y) % 2 === 0) ? meshCol : meshHi, 185);
      }
    }
  }

  // 2) Wheels & fenders
  drawWheel(fx, wy);
  drawWheel(rx, wy);
  drawFender(fx, wy, 21.4, -Math.PI * 0.78, Math.PI * 0.08);
  drawFender(rx, wy, 21.4, -Math.PI * 0.95, Math.PI * 0.12);
  // White/red rear fender tip
  b.rect(104, 69, 2, 3, chrome.hi2);
  b.set(105, 67, red.mid);

  // 3) Kickstand (silver, angled down to ground)
  b.capsule(58, 66, 0.9, 50, 84, 0.9, chrome);
  b.rect(49, 83, 3, 2, tire.sh2);

  // 4) Black Dutch step-through frame
  // Headtube & fork
  b.capsule(37, 29, 1.5, 40, 42, 1.5, frame);
  b.capsule(40, 42, 1.3, fx, wy, 1.1, frame);
  b.set(38, 33, red.mid); // headbadge
  // Curved step-through downtube (from headtube to bottom bracket)
  const dtPts = [
    [39, 36], [43, 47], [48, 56], [54, 62], [59, 65],
  ];
  for (let i = 0; i < dtPts.length - 1; i++) {
    b.capsule(dtPts[i][0], dtPts[i][1], 1.6, dtPts[i + 1][0], dtPts[i + 1][1], 1.6, frame);
  }
  // White "ortler" lettering hint along downtube
  for (const [lx, ly] of [[44, 49], [46, 52], [48, 55], [50, 58]]) {
    b.set(lx, ly, chrome.hi2, 220);
  }
  // Seat tube, chainstays & seatstays
  b.capsule(59, 65, 1.4, 66, 36, 1.4, frame);
  b.set(64, 45, red.mid);
  b.capsule(59, 65, 1.1, rx, wy, 1.0, frame);
  b.capsule(65, 42, 1.1, rx, wy, 1.0, frame);

  // 5) Folding lock (Faltschloss) mounted behind headtube
  b.rect(42, 34, 7, 13, frame.sh2);
  b.rect(43, 35, 5, 11, frame.hi1);
  // Cut out inner hole of lock bracket cleanly
  for (let y = 37; y <= 43; y++) {
    for (let x = 44; x <= 46; x++) {
      const idx = (y * FW + x) * 4;
      b.d[idx + 3] = 0;
    }
  }
  b.rect(42, 46, 4, 3, frame.mid);

  // 6) Chain guard, crank & pedal
  b.capsule(59, 65, 3.6, 84, 65, 2.2, frame);
  b.ellipse(59, 65, 4.2, 4.2, frame);
  b.capsule(59, 65, 1.1, 57, 74, 1.0, chrome);
  b.rect(55, 73, 4, 2, tire.sh2);

  // 7) Chrome handlebars, orange bell & retro silver headlight
  b.capsule(37, 29, 1.2, 35, 16, 1.2, chrome);
  b.capsule(35, 16, 1.1, 43, 15, 1.1, chrome);
  b.capsule(43, 15, 1.5, 49, 17, 1.5, tire); // black grip
  // Orange bell on top of handlebars
  b.ellipse(36, 13, 2.2, 1.8, orange);
  // Retro silver headlight in front of headtube
  b.capsule(37, 31, 0.9, 33, 28, 0.9, chrome);
  b.ellipse(32, 27, 2.8, 2.1, chrome);
  b.rect(29, 26, 1, 2, chrome.hi2);

  // 8) Seatpost & wide black city saddle
  b.capsule(66, 36, 1.1, 67, 30, 1.1, chrome);
  b.ellipse(66, 29, 5.8, 2.3, frame);
  b.capsule(61, 29, 1.4, 69, 28, 2.0, frame);

  b.applySelOut();
  return { sheet: b, fw: FW, fh: FH, count: 1 };
}

/* ==================== 2. SEITENANSICHT NPCs (52×112 px, 6 Frames, blickt nach rechts) ==================== */
function drawNpcFrame(cfg, frameIdx) {
  const W = 52, H = 112;
  const b = new PixBuf(W, H);
  const cx = 25;

  const sk = makeRamp(cfg.skin, '#fff2e3', '#522a3d');
  const top = makeRamp(cfg.top, '#fff3db', '#211833');
  const bot = makeRamp(cfg.bottom, '#eef0ff', '#171329');
  const hair = makeRamp(cfg.hair || '#2e2226', '#fff0e0', '#17101c');
  const acc = makeRamp(cfg.acc || '#ff5ca8', '#fff5e0', '#2b1836');
  const coat = makeRamp(cfg.coatCol || cfg.top, '#fff2db', '#1e1630');
  const shoe = makeRamp(cfg.shoe || '#26222e', '#d6d4e0', '#120d17');
  const sil = makeRamp('#cfd6e3', '#ffffff', '#3d4559');

  // Frames: 0=idle, 1..4=walk, 5=point, 6..8=Sonderframes (Mülleimer / Flasche / Döner essen)
  const strideMap = [0, 7, 1, -7, -1, 0, 0, 0, 0];
  const bobMap = [0, -1, 0, -1, 0, 0, 2, 3, 0];
  const st = strideMap[frameIdx] || 0;
  const bob = bobMap[frameIdx] || 0;

  // 1) Hinterer Arm (schwingt gegenläufig; bei bin_check greift er mit vor)
  const bArmX = frameIdx >= 6 && cfg.role === 'sandler' ? cx + 8 : cx - st * 0.7;
  b.capsule(cx - 1, 36 + bob, 2.8, bArmX, 49 + bob, 2.5, cfg.coat ? coat : top);
  b.capsule(bArmX, 49 + bob, 2.4, bArmX - st * 0.2, 60 + bob, 2.0, cfg.coat ? coat : top);
  b.ellipse(bArmX - st * 0.2, 62 + bob, 2.1, 2.4, sk);

  // 2) Hinteres & vorderes Bein (anatomisch mit Knie-Beugung & Schuhen)
  const drawLeg = (off, isFront) => {
    const hipX = cx;
    const kneeX = cx + off * 0.55;
    const footX = cx + off;
    const colR = isFront ? bot : { hi2: bot.mid, hi1: bot.sh1, mid: bot.sh1, sh1: bot.sh2, sh2: bot.sh2 };

    if (cfg.dress) {
      // Kleid + weiße Socken
      b.capsule(kneeX, 82, 2.4, footX, 95, 2.0, sk);
      b.capsule(footX, 94, 2.3, footX, 103, 2.2, makeRamp('#f0ede6'));
      b.rect(footX - 2, 96, 5, 1, acc.mid);
    } else if (cfg.jorts) {
      // Weite Nadelstreifen-Hose (Styler-Layering!)
      b.capsule(hipX, 65, 4.0, kneeX, 85, 3.8, colR);
      b.capsule(kneeX, 85, 3.8, footX, 102, 3.6, colR);
      for (let py = 72; py < 102; py++) {
        const px = Math.round(hipX + (footX - hipX) * ((py - 65) / 37));
        if (isFront) {
          b.set(px - 1, py, sil.hi1);
          b.set(px + 2, py, sil.mid);
        }
      }
    } else if (cfg.cargo) {
      b.capsule(hipX, 65, 4.2, kneeX, 85, 3.9, colR);
      b.capsule(kneeX, 85, 3.9, footX, 102, 3.4, colR);
      if (isFront) {
        b.rect(kneeX - 2, 76, 5, 7, bot.hi1);
        b.rect(kneeX - 2, 76, 5, 1, bot.sh2);
      }
    } else {
      b.capsule(hipX, 65, 3.5, kneeX, 85, 3.0, colR);
      b.capsule(kneeX, 85, 2.9, footX, 102, 2.4, colR);
      if (cfg.stripe && isFront) {
        for (let py = 66; py < 101; py++) {
          const px = Math.round(hipX + (footX - hipX) * ((py - 65) / 37));
          b.set(px, py, [242, 240, 234]);
        }
      }
      if (cfg.role === 'sandler' && isFront) {
        // Knie-Riss + Flicken auf der alten Hose
        b.rect(kneeX - 2, 83, 4, 3, sk.sh1);
        b.rect(kneeX - 1, 84, 2, 1, sk.mid);
        b.rect(kneeX - 2, 92, 4, 4, hex2rgb('#6b5a48'));
        b.set(kneeX - 2, 92, bot.sh2);
      }
    }

    // Schuhe (Sneaker / Plateau / Loafer / flache Schuhe)
    if (cfg.platform) {
      b.poly([[footX - 3, 101], [footX + 5, 101], [footX + 7, 106], [footX - 3, 106]], shoe.mid);
      b.rect(footX - 3, 106, 10, 3, shoe.sh2);
      b.rect(footX - 1, 102, 4, 2, shoe.hi1);
    } else if (cfg.sneaker) {
      b.poly([[footX - 3, 102], [footX + 6, 103], [footX + 6, 107], [footX - 3, 107]], makeRamp('#eae7e0').mid);
      b.rect(footX - 1, 104, 4, 2, acc.mid);
      b.rect(footX - 3, 107, 9, 2, [255, 255, 255]);
    } else {
      b.poly([[footX - 3, 103], [footX + 6, 104], [footX + 6, 108], [footX - 3, 108]], shoe.mid);
      b.rect(footX - 1, 104, 4, 2, cfg.role === 'sandler' ? hex2rgb('#7d7063') : shoe.hi1);
    }
  };
  drawLeg(-st, false);
  drawLeg(st, true);

  // 3) Torso / Mantel / Kleid / Jorts-Layering
  const ty = 32 + bob;
  if (cfg.coat) {
    const coatBot = (cfg.role === 'teyze' || cfg.role === 'oma') ? 94 : 80;
    b.poly([
      [cx - 8, ty], [cx + 7, ty],
      [cx + 9, coatBot], [cx - 10, coatBot],
    ], coat.mid);
    // Falten & Dither-Wolltextur
    b.ditherRect(cx - 7, ty + 6, 6, coatBot - ty - 10, coat.mid, coat.sh1, 'sparse');
    b.poly([[cx + 1, ty + 2], [cx + 7, ty + 3], [cx + 8, coatBot - 4], [cx + 2, coatBot - 4]], coat.hi1);
    if (cfg.role === 'teyze') {
      // Knopfleiste & Kragen
      for (let by = ty + 8; by < coatBot - 6; by += 8) b.rect(cx + 5, by, 2, 2, coat.sh2);
    }
    if (cfg.role === 'amca') {
      // Kragen + Strickweste
      b.poly([[cx + 2, ty + 1], [cx + 7, ty + 1], [cx + 5, ty + 8], [cx + 2, ty + 6]], [245, 243, 238]);
      b.poly([[cx - 2, ty + 7], [cx + 6, ty + 7], [cx + 6, ty + 28], [cx - 2, ty + 28]], acc.sh1);
    }
    if (cfg.sleepingBag) {
      // Gerollter Schlafsack auf dem Rücken des Sandlers
      b.capsule(cx - 10, ty + 4, 3.8, cx - 10, ty + 20, 3.8, acc);
      b.rect(cx - 14, ty + 8, 8, 1, coat.sh2);
      b.rect(cx - 14, ty + 15, 8, 1, coat.sh2);
    }
    if (cfg.role === 'sandler') {
      // Flicken, Abnutzung, Riss (alter Pulli sichtbar) & ausgefranster Saum
      b.rect(cx - 6, ty + 28, 6, 6, hex2rgb('#7d6346'));
      b.set(cx - 6, ty + 28, coat.sh2);
      b.set(cx - 1, ty + 33, coat.sh2);
      b.rect(cx + 2, ty + 18, 4, 5, hex2rgb('#69503d')); // Riss: alter Pullover darunter
      b.rect(cx + 3, ty + 19, 2, 3, hex2rgb('#8c6b50'));
      // Ausgefranste Mantel-Unterkante
      for (const fx of [-9, -5, 0, 4, 8]) {
        b.rect(cx + fx, coatBot - 2, 2, 3, coat.sh2);
        b.set(cx + fx + 2, coatBot, coat.sh1);
      }
    }
  } else if (cfg.dress) {
    b.poly([[cx - 7, ty], [cx + 7, ty], [cx + 7, ty + 22], [cx - 7, ty + 22]], top.mid);
    b.rect(cx + 1, ty + 2, 5, 16, top.hi1);
    b.poly([[cx - 7, ty + 22], [cx + 7, ty + 22], [cx + 10, 84], [cx - 10, 84]], bot.mid);
    b.rect(cx + 1, ty + 25, 4, 24, bot.hi1);
    b.rect(cx - 3, ty + 34, 3, 3, acc.mid);
  } else {
    const bulk = (cfg.role === 'techno' || cfg.role === 'styler' || cfg.role === 'rapper') ? 2 : 0;
    b.poly([
      [cx - 7 - bulk, ty], [cx + 7 + bulk, ty],
      [cx + 7 + bulk, ty + 33], [cx - 7 - bulk, ty + 33],
    ], top.mid);
    if (cfg.role === 'styler' || cfg.role === 'techno') {
      // Flauschiger Mohair/Bomber-Dither
      b.ditherRect(cx - 6 - bulk, ty + 3, 12 + bulk * 2, 26, top.mid, top.hi1, 'sparse');
    } else if (cfg.role === 'rapper') {
      // Stepp-Puffer/Bomberjacke, weißes T-Shirt & Goldkette
      for (let qy = ty + 7; qy < ty + 30; qy += 7) b.rect(cx - 7, qy, 14, 1, top.sh2);
      b.rect(cx + 1, ty + 2, 6, 26, top.hi1);
      b.poly([[cx + 1, ty], [cx + 7, ty], [cx + 5, ty + 9], [cx + 2, ty + 9]], [245, 243, 238]);
      b.rect(cx + 2, ty + 4, 4, 2, hex2rgb('#ffd23f'));
      b.rect(cx + 3, ty + 6, 3, 4, hex2rgb('#e8b923'));
      b.set(cx + 4, ty + 10, hex2rgb('#fff2a6'));
    } else {
      b.rect(cx + 1, ty + 2, 5, 26, top.hi1);
    }
    if (cfg.role === 'sporty') {
      b.rect(cx - 6, ty + 8, 13, 5, acc.mid);
      b.rect(cx - 6, ty + 13, 13, 2, [244, 242, 236]);
    }
    if (cfg.role === 'punk') {
      // Silber-Revers & Nieten + Patch
      b.poly([[cx + 3, ty + 2], [cx + 7, ty + 4], [cx + 4, ty + 14]], top.hi2);
      for (let py = ty + 4; py < ty + 14; py += 3) b.set(cx + 5, py, sil.hi2);
      b.rect(cx - 5, ty + 19, 5, 6, acc.mid);
    }
    if (cfg.tie) {
      b.rect(cx + 3, ty + 1, 4, 6, [245, 243, 238]);
      b.poly([[cx + 5, ty + 5], [cx + 7, ty + 5], [cx + 7, ty + 20], [cx + 5, ty + 20]], acc.mid);
      b.set(cx + 6, ty + 8, [24, 20, 32]);
      b.set(cx + 6, ty + 13, [24, 20, 32]);
    }
    if (cfg.jorts) {
      // Wachs-Leder-Jorts über der Nadelstreifen-Hose!
      const jR = makeRamp('#211e29', '#6e6485', '#0e0b14');
      b.poly([[cx - 8, ty + 30], [cx + 8, ty + 30], [cx + 10, ty + 49], [cx - 9, ty + 49]], jR.mid);
      b.rect(cx + 2, ty + 32, 4, 14, jR.hi1);
      b.rect(cx - 7, ty + 31, 4, 15, jR.sh1);
    }
  }

  // Karierter Schal (Wave)
  if (cfg.scarf) {
    b.rect(cx - 6, ty - 2, 13, 6, acc.mid);
    b.poly([[cx + 2, ty + 3], [cx + 7, ty + 3], [cx + 7, ty + 18], [cx + 2, ty + 18]], acc.mid);
    b.rect(cx + 2, ty + 6, 5, 2, hex2rgb('#ffd23f'));
    b.rect(cx + 2, ty + 11, 5, 2, [28, 22, 38]);
    b.rect(cx - 4, ty - 1, 9, 2, acc.hi1);
  }

  // Umhängetasche
  if (cfg.bag) {
    for (let i = 0; i < 14; i++) b.rect(cx - 6 + i * 0.9, ty + 2 + i * 1.9, 2, 2, [28, 22, 36]);
    b.rect(cx - 9, ty + 23, 8, 10, makeRamp('#262130').mid);
    b.rect(cx - 8, ty + 25, 6, 4, makeRamp('#262130').hi1);
    if (cfg.charm) b.ellipse(cx - 10, ty + 29, 2.4, 2.6, makeRamp(cfg.charm));
  }

  // 4) Hals & Kopf (Seitenansicht nach rechts, weiches natürliches Profil)
  const hy = 20 + bob;
  b.rect(cx - 2, ty - 4, 5, 5, sk.sh1);
  b.ellipse(cx, hy, 6.2, 7.5, sk);
  b.rect(cx + 5, hy + 1, 2, 2, sk.mid); // weiche Nase
  b.set(cx + 5, hy + 3, sk.sh1);
  b.rect(cx + 2, hy + 5, 3, 1, sk.sh1); // Mundlinie

  // Expressives RPG-Auge (2×3 px + Glanzpunkt)
  b.rect(cx + 2, hy - 2, 3, 3, [248, 246, 244]);
  b.rect(cx + 3, hy - 2, 2, 3, hair.sh2);
  b.set(cx + 3, hy - 2, [255, 255, 255]);
  b.rect(cx + 1, hy - 4, 4, 1, hair.sh2); // Braue

  // Bart / Schnurrbart (Amca, Sandler, gepflegter Rapper-Bart)
  if (cfg.trimBeard) {
    b.poly([
      [cx - 1, hy + 3], [cx + 6, hy + 4],
      [cx + 5, hy + 8], [cx, hy + 8],
    ], hair.sh1);
    b.rect(cx + 2, hy + 4, 3, 1, sk.mid); // Lippenöffnung
  } else if (cfg.beard) {
    b.poly([
      [cx - 2, hy + 3], [cx + 6, hy + 3],
      [cx + 6, hy + 10], [cx + 1, hy + 12], [cx - 3, hy + 8],
    ], hair.mid);
    b.rect(cx + 1, hy + 4, 4, 3, hair.hi1);
  }

  // Pinke ovale Sonnenbrille (Styler)
  if (cfg.glasses) {
    b.rect(cx + 1, hy - 3, 6, 4, [24, 18, 32]);
    b.rect(cx + 2, hy - 2, 4, 2, acc.mid);
    b.set(cx + 3, hy - 2, acc.hi2);
  }

  // Kopfbedeckung / Frisur
  switch (cfg.headwear) {
    case 'hijab':
      b.ellipse(cx - 1, hy, 7.8, 8.6, acc);
      b.poly([[cx - 8, hy + 4], [cx + 5, hy + 6], [cx + 3, hy + 17], [cx - 9, hy + 15]], acc.sh1);
      if (cfg.leopard) {
        // Leopardenmuster auf dem Kopftuch (dunkle Flecken + warmer Kern)
        const spot = hex2rgb('#3b2218'), core = hex2rgb('#965c28');
        for (const [sx, sy] of [[-5, -5], [-1, -6], [3, -4], [-6, 0], [-3, 5], [-6, 10], [-1, 11], [2, 8]]) {
          b.rect(cx + sx, hy + sy, 2, 2, spot);
          b.set(cx + sx, hy + sy, core);
        }
      }
      // Gesichtsfenster
      b.ellipse(cx + 3, hy, 3.8, 5.2, sk);
      b.rect(cx + 2, hy - 2, 3, 3, [248, 246, 244]);
      b.rect(cx + 3, hy - 2, 2, 3, [42, 30, 38]);
      b.set(cx + 3, hy - 2, [255, 255, 255]);
      break;
    case 'takke':
      b.poly([[cx - 7, hy - 4], [cx - 2, hy - 4], [cx - 2, hy + 4], [cx - 7, hy + 4]], hair.mid);
      b.poly([[cx - 7, hy - 3], [cx + 6, hy - 3], [cx + 5, hy - 9], [cx - 6, hy - 9]], [242, 240, 235]);
      b.rect(cx - 5, hy - 8, 9, 2, [255, 255, 255]);
      for (let tx = cx - 5; tx < cx + 5; tx += 3) b.set(tx, hy - 5, [205, 210, 220]);
      break;
    case 'flatcap':
      b.poly([[cx - 7, hy - 4], [cx - 2, hy - 4], [cx - 2, hy + 4], [cx - 7, hy + 4]], hair.mid);
      b.poly([[cx - 8, hy - 3], [cx + 6, hy - 3], [cx + 4, hy - 8], [cx - 6, hy - 8]], acc.mid);
      b.rect(cx + 3, hy - 4, 8, 2, acc.sh1);
      break;
    case 'beanie':
      b.poly([[cx - 7, hy - 4], [cx - 2, hy - 4], [cx - 2, hy + 4], [cx - 7, hy + 4]], hair.mid);
      b.ellipse(cx - 1, hy - 6, 7, 5, acc);
      b.rect(cx - 7, hy - 5, 13, 3, acc.sh1);
      break;
    case 'cap':
      b.poly([[cx - 7, hy - 3], [cx - 2, hy - 3], [cx - 2, hy + 5], [cx - 7, hy + 5]], hair.mid);
      b.ellipse(cx, hy - 6, 7, 4, acc);
      b.rect(cx + 2, hy - 4, 9, 2, acc.sh1);
      break;
    case 'bucket':
      b.ellipse(cx, hy - 6, 6.5, 4.5, acc);
      b.poly([[cx - 9, hy - 3], [cx + 9, hy - 3], [cx + 10, hy - 1], [cx - 10, hy - 1]], acc.hi1);
      break;
    case 'mohawk':
      for (const [sx, sy, sh] of [[-5, 6, 9], [-1, 4, 13], [3, 6, 10]]) {
        b.poly([[cx + sx - 2, hy - 5], [cx + sx, hy - 5 - sh], [cx + sx + 2, hy - 5]], acc.mid);
        b.rect(cx + sx, hy - 5 - sh + 2, 1, sh - 3, acc.hi2);
      }
      break;
    case 'bun':
      b.ellipse(cx - 1, hy - 5, 6.8, 4.2, hair);
      b.ellipse(cx - 9, hy - 2, 3.8, 3.8, hair);
      break;
    case 'bob':
      b.ellipse(cx - 1, hy - 5, 7.2, 4.2, hair);
      b.poly([[cx - 8, hy - 4], [cx - 1, hy - 4], [cx - 1, hy + 11], [cx - 8, hy + 10]], hair.mid);
      b.rect(cx - 6, hy - 5, 7, 1, hair.hi1);
      break;
    case 'fade':
      b.ellipse(cx, hy - 6, 6.4, 3.4, hair);
      b.rect(cx - 5, hy - 8, 9, 3, hair.mid);
      b.rect(cx - 3, hy - 9, 6, 1, hair.hi1);
      b.rect(cx - 6, hy - 4, 3, 5, hair.sh1);
      break;
    default:
      b.ellipse(cx - 1, hy - 5, 6.8, 4.2, hair);
      b.rect(cx - 7, hy - 4, 5, 7, hair.mid);
      b.rect(cx - 5, hy - 6, 6, 1, hair.hi1);
  }

  // 5) Vorderer Arm (schwingt, zeigt, wühlt im Mülleimer, holt Flasche oder isst Döner)
  const armR = cfg.coat ? coat : top;
  const drawDoner = (dx, dy) => {
    // Berliner Döner im dreieckigen Papier mit Fleisch, Salat, Rotkohl & Soße
    b.poly([[dx - 3, dy - 1], [dx + 5, dy - 1], [dx + 3, dy + 8], [dx - 1, dy + 8]], [244, 242, 236]);
    b.poly([[dx - 1, dy + 4], [dx + 4, dy + 4], [dx + 3, dy + 8], [dx - 1, dy + 8]], hex2rgb('#aeb8c9'));
    b.rect(dx - 2, dy - 3, 6, 3, hex2rgb('#6e4126')); // Fleisch
    b.rect(dx - 3, dy - 2, 3, 2, hex2rgb('#5ec247')); // Salat
    b.rect(dx + 2, dy - 2, 2, 2, hex2rgb('#d93848')); // Tomate/Rotkohl
    b.set(dx, dy - 3, [255, 249, 235]); // Knoblauchsoße
    b.set(dx + 3, dy - 3, [255, 249, 235]);
  };

  if (frameIdx === 5) {
    // Ausgestreckter Zeigearm
    b.capsule(cx + 1, ty + 4, 3.0, cx + 18, ty + 3, 2.2, armR);
    b.ellipse(cx + 20, ty + 3, 2.2, 2.0, sk);
    b.rect(cx + 21, ty + 2, 3, 1, sk.hi1);
  } else if (cfg.role === 'sandler' && (frameIdx === 6 || frameIdx === 7)) {
    // Wühlen im orangenen Mülleimer (Arm greift vor/runter)
    const reach = frameIdx === 7 ? 21 : 18;
    const drop = frameIdx === 7 ? 31 : 27;
    b.capsule(cx + 2, ty + 4, 3.0, cx + 12, ty + 18, 2.5, armR);
    b.capsule(cx + 12, ty + 18, 2.4, cx + reach, ty + drop, 2.0, armR);
    b.rect(cx + 9, ty + 14, 3, 3, hex2rgb('#7d6346'));
    b.ellipse(cx + reach + 1, ty + drop, 2.2, 2.2, sk);
  } else if (cfg.role === 'sandler' && frameIdx === 8) {
    // Grüne Pfandflasche stolz aus dem Müll hochziehen
    b.capsule(cx + 1, ty + 4, 3.0, cx + 11, ty + 11, 2.5, armR);
    b.capsule(cx + 11, ty + 11, 2.4, cx + 16, ty + 3, 2.0, armR);
    b.rect(cx + 9, ty + 9, 3, 3, hex2rgb('#7d6346'));
    b.ellipse(cx + 17, ty + 2, 2.2, 2.2, sk);
    b.rect(cx + 16, ty - 8, 4, 10, hex2rgb('#58b842')); // Pfandflasche
    b.rect(cx + 17, ty - 11, 2, 3, hex2rgb('#a8eb98'));
    b.set(cx + 17, ty - 6, hex2rgb('#d9ffce'));
  } else if (cfg.item === 'doner' && (frameIdx === 6 || frameIdx === 7)) {
    // Döner zum Mund führen & abbeißen (Frame 6: Bissen, Frame 7: Kauen)
    const bite = frameIdx === 6;
    const hx = bite ? cx + 11 : cx + 15;
    const hy0 = bite ? hy + 4 : ty + 7;
    if (bite) b.rect(cx + 3, hy + 4, 2, 2, [28, 18, 24]);
    b.capsule(cx + 1, ty + 5, 3.1, cx + 12, ty + 14, 2.6, armR);
    b.capsule(cx + 12, ty + 14, 2.5, hx, hy0, 2.1, armR);
    b.ellipse(hx, hy0, 2.2, 2.2, sk);
    drawDoner(hx - 1, hy0 - 6);
  } else if (cfg.pushCart) {
    // Arm nach vorn zum Einkaufswagen-Griff (mit Ellbogen-Flicken beim Sandler)
    b.capsule(cx + 1, ty + 4, 3.0, cx + 11, ty + 14, 2.5, armR);
    b.capsule(cx + 11, ty + 14, 2.4, cx + 18, ty + 16, 2.0, armR);
    b.rect(cx + 9, ty + 12, 3, 3, hex2rgb('#7d6346'));
    b.ellipse(cx + 19, ty + 16, 2.2, 2.2, sk);
  } else {
    const fElX = cx + st * 0.45;
    const fHaX = cx + st * 0.85;
    b.capsule(cx, ty + 4, 3.0, fElX, ty + 16, 2.6, armR);
    b.capsule(fElX, ty + 16, 2.5, fHaX, ty + 27, 2.1, armR);
    b.ellipse(fHaX, ty + 29, 2.2, 2.5, sk);

    if (cfg.item === 'phone') {
      b.rect(fHaX + 2, ty + 23, 3, 6, [24, 20, 32]);
      b.rect(fHaX + 3, ty + 24, 2, 4, hex2rgb('#8fe0ff'));
    } else if (cfg.item === 'bottle') {
      b.rect(fHaX + 2, ty + 22, 4, 9, hex2rgb('#5db846'));
      b.rect(fHaX + 3, ty + 19, 2, 3, hex2rgb('#d9e3d5'));
    } else if (cfg.item === 'doner') {
      drawDoner(fHaX + 3, ty + 22);
    } else if (cfg.item === 'tesbih') {
      b.rect(fHaX + 1, ty + 31, 2, 6, hex2rgb('#e8b923'));
      b.set(fHaX + 2, ty + 37, hex2rgb('#a87212'));
    } else if (cfg.item === 'cane') {
      b.rect(fHaX + 1, ty + 29, 5, 2, hex2rgb('#694322'));
      b.rect(fHaX + 2, ty + 30, 2, 46 - bob, hex2rgb('#8c5c30'));
    } else if (cfg.item === 'marketBag') {
      b.poly([[fHaX - 2, ty + 29], [fHaX + 8, ty + 29], [fHaX + 9, ty + 44], [fHaX - 3, ty + 44]], hex2rgb('#d9a855'));
      b.rect(fHaX, ty + 23, 2, 7, hex2rgb('#4fa637')); // Lauch
      b.ellipse(fHaX + 5, ty + 27, 2.2, 2.2, makeRamp('#ff8a3d')); // Orange
    } else if (cfg.item === 'tote') {
      b.poly([[fHaX - 2, ty + 30], [fHaX + 7, ty + 30], [fHaX + 8, ty + 43], [fHaX - 2, ty + 43]], [242, 240, 232]);
      b.rect(fHaX + 1, ty + 34, 4, 4, acc.mid);
    } else if (cfg.item === 'skate') {
      b.capsule(cx - 6, ty + 8, 2.4, cx - 5, ty + 34, 2.4, makeRamp('#e74c3c'));
      b.rect(cx - 8, ty + 13, 2, 4, [30, 26, 38]);
      b.rect(cx - 8, ty + 27, 2, 4, [30, 26, 38]);
    }
  }

  b.applySelOut();
  return b;
}

function buildNpcSheet(cfg) {
  const FW = 52, FH = 112, COUNT = cfg.frameCount || 6;
  const sheet = new PixBuf(FW * COUNT, FH);
  for (let i = 0; i < COUNT; i++) sheet.blit(drawNpcFrame(cfg, i), i * FW, 0);
  return { sheet, fw: FW, fh: FH, count: COUNT };
}

/* ==================== 3. HUND, EINKAUFSWAGEN & S-BAHN ==================== */
function buildDogSheet() {
  const FW = 28, FH = 22, COUNT = 3;
  const sheet = new PixBuf(FW * COUNT, FH);
  const fur = makeRamp('#b8834a', '#fff0d6', '#3d241b');
  const col = makeRamp('#e5413b');
  for (let f = 0; f < COUNT; f++) {
    const b = new PixBuf(FW, FH);
    const st = f === 1 ? 2 : f === 2 ? -2 : 0;
    b.capsule(8 + st, 12, 1.5, 7 + st * 1.4, 19, 1.3, fur);
    b.capsule(18 - st, 12, 1.5, 19 - st * 1.4, 19, 1.3, fur);
    b.ellipse(13, 10, 6.5, 3.8, fur);
    b.capsule(7, 9, 1.5, 3, 6 + (f % 2), 1.2, fur); // Schwanz
    b.ellipse(20, 7, 3.5, 3.2, fur); // Kopf
    b.rect(23, 7, 2, 2, [26, 20, 32]); // Nase
    b.ellipse(18, 8, 1.5, 2.5, { hi2: fur.sh1, hi1: fur.sh1, mid: fur.sh1, sh1: fur.sh2, sh2: fur.sh2 }); // Ohr
    b.rect(17, 9, 2, 3, col.mid); // Halsband
    b.applySelOut();
    sheet.blit(b, f * FW, 0);
  }
  return { sheet, fw: FW, fh: FH, count: COUNT };
}

function buildTrolleySheet() {
  const FW = 42, FH = 56, COUNT = 3;
  const sheet = new PixBuf(FW * COUNT, FH);
  const metal = makeRamp('#96a2b5', '#ffffff', '#2d3445');

  // 0: Großer Supermarkt-Einkaufswagen des Sandlers voller Pfandflaschen
  {
    const b = new PixBuf(FW, FH);
    // Schiebegriff links + roter Griff
    b.poly([[4, 14], [10, 14], [12, 36], [9, 36]], metal.mid);
    b.rect(2, 13, 8, 3, hex2rgb('#d63031'));
    // Viele Pfandflaschen im Korb (grün, hellblau, bernstein, klar)
    b.rect(12, 9, 4, 14, hex2rgb('#58b842'));
    b.rect(13, 5, 2, 4, hex2rgb('#58b842'));
    b.rect(17, 7, 5, 16, hex2rgb('#96e0ff'));
    b.rect(18, 4, 3, 3, hex2rgb('#96e0ff'));
    b.rect(23, 10, 4, 13, hex2rgb('#8be07a'));
    b.rect(24, 6, 2, 4, hex2rgb('#8be07a'));
    b.rect(28, 8, 5, 15, hex2rgb('#e8b223'));
    b.rect(29, 5, 3, 3, hex2rgb('#e8b223'));
    b.rect(34, 11, 4, 12, hex2rgb('#70d6ff'));
    // Großer Drahtkorb (trapezförmig wie echter Einkaufswagen)
    b.poly([[10, 17], [39, 17], [36, 36], [12, 36]], metal.mid);
    for (let gx = 13; gx < 37; gx += 4) b.rect(gx, 19, 2, 15, metal.sh2);
    b.rect(12, 23, 25, 2, metal.sh1);
    b.rect(12, 29, 24, 2, metal.sh1);
    b.rect(10, 16, 29, 3, metal.hi2);
    // Untergestell & 4 Lenkrollen
    b.rect(11, 36, 3, 11, metal.sh1);
    b.rect(33, 36, 3, 11, metal.sh1);
    b.rect(11, 45, 26, 3, metal.mid);
    b.ellipse(13, 50, 3.8, 3.8, makeRamp('#262833'));
    b.ellipse(34, 50, 3.8, 3.8, makeRamp('#262833'));
    b.applySelOut();
    sheet.blit(b, 0, 0);
  }
  // 1: Oma-Trolley (Blau), 2: Teyze-Trolley (Pflaume)
  ['#3867b5', '#7b3a59'].forEach((hex, idx) => {
    const b = new PixBuf(FW, FH);
    const bag = makeRamp(hex);
    b.rect(24, 14, 2, 30, metal.sh1);
    b.rect(22, 13, 6, 2, metal.sh2);
    b.poly([[11, 24], [25, 24], [26, 46], [10, 46]], bag.mid);
    b.rect(12, 27, 9, 16, bag.hi1);
    b.rect(11, 24, 14, 4, bag.sh1);
    b.ellipse(14, 49, 4.0, 4.0, makeRamp('#262830'));
    b.applySelOut();
    sheet.blit(b, (idx + 1) * FW, 0);
  });
  return { sheet, fw: FW, fh: FH, count: COUNT };
}

function buildSBahnSheet() {
  // 3 Module à 268×86: 0=linkes Endstück, 1=Mittelwagen, 2=rechtes Endstück
  const FW = 268, FH = 86, COUNT = 3;
  const sheet = new PixBuf(FW * COUNT, FH);
  const roof = makeRamp('#5c6370', '#dce3ef', '#222633');
  const och = makeRamp('#dfa61d', '#fff0a8', '#6b4212');
  const red = makeRamp('#b3222e', '#ff8780', '#3d0e1a');
  const glass = makeRamp('#2a3b4f', '#8eb4d9', '#111824');
  const bogie = makeRamp('#333844', '#8b94a6', '#141721');

  for (let m = 0; m < COUNT; m++) {
    const b = new PixBuf(FW, FH);
    const w = FW - 4;
    // Schräges Dach (y=2..14)
    b.poly([[8, 2], [w - 4, 2], [w, 14], [2, 14]], roof.mid);
    b.rect(10, 4, w - 16, 3, roof.hi1);
    b.ditherRect(14, 7, w - 24, 5, roof.mid, roof.sh1, 'sparse');
    for (let ax = 36; ax < w - 50; ax += 74) {
      b.rect(ax, 4, 28, 7, roof.sh1);
      b.rect(ax + 2, 5, 24, 2, roof.hi1);
    }
    // Wagenkasten (Ocker + Zierstreifen + Rot)
    b.rect(2, 14, w, 28, och.mid);
    b.rect(2, 14, w, 4, och.hi1);
    b.rect(2, 41, w, 2, [242, 238, 228]);
    b.rect(2, 43, w, 28, red.mid);
    b.rect(2, 43, w, 3, red.hi1);
    b.rect(2, 66, w, 5, red.sh1);

    // Fenster + Sitze + Fahrgäste + Doppeltüren
    const doors = [56, 184];
    const wins = [[12, 38], [94, 42], [140, 40], [222, 38]];
    for (let k = 0; k < wins.length; k++) {
      const [wx, ww] = wins[k];
      if ((m === 0 && k === 0) || (m === 2 && k === 3)) continue;
      b.rect(wx, 18, ww, 20, glass.sh2);
      b.rect(wx + 2, 19, ww - 4, 18, glass.mid);
      b.rect(wx + 3, 20, ww - 6, 14, glass.hi1);
      b.rect(wx + 5, 30, 8, 7, glass.sh1); // Sitz
      b.rect(wx + ww - 13, 30, 8, 7, glass.sh1);
      if (k % 2 === 0) {
        b.ellipse(wx + 11, 24, 2.5, 2.5, glass.sh2);
        b.rect(wx + 8, 27, 7, 10, glass.sh2);
      }
      b.rect(wx + 4, 20, 4, 15, [215, 232, 248]);
    }
    for (const dx of doors) {
      b.rect(dx, 17, 32, 52, red.sh1);
      b.rect(dx + 1, 18, 30, 23, och.mid);
      b.rect(dx + 1, 41, 30, 27, red.mid);
      b.rect(dx + 15, 18, 2, 50, red.sh2);
      b.rect(dx + 4, 20, 10, 22, glass.mid);
      b.rect(dx + 18, 20, 10, 22, glass.mid);
      b.rect(dx + 5, 21, 2, 18, glass.hi2);
      b.rect(dx + 19, 21, 2, 18, glass.hi2);
      b.rect(dx + 14, 46, 4, 3, hex2rgb('#ffd23f'));
      b.rect(dx + 2, 68, 28, 2, hex2rgb('#ffd23f'));
    }

    // Kabine für Endwagen (m=0 links, m=2 rechts)
    if (m === 0 || m === 2) {
      const cx0 = m === 0 ? 4 : w - 26;
      b.rect(cx0, 18, 22, 22, glass.sh2);
      b.rect(cx0 + 2, 19, 18, 20, glass.mid);
      b.rect(cx0 + 7, 25, 6, 13, glass.sh2); // Fahrer
      b.rect(cx0 + 3, 14, 16, 3, hex2rgb('#ff9f1c')); // Ziel-LED
      b.rect(m === 0 ? 4 : w - 8, 56, 6, 5, hex2rgb('#fff7b2'));
    }

    // Drehgestelle & Stahlräder
    b.rect(10, 71, w - 20, 4, bogie.sh2);
    b.rect(98, 73, 68, 7, bogie.sh1);
    for (const bx of [20, w - 78]) {
      b.rect(bx, 72, 56, 7, bogie.mid);
      for (const rx of [bx + 10, bx + 44]) {
        b.ellipse(rx, 79, 5.5, 5.5, bogie.sh2);
        b.ellipse(rx, 79, 3.5, 3.5, bogie.hi1);
        b.ellipse(rx, 79, 1.5, 1.5, bogie.hi2);
      }
    }
    b.applySelOut();
    sheet.blit(b, m * FW, 0);
  }
  return { sheet, fw: FW, fh: FH, count: COUNT };
}

/* ==================== 4. ALLE SPRITES GENERIEREN & PACKEN ==================== */
const NPC_SPECS = {
  npc_styler: { role: 'styler', skin: '#e0ac69', hair: '#3b241d', acc: '#ff7aa2', top: '#3c3445', bottom: '#262b38', headwear: 'bob', jorts: true, tie: true, glasses: true, platform: true, bag: true, charm: '#ff7aa2' },
  npc_techno: { role: 'techno', skin: '#f1c27d', hair: '#1d1c22', acc: '#2b2b34', top: '#1e1e24', bottom: '#23252c', headwear: 'bucket', cargo: true, platform: true, bag: true, charm: '#2ec4b6' },
  npc_sporty: { role: 'sporty', skin: '#c68642', hair: '#241a14', acc: '#2d6cdf', top: '#e65c4f', bottom: '#2b3240', headwear: 'cap', stripe: true, sneaker: true, bag: true, item: 'phone' },
  npc_wave: { role: 'wave', skin: '#ffdbac', hair: '#5a3a28', acc: '#a8324a', top: '#6d727d', bottom: '#2e313b', headwear: 'short', coat: true, coatCol: '#8a8e99', scarf: true, tie: true },
  npc_punk: { role: 'punk', skin: '#ffdbac', hair: '#1c1b20', acc: '#ff4fa3', top: '#242329', bottom: '#343640', headwear: 'mohawk', platform: true, item: 'bottle' },
  npc_sara: { role: 'sara', skin: '#f1c27d', hair: '#4a2b1d', acc: '#ffbf00', top: '#e85d75', bottom: '#2f5d8a', headwear: 'bob', dress: true, sneaker: true, item: 'tote' },
  npc_skater: { role: 'skater', skin: '#8d5524', hair: '#221c18', acc: '#e74c3c', top: '#f4a259', bottom: '#3b5ba5', headwear: 'cap', sneaker: true, item: 'skate' },
  npc_rapper: { role: 'rapper', skin: '#cc966c', hair: '#1a181e', acc: '#ffd23f', top: '#1e212a', bottom: '#2b3445', headwear: 'fade', trimBeard: true, sneaker: true, item: 'doner', frameCount: 8 },
  npc_oma: { role: 'oma', skin: '#f2cbb0', hair: '#d8d8de', acc: '#8e6bbf', top: '#7d5ba6', bottom: '#4d3e66', headwear: 'bun', coat: true, coatCol: '#8a68b3' },
  npc_teyze1: { role: 'teyze', skin: '#e6b894', acc: '#b89c78', top: '#857766', bottom: '#473e34', headwear: 'hijab', coat: true, coatCol: '#918270', item: 'marketBag' },
  npc_teyze2: { role: 'teyze', skin: '#dda882', acc: '#6f3654', top: '#2b3d63', bottom: '#222b42', headwear: 'hijab', coat: true, coatCol: '#324670' },
  npc_teyze3: { role: 'teyze', skin: '#e3b28e', acc: '#cfa15a', top: '#2c2930', bottom: '#232028', headwear: 'hijab', leopard: true, coat: true, coatCol: '#38343d', item: 'marketBag' },
  npc_amca1: { role: 'amca', skin: '#deb089', hair: '#c8ccd4', acc: '#f4f4f0', top: '#4a5568', bottom: '#2c313d', headwear: 'takke', beard: true, coat: true, coatCol: '#59657a', item: 'tesbih' },
  npc_amca2: { role: 'amca', skin: '#d8a57d', hair: '#b8bdc7', acc: '#4f463d', top: '#5a4a3f', bottom: '#33302c', headwear: 'flatcap', beard: true, coat: true, coatCol: '#69584c', item: 'cane' },
  npc_sandler: { role: 'sandler', skin: '#d9a47e', hair: '#735842', acc: '#8c5332', top: '#4e5948', bottom: '#383d3a', headwear: 'beanie', beard: true, coat: true, coatCol: '#5b6654', sleepingBag: true, pushCart: true, frameCount: 9 },
};

const atlas = {};
function saveEntry(name, res) {
  const png = res.sheet.toPNG();
  fs.writeFileSync(path.join(SPR_DIR, name + '.png'), png);
  atlas[name] = {
    fw: res.fw,
    fh: res.fh,
    count: res.count,
    uri: 'data:image/png;base64,' + png.toString('base64'),
  };
}

saveEntry('player', buildPlayerSheet());
saveEntry('bike', buildBikeSheet());
for (const [k, cfg] of Object.entries(NPC_SPECS)) {
  saveEntry(k, buildNpcSheet(cfg));
}
saveEntry('npc_dog', buildDogSheet());
saveEntry('trolleys', buildTrolleySheet());
saveEntry('sbahn', buildSBahnSheet());

const jsOut = '/* Automatisch erzeugt von tools/build_assets.js — PNG Sprite Sheets als Data URIs (file://-sicher) */\n'
  + '(function () {\n  \'use strict\';\n  const G = (window.G = window.G || {});\n  G.ATLAS = '
  + JSON.stringify(atlas) + ';\n})();\n';
fs.writeFileSync(path.join(ROOT, 'js', 'sprite_atlas.js'), jsOut);

console.log('Generated', Object.keys(atlas).length, 'PNG sprite sheets in assets/sprites/ and packed js/sprite_atlas.js');
