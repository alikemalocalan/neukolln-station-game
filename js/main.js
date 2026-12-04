/* Einstieg: Canvas-Skalierung (Pixel-perfekt), Spielschleife, Menüs */
(function () {
  'use strict';
  const G = window.G;
  const $ = (id) => document.getElementById(id);

  const app = $('app'), wrap = $('wrap'), canvas = $('game');
  const ctx = canvas.getContext('2d');

  const TITLE_COLORS = { caught: '#e5413b', smell: '#8fd16a', silent: '#8aa845', burst: '#f2b134' };

  let overAt = 0;
  let lastResult = null;
  let savedEntry = null;
  let activeScreen = 'menu';
  let boardReturn = 'menu';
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
  function renderPixelHeadings() {
    pixelHeading($('title'), G.t('menu.title'), 7, '#6cc04a');
    pixelHeading($('pause-title'), G.t('pause.title'), 7, '#f2b134');
    pixelHeading($('board-title'), G.t('board.title'), 6, '#ffd86b');
  }
  G.I18n.applyDom();
  renderPixelHeadings();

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

  /* ---------- Skalierung: 16:9, Safe-Area abziehen & ganzzahlige Pixelgröße ---------- */
  function fit() {
    const cs = getComputedStyle(app);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const w = Math.max(240, app.clientWidth - padX);
    const h = Math.max(160, app.clientHeight - padY);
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
  window.addEventListener('orientationchange', () => setTimeout(fit, 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(app);
  fit();

  /* ---------- Bildschirme ---------- */
  function show(id, stateName) {
    activeScreen = id;
    ['menu', 'pause', 'over', 'board'].forEach((o) => $(o).classList.toggle('show', o === id));
    wrap.dataset.state = stateName || id || 'playing';
  }

  function updateWorldBest() {
    if (G.Scores.mode() === 'global' && G.Scores.bestScore() > 0) {
      $('menu-world').textContent = G.Scores.bestScore().toLocaleString(G.I18n.locale());
      $('menu-world-wrap').style.display = 'inline';
    } else {
      $('menu-world-wrap').style.display = 'none';
    }
  }

  function renderBoard() {
    const rows = G.Scores.list();
    const loc = G.I18n.locale();
    $('board-sub').textContent =
      G.Scores.mode() === 'global' ? G.t('board.globalSub') : G.t('board.localSub');
    const tbody = $('board-rows');
    tbody.textContent = '';
    rows.forEach((r, idx) => {
      const tr = document.createElement('tr');
      if (
        savedEntry &&
        r.name === savedEntry.name &&
        r.score === savedEntry.score &&
        (!savedEntry.createdAt || r.createdAt === savedEntry.createdAt)
      ) {
        tr.className = 'me';
      }
      const cells = [
        String(idx + 1),
        r.name,
        r.score.toLocaleString(loc),
        String(r.trains),
        Math.floor(r.time) + ' ' + G.t('over.timeUnit'),
      ];
      cells.forEach((val) => {
        const td = document.createElement('td');
        td.textContent = val;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    const wrapEl = document.querySelector('#board .board-wrap');
    if (wrapEl) wrapEl.style.display = rows.length ? 'block' : 'none';
    $('board-empty').classList.toggle('show', rows.length === 0);
  }

  function refreshScores() {
    return G.Scores.load().then(() => {
      updateWorldBest();
      if (activeScreen === 'board') renderBoard();
    });
  }

  function openBoard(fromScreen) {
    boardReturn = fromScreen || (activeScreen === 'over' ? 'over' : 'menu');
    G.Audio.click();
    renderBoard();
    show('board', 'board');
    refreshScores();
  }

  function closeBoard() {
    G.Audio.click();
    show(boardReturn === 'over' ? 'over' : 'menu');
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
    $('menu-best').textContent = game.best.toLocaleString(G.I18n.locale());
    updateWorldBest();
    show('menu');
    refreshScores();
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
    lastResult = r;
    savedEntry = null;
    const reasonKey = G.I18n.raw('over.reasons.' + r.reason) ? r.reason : 'caught';
    const title = G.t('over.reasons.' + reasonKey + '.title');
    const text = G.t('over.reasons.' + reasonKey + '.text');
    const loc = G.I18n.locale();
    pixelHeading($('over-title'), title, title.length > 12 ? 5 : 7, TITLE_COLORS[r.reason] || '#e5413b');
    $('over-reason').textContent = text;
    $('over-trains').textContent = String(r.trains);
    $('over-score').textContent = r.score.toLocaleString(loc);
    $('over-best').textContent = r.best.toLocaleString(loc);
    $('over-time').textContent = Math.floor(r.time) + ' ' + G.t('over.timeUnit');
    $('over-level').textContent = String(r.level);
    $('over-new').style.display = r.newRecord ? 'block' : 'none';

    const eligible = G.Scores.isHighScore(r.score, r.newRecord);
    $('score-submit').classList.toggle('show', eligible);
    $('score-name').value = G.Scores.lastName();
    $('btn-score-save').disabled = false;
    $('score-msg').className = 'score-msg';
    $('score-msg').textContent = '';

    overAt = performance.now();
    show('over');
    refreshScores();
  }

  function submitScore(e) {
    if (e) e.preventDefault();
    if (!lastResult) return;
    const msgEl = $('score-msg');
    const saveBtn = $('btn-score-save');
    saveBtn.disabled = true;
    msgEl.className = 'score-msg show';
    msgEl.textContent = G.t('board.saving');

    G.Scores.submit($('score-name').value, lastResult).then((res) => {
      if (!res.ok) {
        saveBtn.disabled = false;
        msgEl.className = 'score-msg show err';
        if (res.error === 'INVALID_NAME') msgEl.textContent = G.t('board.errInvalidName');
        else if (res.error === 'IMPLAUSIBLE_SCORE') msgEl.textContent = G.t('board.errImplausible');
        else msgEl.textContent = G.t('board.errFailed');
        return;
      }
      savedEntry = res.entry;
      $('score-submit').classList.remove('show');
      const rankTxt = res.rank ? G.t('board.rankPrefix', { rank: res.rank }) : '';
      msgEl.className = 'score-msg show';
      msgEl.textContent = rankTxt + (res.mode === 'global' ? G.t('board.savedGlobal') : G.t('board.savedLocal'));
      updateWorldBest();
    });
  }

  function updateMuteIcon() {
    const m = G.Audio.isMuted();
    $('btn-mute').textContent = m ? G.t('ui.soundOff') : G.t('ui.soundOn');
  }

  $('btn-start').addEventListener('click', start);
  $('btn-watch').addEventListener('click', watch);
  $('btn-board').addEventListener('click', () => openBoard('menu'));
  $('btn-over-board').addEventListener('click', () => openBoard('over'));
  $('btn-board-close').addEventListener('click', closeBoard);
  $('score-submit').addEventListener('submit', submitScore);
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
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.repeat) return;
    const k = e.code;
    if (k === 'KeyM') {
      G.Audio.init();
      G.Audio.toggleMute();
      updateMuteIcon();
    } else if (k === 'KeyP' || k === 'Escape') {
      if (activeScreen === 'board') closeBoard();
      else if (game.state === 'playing') pause();
      else if (game.state === 'paused') resume();
      else if (game.state === 'watch') toMenu();
    } else if (k === 'Enter' || k === 'Space') {
      if (activeScreen === 'board' && k === 'Enter') closeBoard();
      else if (activeScreen === 'menu' && game.state === 'menu') start();
      else if (game.state === 'watch' && k === 'Enter') toMenu();
      else if (game.state === 'paused' && k === 'Enter') resume();
      else if (activeScreen === 'over' && game.state === 'over' && performance.now() - overAt > 700) start();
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

  G.UI = {
    refreshLang() {
      G.I18n.applyDom();
      renderPixelHeadings();
      updateMuteIcon();
      $('menu-best').textContent = game.best.toLocaleString(G.I18n.locale());
      updateWorldBest();
      if (activeScreen === 'board') renderBoard();
      if (activeScreen === 'over' && lastResult) showOver(lastResult);
    },
  };

  $('menu-best').textContent = game.best.toLocaleString(G.I18n.locale());
  updateMuteIcon();
  show('menu');
  refreshScores();
  requestAnimationFrame(frame);
})();
