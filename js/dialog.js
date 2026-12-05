/* Comic-Sprechblasen direkt über den Köpfen (Speech, Shout, Whisper, Thought),
 * Schreibmaschinen-Effekt mit Blip-Sound und Überlappungs-Vermeidung. */
(function () {
  'use strict';
  const G = window.G;
  const MAX_BALLOONS = 5;

  function wrapLines(str, maxChars) {
    const words = String(str).split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      if (!cur) cur = w;
      else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
      else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  class DialogManager {
    constructor() {
      this.list = [];
    }

    reset() {
      this.list.length = 0;
    }

    hasFinal() {
      return this.list.some((b) => b.final);
    }

    /**
     * @param {{x:number,y:number,label?:string,pitch?:number}} speaker
     * @param {string} text
     * @param {object} [o]
     */
    say(speaker, text, o) {
      if (!speaker || !text) return null;
      o = o || {};
      // Eine Blase pro Sprecher: alte Blase desselben Sprechers ersetzen
      for (let i = this.list.length - 1; i >= 0; i--) {
        if (this.list[i].speaker === speaker) this.list.splice(i, 1);
      }
      while (this.list.length >= MAX_BALLOONS) {
        let idx = this.list.findIndex((b) => !b.final && b.delay <= 0);
        if (idx < 0) idx = this.list.findIndex((b) => !b.final);
        if (idx >= 0) this.list.splice(idx, 1);
        else this.list.shift();
      }
      const kind = o.kind || 'speech';
      const str = String(text);
      const sc = kind === 'shout' && str.length <= 14 ? 3 : 2;
      const lines = wrapLines(str, sc === 3 ? 13 : 25);
      const rate = o.rate || (kind === 'shout' ? 12 : kind === 'whisper' ? 9 : 10);
      const punct = (str.match(/[,.!?]/g) || []).length;
      const typeDur = (str.length + punct * 0.7) / rate;
      const baseLife = o.life !== undefined ? o.life : 4.2;
      const delay = Math.max(0, o.delay || 0);
      const b = {
        speaker,
        text: str,
        lines,
        sc,
        kind,
        tag: o.tag !== undefined ? o.tag : (speaker.label || ''),
        color: o.color || (kind === 'thought' ? '#354a6b' : '#1b1b1b'),
        pitch: o.pitch || speaker.pitch || 440,
        // Genug Lesezeit nach Ende der Tipp-Animation garantieren
        life: o.final ? 0 : Math.max(baseLife, typeDur + 3.8),
        final: !!o.final,
        delay,
        shouted: false,
        t: 0,
        chars: 0,
        charAcc: 0,
        rate,
        quiet: !!o.quiet,
      };
      if (delay <= 0 && kind === 'shout' && !b.quiet) {
        b.shouted = true;
        G.Audio.blip(b.pitch * 1.25);
      }
      this.list.push(b);
      return b;
    }

    update(dt) {
      for (let i = this.list.length - 1; i >= 0; i--) {
        const b = this.list[i];
        if (b.delay > 0) {
          b.delay = Math.max(0, b.delay - dt);
          if (b.delay <= 0 && b.kind === 'shout' && !b.shouted && !b.quiet) {
            b.shouted = true;
            G.Audio.blip(b.pitch * 1.25);
          }
          continue;
        }
        b.t += dt;
        if (b.chars < b.text.length) {
          b.charAcc += dt * b.rate;
          while (b.charAcc >= 1 && b.chars < b.text.length) {
            const ch = b.text[b.chars];
            const step = (ch === ',' || ch === '.' || ch === '!' || ch === '?') ? 1.6 : 1;
            if (b.charAcc < step) break;
            b.charAcc -= step;
            b.chars++;
            if (!b.quiet && ch && ch !== ' ' && b.chars % 2 === 1) {
              G.Audio.blip(b.pitch);
            }
          }
        }
        if (b.life > 0 && b.t >= b.life) this.list.splice(i, 1);
      }
    }

    /** Alle offenen Blasen sortiert und garantiert überlappungsfrei auf UI-Ebene zeichnen */
    draw(ctx) {
      const active = this.list.filter((b) => b.delay <= 0);
      if (!active.length) return;
      const items = active.sort((a, b) => (a.speaker.y - b.speaker.y) || (a.speaker.x - b.speaker.x));
      const placed = [];

      // Schutzboxen: HUD-Ecken, NEUKÖLLN-Schild/DB-Anzeiger & Gesicht der Spielerin
      const playerFace = { x: G.ZONE.x - 42, y: G.FLOOR_Y - 196, w: 84, h: 196 };
      const hudBoxes = [
        { x: 10, y: 10, w: 230, h: 78 },
        { x: G.W - 224, y: 10, w: 214, h: 78 },
        { x: 310, y: 12, w: 340, h: 146 },
      ];

      const overlapArea = (a, b) => {
        const ox = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
        const oy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
        return ox * oy;
      };

      for (const b of items) {
        let maxW = 0;
        for (const ln of b.lines) maxW = Math.max(maxW, G.Pix.measure(ln, b.sc));
        const padX = b.kind === 'shout' ? 16 : 12;
        const padY = b.kind === 'shout' ? 12 : 9;
        const lineH = 7 * b.sc + 4;
        const w = Math.max(56, maxW + padX * 2);
        const h = b.lines.length * lineH - 4 + padY * 2;
        const tagH = b.tag ? 14 : 0;
        const bw = w, bh = h + tagH;

        const sx = b.speaker.x;
        const sy = b.speaker.y - (b.speaker.headH || 178);
        const ix = Math.round(G.clamp(sx - bw / 2, 12, G.W - bw - 12));
        const iy = Math.round(G.clamp(sy - bh - 12, 12, 340 - bh));

        const guards = hudBoxes.slice();
        if (b.speaker.x !== G.ZONE.x || b.speaker.y !== G.ZONE.y) guards.push(playerFace);
        for (const p of placed) guards.push({ x: p.x - 8, y: p.y - 8, w: p.w + 16, h: p.h + 16 });

        const cands = [[ix, iy]];
        for (const g of guards) {
          cands.push([ix, g.y - bh - 8]);
          cands.push([ix, g.y + g.h + 8]);
          cands.push([g.x - bw - 8, iy]);
          cands.push([g.x + g.w + 8, iy]);
        }
        for (const dy of [-46, -92, 42, -138, 86]) {
          for (const dx of [0, -90, 90, -180, 180, -270, 270]) {
            cands.push([ix + dx, iy + dy]);
          }
        }

        let best = { x: ix, y: iy, w: bw, h: bh }, bestPen = Infinity;
        for (const [cx0, cy0] of cands) {
          const cand = {
            x: Math.round(G.clamp(cx0, 12, G.W - bw - 12)),
            y: Math.round(G.clamp(cy0, 12, 355 - bh)),
            w: bw,
            h: bh,
          };
          let area = 0;
          for (const g of guards) area += overlapArea(cand, g);
          const dist = Math.abs(cand.x - ix) + Math.abs(cand.y - iy) * 1.3;
          const pen = area * 10000 + dist;
          if (pen < bestPen) {
            bestPen = pen;
            best = cand;
            if (area === 0 && dist === 0) break;
          }
        }
        placed.push(best);

        this.drawOne(ctx, b, best.x, best.y + tagH, w, h, sx, sy);
      }
    }

    drawOne(ctx, b, x, y, w, h, sx, sy) {
      const pop = G.easeOutBack(Math.min(1, b.t * 4.5));
      const cx = x + w / 2, cy = y + h / 2;
      const shakeX = b.kind === 'shout' && b.t < 0.7 ? Math.round(Math.sin(b.t * 58) * 2) : 0;
      const shakeY = b.kind === 'shout' && b.t < 0.7 ? Math.round(Math.cos(b.t * 46) * 1.5) : 0;

      ctx.save();
      ctx.translate(cx + shakeX, cy + shakeY);
      ctx.scale(pop, pop);
      ctx.translate(-w / 2, -h / 2);

      // Einheitliche saubere Comic-Box für alle Sprech-/Ruf-/Flüsterblasen (wie bei der Hauptfigur)
      if (b.kind === 'thought') {
        this.drawThoughtBox(ctx, w, h, sx - x, sy - y);
      } else {
        this.drawSpeechBox(ctx, w, h, b.kind === 'shout' ? '#fff8dc' : '#ffffff');
      }

      // Schwänzchen zur Mund-Position (nicht bei Thought, da gibt's Wölkchen)
      if (b.kind !== 'thought') {
        const tx = G.clamp(sx - x, 14, w - 22);
        const dirY = sy > y + h ? 1 : -1;
        const baseY = dirY > 0 ? h : 0;
        ctx.fillStyle = '#18141c';
        ctx.fillRect(tx - 2, baseY, 10, 6 * dirY);
        ctx.fillRect(tx + 1, baseY + 5 * dirY, 5, 5 * dirY);
        ctx.fillStyle = b.kind === 'shout' ? '#fff8dc' : '#ffffff';
        ctx.fillRect(tx, baseY - 2 * dirY, 6, 6 * dirY);
      }

      // Kleiner Sprecher-Name-Tag am oberen Rand
      if (b.tag && b.kind !== 'thought') {
        const tw = G.Pix.measure(b.tag, 1) + 8;
        const tx0 = 6, ty0 = -11;
        ctx.fillStyle = '#18141c';
        ctx.fillRect(tx0, ty0, tw, 11);
        ctx.fillStyle = b.kind === 'shout' ? '#ffd23f' : '#e8ecf2';
        ctx.fillRect(tx0 + 2, ty0 + 2, tw - 4, 7);
        G.Pix.text(ctx, b.tag, tx0 + 4, ty0 + 5.5, { scale: 1, color: '#18141c', baseline: 'middle' });
      }

      // Schreibmaschinen-Text (pro Zeile fest zentriert, damit Zeichen beim Tippen nicht springen)
      const padX = b.kind === 'shout' ? 16 : 12;
      const padY = b.kind === 'shout' ? 12 : 9;
      const lineH = 7 * b.sc + 4;
      let rem = b.chars;
      for (let i = 0; i < b.lines.length; i++) {
        if (rem <= 0) break;
        const ln = b.lines[i];
        const part = ln.slice(0, rem);
        rem -= ln.length + 1;
        if (part) {
          const startX = Math.round((w - G.Pix.measure(ln, b.sc)) / 2);
          G.Pix.text(ctx, part, startX, padY + i * lineH, {
            scale: b.sc, color: b.color, align: 'left',
          });
        }
      }
      ctx.restore();
    }

    drawSpeechBox(ctx, w, h, fill) {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(4, 4, w, h);
      ctx.fillStyle = '#18141c';
      ctx.fillRect(2, 0, w - 4, h);
      ctx.fillRect(0, 2, w, h - 4);
      ctx.fillStyle = fill || '#ffffff';
      ctx.fillRect(3, 3, w - 6, h - 6);
    }

    drawWhisperBox(ctx, w, h) {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#18141c';
      for (let px = 2; px < w - 4; px += 8) {
        ctx.fillRect(px, 0, 4, 2);
        ctx.fillRect(px, h - 2, 4, 2);
      }
      for (let py = 2; py < h - 4; py += 8) {
        ctx.fillRect(0, py, 2, 4);
        ctx.fillRect(w - 2, py, 2, 4);
      }
    }

    drawShoutBox(ctx, w, h) {
      ctx.fillStyle = '#18141c';
      ctx.fillRect(0, 0, w, h);
      // Zackige Spitzen außen
      for (let px = 6; px < w - 6; px += 12) {
        ctx.fillRect(px, -4, 6, 4);
        ctx.fillRect(px + 3, h, 6, 4);
      }
      for (let py = 6; py < h - 6; py += 12) {
        ctx.fillRect(-4, py, 4, 6);
        ctx.fillRect(w, py + 3, 4, 6);
      }
      ctx.fillStyle = '#fff8dc';
      ctx.fillRect(3, 3, w - 6, h - 6);
    }

    drawThoughtBox(ctx, w, h, relX, relY) {
      ctx.fillStyle = '#18141c';
      ctx.fillRect(4, 0, w - 8, h);
      ctx.fillRect(0, 4, w, h - 8);
      ctx.fillStyle = '#f5f9ff';
      ctx.fillRect(4, 3, w - 8, h - 6);
      ctx.fillRect(3, 4, w - 6, h - 8);
      // Kleine Gedanken-Kreise Richtung Kopf
      const cx = G.clamp(relX, 12, w - 12);
      ctx.fillStyle = '#18141c';
      G.circle(ctx, cx, h + 6, 5);
      G.circle(ctx, cx - 2, h + 15, 3);
      ctx.fillStyle = '#f5f9ff';
      G.circle(ctx, cx, h + 6, 3);
      G.circle(ctx, cx - 2, h + 15, 1.5);
    }
  }

  G.Dialog = new DialogManager();
})();
