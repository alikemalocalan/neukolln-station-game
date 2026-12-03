/* Einstieg: Canvas-Skalierung (Pixel-perfekt), Spielschleife, Menüs */
(function () {
  'use strict';
  const G = window.G;
  const $ = (id) => document.getElementById(id);

  const app = $('app'), wrap = $('wrap'), canvas = $('game');
  const ctx = canvas.getContext('2d');

  // Wienerisch: dawischt = erwischt, gschassn = gefurzt, z'vü = zu viel, ur = sehr
  const REASONS = {
    caught: ['DAWISCHT!', 'Do is wer direkt nebn ihr gstandn – und weit und breit ka Zug, der den Schas übertönt hätt.'],
    smell: ['AM GSTANK DAWISCHT!', 'De Duftwolkn is no in da Luft ghängt. De Leit hom sofort gwusst, wer des woa.'],
    silent: ["Z'VÜ GSCHLICHN!", 'Leise woa er jo, da Schleicha – owa wer nebn ihr steht, riacht des trotzdem. Ur grausig!'],
    burst: ['GPLATZT!', "Sie hot's nimma haltn kennan … da ganze Bahnsteig hot's ghört. Jessasmaria!"],
  };
  const TITLE_COLORS = { caught: '#e5413b', smell: '#8fd16a', silent: '#8aa845', burst: '#f2b134' };

  let overAt = 0;
  const game = new G.Game(ctx, { onGameOver: showOver });
  G.Input.init(canvas);

  /* ---------- Pixel-Überschriften im DOM ---------- */
  function pixelHeading(el, text, scale, color) {
    el.textContent = '';
    el.setAttribute('aria-label', text);
    const c = G.Pix.toCanvas(text, scale, color, '#1b1b1b');
    c.className = 'pix';
    c.style.width = 'calc(var(--u) * ' + c.width + 'px)';
    c.style.height = 'calc(var(--u) * ' + c.height + 'px)';
    el.appendChild(c);
  }
  pixelHeading($('title'), 'SCHAS-ALARM', 7, '#6cc04a');

  /* ---------- Handy: Vollbild + Querformat ---------- */
  const fsEl = document.documentElement;
  const canFullscreen = !!(fsEl.requestFullscreen || fsEl.webkitRequestFullscreen);
  function goFullscreen() {
    if (!canFullscreen || document.fullscreenElement || document.webkitFullscreenElement) return;
    try {
      const p = (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl);
      const lock = () => {
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
      };
      if (p && p.then) p.then(lock).catch(() => {});
      else lock();
    } catch (e) { /* z. B. im iframe ohne allow="fullscreen" */ }
  }
  if (G.isTouch && canFullscreen) $('btn-full').hidden = false;
  $('btn-full').addEventListener('click', goFullscreen);
  pixelHeading($('pause-title'), 'PAUSE', 7, '#f2b134');

  /* ---------- Skalierung: 16:9, möglichst ganzzahlige Pixelgröße ---------- */
  function fit() {
    const w = app.clientWidth, h = app.clientHeight;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const sFit = Math.min(w / G.W, h / G.H);
    const worldW = G.WORLD_W || (G.W / G.PIX);
    const devPerPx = (sFit * G.W * dpr) / worldW;
    const n = Math.floor(devPerPx);
    // ganzzahlig, wenn dabei höchstens 15 % Fläche verloren gehen
    const cssW = n >= 2 && n / devPerPx > 0.85 ? (worldW * n) / dpr : G.W * sFit;
    const cssH = (cssW * G.H) / G.W;
    wrap.style.width = cssW + 'px';
    wrap.style.height = cssH + 'px';
    wrap.style.setProperty('--u', String(cssW / G.W));
    canvas.width = Math.max(1, Math.round(cssW * dpr));
    canvas.height = Math.max(1, Math.round(cssH * dpr));
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    ctx.setTransform(canvas.width / G.W, 0, 0, canvas.height / G.H, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(app);
  fit();

  /* ---------- Bildschirme ---------- */
  function show(id, stateName) {
    ['menu', 'pause', 'over'].forEach((o) => $(o).classList.toggle('show', o === id));
    wrap.dataset.state = stateName || id || 'playing';
  }

  function start() {
    if (G.isTouch) goFullscreen();
    G.Audio.init();
    G.Audio.click();
    G.Input.reset();
    game.start();
    show(null);
  }

  function watch() {
    if (G.isTouch) goFullscreen();
    G.Audio.init();
    G.Audio.click();
    G.Input.reset();
    game.watch();
    show(null, 'watch');
  }

  function toMenu() {
    G.Audio.click();
    game.toMenu();
    $('menu-best').textContent = game.best.toLocaleString('de-DE');
    show('menu');
  }

  function pause() {
    if (game.pause()) show('pause');
  }

  function resume() {
    G.Audio.click();
    G.Input.reset();
    game.resume();
    show(null);
  }

  function showOver(r) {
    const [title, text] = REASONS[r.reason] || REASONS.caught;
    pixelHeading($('over-title'), title, title.length > 12 ? 5 : 7, TITLE_COLORS[r.reason] || '#e5413b');
    $('over-reason').textContent = text;
    $('over-trains').textContent = String(r.trains);
    $('over-score').textContent = r.score.toLocaleString('de-DE');
    $('over-best').textContent = r.best.toLocaleString('de-DE');
    $('over-time').textContent = Math.floor(r.time) + ' s';
    $('over-level').textContent = String(r.level);
    $('over-new').style.display = r.newRecord ? 'block' : 'none';
    overAt = performance.now();
    show('over');
  }

  function updateMuteIcon() {
    const m = G.Audio.isMuted();
    $('btn-mute').textContent = m ? 'TON: AUS' : 'TON: AN';
  }

  $('btn-start').addEventListener('click', start);
  $('btn-watch').addEventListener('click', watch);
  $('btn-back').addEventListener('click', toMenu);
  $('btn-restart').addEventListener('click', start);
  $('btn-resume').addEventListener('click', resume);
  $('btn-menu').addEventListener('click', toMenu);
  $('btn-menu2').addEventListener('click', toMenu);
  $('btn-pause').addEventListener('click', pause);
  $('btn-mute').addEventListener('click', () => {
    G.Audio.init();
    G.Audio.toggleMute();
    updateMuteIcon();
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.code;
    if (k === 'KeyM') {
      G.Audio.init();
      G.Audio.toggleMute();
      updateMuteIcon();
    } else if (k === 'KeyP' || k === 'Escape') {
      if (game.state === 'playing') pause();
      else if (game.state === 'paused') resume();
      else if (game.state === 'watch') toMenu();
    } else if (k === 'Enter' || k === 'Space') {
      if (game.state === 'menu') start();
      else if (game.state === 'watch' && k === 'Enter') toMenu();
      else if (game.state === 'paused' && k === 'Enter') resume();
      else if (game.state === 'over' && performance.now() - overAt > 700) start();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('blur', pause);

  /* ---------- Schleife ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    game.update(dt, G.Input);
    game.draw();
    requestAnimationFrame(frame);
  }

  $('menu-best').textContent = game.best.toLocaleString('de-DE');
  updateMuteIcon();
  show('menu');
  requestAnimationFrame(frame);
})();
