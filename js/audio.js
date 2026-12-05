/* Web Audio ile sentezlenen tüm sesler — hiç ses dosyası yok */
(function () {
  'use strict';
  const G = window.G;

  let ctx = null, master = null, brown = null, white = null, voice = null, hiss = null;
  let unlocked = false, htmlUnlocked = false, htmlTag = null;
  let muted = G.storage.get('gazKacagi.muted', '0') === '1';
  const VOLUME = 0.8;
  // Gültige 46-Byte 1-Sample-Stille-WAV (schaltet iOS-Safari-Medienkanal auch bei Stummschalter frei)
  const SILENT_WAV = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==';

  function setPlaybackSession() {
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession && navigator.audioSession.type !== 'playback') {
        navigator.audioSession.type = 'playback';
      }
    } catch (e) { /* älteres iOS */ }
  }

  function unlockHtmlAudio() {
    if (htmlUnlocked || typeof document === 'undefined' || !document.createElement) return;
    try {
      if (!htmlTag) {
        htmlTag = document.createElement('audio');
        if (!htmlTag || typeof htmlTag.play !== 'function') return;
        htmlTag.setAttribute('playsinline', '');
        htmlTag.playsInline = true;
        htmlTag.preload = 'auto';
        htmlTag.src = SILENT_WAV;
      }
      const p = htmlTag.play();
      if (p && p.then) {
        p.then(() => { htmlUnlocked = true; }).catch(() => {});
      } else {
        htmlUnlocked = true;
      }
    } catch (e) { /* headless / sim */ }
  }

  function makeNoise(kind) {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      } else {
        d[i] = w;
      }
    }
    return buf;
  }

  function unlock() {
    setPlaybackSession();
    unlockHtmlAudio();
    if (!ctx || ctx.state === 'closed') return;
    if (ctx.state !== 'running') {
      try {
        const p = ctx.resume();
        if (p && p.then) {
          p.then(() => {
            if (ctx && ctx.state === 'running') unlocked = true;
          }).catch(() => {});
        }
      } catch (e) {}
    }
    if (!unlocked) {
      try {
        const b = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
        const s = ctx.createBufferSource();
        s.buffer = b;
        s.connect(ctx.destination);
        s.start(0);
        if (ctx.state === 'running') unlocked = true;
      } catch (e) {}
    }
  }

  /** Tarayıcı kuralı: AudioContext ilk kullanıcı etkileşiminde başlatılmalı */
  function init() {
    setPlaybackSession();
    if (!ctx) {
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : VOLUME;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
      brown = makeNoise('brown');
      white = makeNoise('white');
    }
    unlock();
  }

  // iPhone / iOS Safari: jede Touch-, Klick- oder Tastengeste entsperrt Audio sofort (auch nach "interrupted")
  if (typeof window !== 'undefined' && window.addEventListener) {
    const wake = () => init();
    ['touchstart', 'touchend', 'pointerdown', 'mousedown', 'keydown', 'click'].forEach((ev) => {
      window.addEventListener(ev, wake, { capture: true, passive: true });
    });
    window.addEventListener('pageshow', () => {
      if (ctx && ctx.state !== 'running') unlock();
    });
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && ctx && ctx.state !== 'running') unlock();
      });
    }
  }

  const ok = () => !!ctx && ctx.state !== 'closed';

  function envGain(t, attack, peak, dur) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.01));
    g.connect(master);
    return g;
  }

  function tone(type, f0, f1, dur, vol, delay) {
    if (!ok()) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(envGain(t, 0.01, vol, dur));
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(buf, dur, vol, ftype, freq, delay, q) {
    if (!ok()) return;
    const t = ctx.currentTime + (delay || 0);
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = ftype;
    f.frequency.value = freq;
    f.Q.value = q || 1;
    s.connect(f);
    f.connect(envGain(t, 0.005, vol, dur));
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur + 0.05);
  }

  /* ---------- Sürekli gaz sesi (basılı tutulduğu sürece) ---------- */
  function startFart(intensity) {
    if (!ok() || voice) return;
    const t = ctx.currentTime;
    const base = G.rand(65, 105);

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.35 + 0.35 * intensity, t + 0.03);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 350 + 600 * intensity;
    filter.Q.value = 6;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(base * 1.6, t);
    osc.frequency.exponentialRampToValueAtTime(base, t + 0.12);

    // "pırpır" titreşimi: frekansı kare dalga ile modüle et
    const flutter = ctx.createOscillator();
    flutter.type = 'square';
    flutter.frequency.value = G.rand(18, 30);
    const flutterDepth = ctx.createGain();
    flutterDepth.gain.value = base * 0.3;
    flutter.connect(flutterDepth);
    flutterDepth.connect(osc.frequency);

    // genlik dalgalanması
    const am = ctx.createGain();
    am.gain.value = 0.55;
    const amOsc = ctx.createOscillator();
    amOsc.frequency.value = G.rand(9, 15);
    const amDepth = ctx.createGain();
    amDepth.gain.value = 0.45;
    amOsc.connect(amDepth);
    amDepth.connect(am.gain);

    // hava sesi
    const n = ctx.createBufferSource();
    n.buffer = brown;
    n.loop = true;
    const nGain = ctx.createGain();
    nGain.gain.value = 0.6;

    osc.connect(am);
    n.connect(nGain);
    nGain.connect(am);
    am.connect(filter);
    filter.connect(out);
    out.connect(master);

    osc.start(t);
    flutter.start(t);
    amOsc.start(t);
    n.start(t, Math.random());
    voice = { out, osc, flutter, amOsc, n, filter, base };
  }

  function updateFart(intensity) {
    if (!voice || !ok()) return;
    const t = ctx.currentTime, v = voice;
    v.osc.frequency.setTargetAtTime(v.base * G.rand(0.75, 1.3), t, 0.06);
    v.flutter.frequency.setTargetAtTime(G.rand(14, 34), t, 0.08);
    v.filter.frequency.setTargetAtTime(300 + 700 * intensity, t, 0.08);
  }

  function stopFart() {
    if (!voice || !ok()) {
      voice = null;
      return;
    }
    const v = voice;
    voice = null;
    const t = ctx.currentTime;
    v.out.gain.cancelScheduledValues(t);
    v.out.gain.setValueAtTime(Math.max(0.0001, v.out.gain.value), t);
    v.out.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    v.osc.frequency.setTargetAtTime(v.base * 1.8, t, 0.05); // sonda küçük "vık"
    const end = t + 0.2;
    [v.osc, v.flutter, v.amOsc, v.n].forEach((o) => o.stop(end));
  }

  /* ---------- Leiser Gasleck-Zischton ("pissss") ---------- */
  function startHiss(intensity) {
    if (!ok() || hiss) return;
    const t = ctx.currentTime;
    const lvl = 0.08 + 0.09 * (intensity || 0.5);

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(lvl, t + 0.045);

    const src = ctx.createBufferSource();
    src.buffer = white;
    src.loop = true;

    const hi = ctx.createBiquadFilter();
    hi.type = 'bandpass';
    hi.frequency.value = 4600 + 1600 * (intensity || 0.5);
    hi.Q.value = 2.2;

    const mid = ctx.createBiquadFilter();
    mid.type = 'bandpass';
    mid.frequency.value = 2000 + 600 * (intensity || 0.5);
    mid.Q.value = 3.0;
    const midGain = ctx.createGain();
    midGain.gain.value = 0.45;

    // Leichte Druckschwankung im Gasstrahl
    const lfo = ctx.createOscillator();
    lfo.frequency.value = G.rand(6, 10);
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 420;
    lfo.connect(lfoDepth);
    lfoDepth.connect(hi.frequency);

    src.connect(hi);
    src.connect(mid);
    hi.connect(out);
    mid.connect(midGain);
    midGain.connect(out);
    out.connect(master);

    src.start(t, Math.random());
    lfo.start(t);
    hiss = { out, src, lfo, hi, mid };
  }

  function updateHiss(intensity) {
    if (!hiss || !ok()) return;
    const t = ctx.currentTime, h = hiss;
    h.hi.frequency.setTargetAtTime(4400 + 1800 * (intensity || 0.5) + G.rand(-180, 180), t, 0.06);
    h.mid.frequency.setTargetAtTime(1900 + 700 * (intensity || 0.5), t, 0.08);
    h.out.gain.setTargetAtTime(0.08 + 0.09 * (intensity || 0.5), t, 0.08);
  }

  function stopHiss() {
    if (!hiss || !ok()) {
      hiss = null;
      return;
    }
    const h = hiss;
    hiss = null;
    const t = ctx.currentTime;
    h.out.gain.cancelScheduledValues(t);
    h.out.gain.setValueAtTime(Math.max(0.0001, h.out.gain.value), t);
    h.out.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    const end = t + 0.16;
    [h.src, h.lfo].forEach((o) => o.stop(end));
  }

  G.Audio = {
    init,
    startFart,
    updateFart,
    stopFart,
    startHiss,
    updateHiss,
    stopHiss,
    hmm() {
      tone('triangle', 230, 170, 0.4, 0.22);
      tone('sine', 460, 340, 0.4, 0.05);
    },
    whoosh() {
      noise(white, 0.22, 0.12, 'bandpass', 1200, 0, 0.8);
    },
    scribble() { // Kuli auf Block
      noise(white, 0.07, 0.025, 'bandpass', 3500, 0, 2);
    },
    clack() { // Schienenstoß: ta-dam
      noise(brown, 0.07, 0.22, 'lowpass', 240);
      noise(brown, 0.07, 0.18, 'lowpass', 220, 0.13);
    },
    train(dur) { // Zugdurchfahrt: Rauschen + Schienenstöße + Quietschen
      if (!ok()) return;
      const t = ctx.currentTime;
      const s = ctx.createBufferSource();
      s.buffer = brown;
      s.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(300, t);
      f.frequency.linearRampToValueAtTime(950, t + dur * 0.5);
      f.frequency.linearRampToValueAtTime(300, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.9, t + 0.5);
      g.gain.setValueAtTime(0.9, t + Math.max(0.6, dur - 0.6));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.3);
      s.connect(f);
      f.connect(g);
      g.connect(master);
      s.start(t, Math.random());
      s.stop(t + dur + 0.4);
      for (let k = 0.3; k < dur; k += 0.22) noise(brown, 0.05, 0.35, 'lowpass', 260, k);
      tone('sawtooth', 1800, 1650, dur * 0.8, 0.012, 0.2);
    },
    chime() { // Ansage-Gong
      tone('sine', 784, 784, 0.7, 0.16);
      tone('sine', 622, 622, 1.0, 0.16, 0.38);
    },
    growl() {
      if (!ok()) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(70, t);
      o.frequency.linearRampToValueAtTime(45, t + 0.9);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 180;
      const am = ctx.createGain();
      am.gain.value = 0.5;
      const l = ctx.createOscillator();
      l.frequency.value = 7;
      const ld = ctx.createGain();
      ld.gain.value = 0.5;
      l.connect(ld);
      ld.connect(am.gain);
      o.connect(f);
      f.connect(am);
      am.connect(envGain(t, 0.08, 0.55, 0.95));
      o.start(t);
      l.start(t);
      o.stop(t + 1);
      l.stop(t + 1);
    },
    caught() {
      // hüzünlü trombon: wah wah wah waaah
      tone('square', 494, 494, 0.16, 0.12);
      tone('square', 466, 466, 0.16, 0.12, 0.2);
      tone('square', 440, 440, 0.16, 0.12, 0.4);
      tone('square', 415, 330, 0.7, 0.13, 0.6);
    },
    burst() {
      noise(brown, 1.6, 0.9, 'lowpass', 700);
      tone('sawtooth', 90, 30, 1.4, 0.35);
      noise(white, 0.4, 0.2, 'lowpass', 2000);
    },
    levelUp() {
      [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.14, 0.14, i * 0.08));
    },
    brave() {
      tone('triangle', 880, 1320, 0.12, 0.08);
    },
    click() {
      tone('sine', 660, 990, 0.07, 0.1);
    },
    blip(pitch) { // Dialog-Schreibmaschine (kurzer Sprech-Blip)
      if (!ok()) return;
      const f = (pitch || 440) * G.rand(0.95, 1.05);
      tone('square', f, f * 1.04, 0.032, 0.032);
    },
    blame() { // Sündenbock-Moment (komischer Akzent)
      tone('triangle', 520, 780, 0.1, 0.14);
      tone('triangle', 780, 620, 0.14, 0.12, 0.08);
    },
    rapBeat() { // Berliner Rap-Piano-Motiv & Boom-Bap-Beat für Bushido-Einlage
      if (!ok()) return;
      const bar = (arp, d) => {
        tone('sine', 115, 40, 0.14, 0.13, d);
        arp.forEach((f, i) => tone('triangle', f, f, 0.28, 0.045, d + i * 0.22));
        noise(white, 0.04, 0.025, 'highpass', 5200, d + 0.36);
        noise(white, 0.09, 0.055, 'bandpass', 1800, d + 0.66, 1.2);
      };
      bar([261.6, 311.1, 392.0, 311.1], 0);
      bar([261.6, 311.1, 415.3, 311.1], 1.1);
      bar([233.1, 293.7, 349.2, 293.7], 2.2);
    },
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      G.storage.set('gazKacagi.muted', muted ? '1' : '0');
      if (master) master.gain.setTargetAtTime(muted ? 0 : VOLUME, ctx.currentTime, 0.02);
      return muted;
    },
    bind(events) {
      if (!events || typeof events.on !== 'function') return;
      events.on('train:announce', (d) => { if (!d || !d.quiet) G.Audio.chime(); });
      events.on('train:passing', (d) => { if (d && !d.quiet) G.Audio.train(d.duration); });
      events.on('level:up', () => G.Audio.levelUp());
      events.on('train:bonus', () => G.Audio.brave());
      events.on('scapegoat:triggered', () => G.Audio.blame());
      events.on('player:growl', () => G.Audio.growl());
      events.on('game:lose', (d) => {
        if (d && d.reason === 'burst') G.Audio.burst();
        else G.Audio.caught();
      });
      events.on('fart:start', (d) => {
        if (!d) return;
        if (d.mode === 'loud') G.Audio.startFart(d.pressure);
        else if (d.mode === 'silent') G.Audio.startHiss(d.pressure);
      });
      events.on('fart:tick', (d) => {
        if (!d) return;
        if (d.mode === 'loud') G.Audio.updateFart(d.pressure);
        else if (d.mode === 'silent') G.Audio.updateHiss(d.pressure);
      });
      events.on('fart:stop', (d) => {
        if (!d) return;
        if (d.mode === 'loud') G.Audio.stopFart();
        else if (d.mode === 'silent') G.Audio.stopHiss();
      });
    },
  };
})();
