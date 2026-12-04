(function () {
  'use strict';

  const BOARD_KEY = 'pupsAlarm.board';
  const NAME_KEY = 'pupsAlarm.playerName';
  const MAX_ROWS = 10;

  let board = [];
  let mode = 'local'; // 'global' | 'local'
  let storageKind = 'local';
  let loadedOnce = false;

  function endpoint() {
    if (typeof window !== 'undefined' && typeof window.PUPS_SCORE_API === 'string' && window.PUPS_SCORE_API) {
      return window.PUPS_SCORE_API;
    }
    return '/api/scores';
  }

  function canUseRemote() {
    return (
      typeof fetch === 'function' &&
      typeof location !== 'undefined' &&
      /^https?:$/i.test(String(location.protocol || ''))
    );
  }

  function sanitizeName(raw) {
    const cleaned = String(raw || '')
      .replace(/[<>&"'`]/g, '')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 12)
      .trim();
    return cleaned.length >= 2 ? cleaned : null;
  }

  function normalizeRow(r) {
    if (!r || typeof r !== 'object') return null;
    const name = sanitizeName(r.name) || 'GAST';
    const score = Math.max(0, Math.floor(Number(r.score) || 0));
    if (score < 10) return null;
    return {
      name,
      score,
      level: Math.max(1, Math.floor(Number(r.level) || 1)),
      trains: Math.max(0, Math.floor(Number(r.trains) || 0)),
      time: Math.max(0, Math.floor(Number(r.time) || 0)),
      createdAt: String(r.createdAt || r.created_at || ''),
    };
  }

  function sortBoard(list) {
    return list
      .slice()
      .sort((a, b) => b.score - a.score || (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0))
      .slice(0, MAX_ROWS);
  }

  function readLocal() {
    try {
      const raw = G.storage.get(BOARD_KEY, '[]');
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const rows = [];
      for (const item of parsed) {
        const row = normalizeRow(item);
        if (row) rows.push(row);
      }
      return sortBoard(rows);
    } catch (e) {
      return [];
    }
  }

  function writeLocal(list) {
    try {
      G.storage.set(BOARD_KEY, JSON.stringify(sortBoard(list)));
    } catch (e) {}
  }

  function insertLocal(entry) {
    const cur = readLocal();
    cur.push(entry);
    const next = sortBoard(cur);
    writeLocal(next);
    const idx = next.findIndex(
      (s) => s.createdAt === entry.createdAt && s.name === entry.name && s.score === entry.score
    );
    return {
      rank: idx >= 0 ? idx + 1 : cur.length,
      scores: next,
    };
  }

  async function fetchJson(url, opts, timeoutMs = 4500) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, {
        ...opts,
        signal: controller ? controller.signal : undefined,
      });
      let data = null;
      try {
        data = await res.json();
      } catch (e) {}
      return { res, data };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  board = readLocal();

  async function load() {
    const localRows = readLocal();
    if (!loadedOnce) board = localRows;

    if (!canUseRemote()) {
      mode = 'local';
      storageKind = 'local';
      board = localRows;
      loadedOnce = true;
      return { ok: true, mode, storage: storageKind, scores: board.slice() };
    }

    try {
      const { res, data } = await fetchJson(endpoint() + '?limit=' + MAX_ROWS, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (res.ok && data && data.ok && Array.isArray(data.scores)) {
        board = sortBoard(data.scores.map(normalizeRow).filter(Boolean));
        mode = 'global';
        storageKind = data.storage || 'remote';
        loadedOnce = true;
        return { ok: true, mode, storage: storageKind, scores: board.slice() };
      }
    } catch (e) {}

    mode = 'local';
    storageKind = 'local';
    board = localRows;
    loadedOnce = true;
    return { ok: false, mode, storage: storageKind, scores: board.slice() };
  }

  async function submit(rawName, stats) {
    const name = sanitizeName(rawName);
    if (!name) {
      return { ok: false, error: 'INVALID_NAME' };
    }
    const score = Math.floor(Number(stats && stats.score) || 0);
    if (!Number.isFinite(score) || score < 10) {
      return { ok: false, error: 'INVALID_SCORE' };
    }

    const entry = {
      name,
      score,
      level: Math.max(1, Math.floor(Number(stats && stats.level) || 1)),
      trains: Math.max(0, Math.floor(Number(stats && stats.trains) || 0)),
      time: Math.max(0, Math.floor(Number(stats && stats.time) || 0)),
      createdAt: new Date().toISOString(),
    };

    G.storage.set(NAME_KEY, name);
    const localRes = insertLocal(entry);

    if (canUseRemote()) {
      try {
        const { res, data } = await fetchJson(endpoint(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            name: entry.name,
            score: entry.score,
            level: entry.level,
            trains: entry.trains,
            time: entry.time,
          }),
        });
        if (res.ok && data && data.ok && Array.isArray(data.scores)) {
          board = sortBoard(data.scores.map(normalizeRow).filter(Boolean));
          mode = 'global';
          storageKind = data.storage || 'remote';
          loadedOnce = true;
          return {
            ok: true,
            mode,
            storage: storageKind,
            rank: Number(data.rank) || null,
            entry: data.entry || entry,
            scores: board.slice(),
          };
        }
        if (res.status >= 400 && res.status < 500 && data && data.error) {
          return { ok: false, error: data.error };
        }
      } catch (e) {}
    }

    mode = 'local';
    storageKind = 'local';
    board = localRes.scores;
    loadedOnce = true;
    return {
      ok: true,
      mode,
      storage: storageKind,
      rank: localRes.rank,
      entry,
      scores: board.slice(),
    };
  }

  function isHighScore(score, isPersonalBest) {
    const s = Math.floor(Number(score) || 0);
    if (s < 10) return false;
    if (board.length < MAX_ROWS) return true;
    if (isPersonalBest) return true;
    return s > board[board.length - 1].score;
  }

  window.G = window.G || {};
  G.Scores = {
    load,
    submit,
    isHighScore,
    sanitizeName,
    list: () => board.slice(),
    mode: () => mode,
    storage: () => storageKind,
    bestScore: () => (board.length ? board[0].score : 0),
    lastName: () => G.storage.get(NAME_KEY, ''),
  };
})();
