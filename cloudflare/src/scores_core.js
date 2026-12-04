/* Gemeinsame Leaderboard-Logik für Cloudflare Pages Functions & Cloudflare Workers.
 * Unterstützt D1 (Binding "DB", empfohlen) und KV (Binding "SCORES_KV") ohne Kosten im Free Tier. */

const MAX_SCORES = 20;
const STORE_LIMIT = 50;
let schemaReady = false;

export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
};

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
  });
}

export function sanitizeName(raw) {
  const cleaned = String(raw || '')
    .replace(/[<>&"'`]/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const clipped = cleaned.slice(0, 12).trim();
  return clipped.length >= 2 ? clipped : null;
}

export function validatePayload(body) {
  if (!body || typeof body !== 'object') return { error: 'INVALID_BODY' };
  const name = sanitizeName(body.name);
  if (!name) return { error: 'INVALID_NAME' };

  const score = Math.floor(Number(body.score));
  const time = Math.max(0, Math.min(7200, Math.floor(Number(body.time) || 0)));
  const level = Math.max(1, Math.min(999, Math.floor(Number(body.level) || 1)));
  const trains = Math.max(0, Math.min(999, Math.floor(Number(body.trains) || 0)));

  if (!Number.isFinite(score) || score < 10 || score > 500000) {
    return { error: 'INVALID_SCORE' };
  }
  // Plausibilitätsgrenze gegen offensichtliche Fake-Requests
  const maxPlausible = Math.max(3000, Math.round(time * 900 + trains * 2000 + 3000));
  if (score > maxPlausible) {
    return { error: 'IMPLAUSIBLE_SCORE' };
  }

  return {
    entry: {
      name,
      score,
      level,
      trains,
      time,
      createdAt: new Date().toISOString(),
    },
  };
}

async function ensureD1Table(db) {
  if (schemaReady) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS scores (' +
        'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
        'name TEXT NOT NULL, ' +
        'score INTEGER NOT NULL, ' +
        'level INTEGER NOT NULL DEFAULT 1, ' +
        'trains INTEGER NOT NULL DEFAULT 0, ' +
        'time INTEGER NOT NULL DEFAULT 0, ' +
        'created_at TEXT NOT NULL' +
      ')'
    )
    .run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_scores_rank ON scores (score DESC, id ASC)').run();
  schemaReady = true;
}

function normalizeRow(r) {
  return {
    name: String(r.name || 'GAST'),
    score: Number(r.score) || 0,
    level: Number(r.level) || 1,
    trains: Number(r.trains) || 0,
    time: Number(r.time) || 0,
    createdAt: String(r.created_at || r.createdAt || ''),
  };
}

async function listFromD1(db, limit = MAX_SCORES) {
  await ensureD1Table(db);
  const res = await db
    .prepare('SELECT id, name, score, level, trains, time, created_at FROM scores ORDER BY score DESC, id ASC LIMIT ?1')
    .bind(limit)
    .all();
  return (res.results || []).map(normalizeRow);
}

async function insertIntoD1(db, entry) {
  await ensureD1Table(db);
  const ins = await db
    .prepare('INSERT INTO scores (name, score, level, trains, time, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
    .bind(entry.name, entry.score, entry.level, entry.trains, entry.time, entry.createdAt)
    .run();
  const rowId = ins.meta && ins.meta.last_row_id ? ins.meta.last_row_id : 0;
  const rankRes = await db
    .prepare('SELECT COUNT(*) AS ahead FROM scores WHERE score > ?1 OR (score = ?1 AND id < ?2)')
    .bind(entry.score, rowId)
    .first();
  const rank = (rankRes && Number(rankRes.ahead) ? Number(rankRes.ahead) : 0) + 1;
  // Datenbank schlank halten (nur Top 200 behalten)
  await db
    .prepare('DELETE FROM scores WHERE id NOT IN (SELECT id FROM scores ORDER BY score DESC, id ASC LIMIT 200)')
    .run();
  const scores = await listFromD1(db, MAX_SCORES);
  return { rank, scores };
}

async function listFromKV(kv, limit = MAX_SCORES) {
  const raw = await kv.get('leaderboard:top', 'json');
  const arr = Array.isArray(raw) ? raw.map(normalizeRow) : [];
  arr.sort((a, b) => b.score - a.score || (a.createdAt < b.createdAt ? -1 : 1));
  return arr.slice(0, limit);
}

async function insertIntoKV(kv, entry) {
  const cur = await listFromKV(kv, STORE_LIMIT);
  cur.push(entry);
  cur.sort((a, b) => b.score - a.score || (a.createdAt < b.createdAt ? -1 : 1));
  const trimmed = cur.slice(0, STORE_LIMIT);
  await kv.put('leaderboard:top', JSON.stringify(trimmed));
  const idx = trimmed.findIndex(
    (s) => s.createdAt === entry.createdAt && s.name === entry.name && s.score === entry.score
  );
  return {
    rank: idx >= 0 ? idx + 1 : trimmed.length + 1,
    scores: trimmed.slice(0, MAX_SCORES),
  };
}

export async function handleScoresRequest(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const db = env && env.DB;
  const kv = env && env.SCORES_KV;
  if (!db && !kv) {
    return json(
      {
        ok: false,
        error: 'NO_STORAGE_BINDING',
        message: 'Bitte in Cloudflare Pages eine D1-Datenbank (DB) oder KV-Namespace (SCORES_KV) verknüpfen.',
      },
      503
    );
  }

  try {
    if (request.method === 'GET') {
      const url = new URL(request.url);
      const limit = Math.max(1, Math.min(MAX_SCORES, Number(url.searchParams.get('limit')) || 10));
      const scores = db ? await listFromD1(db, limit) : await listFromKV(kv, limit);
      return json({ ok: true, storage: db ? 'd1' : 'kv', scores });
    }

    if (request.method === 'POST') {
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ ok: false, error: 'INVALID_JSON' }, 400);
      }
      const checked = validatePayload(body);
      if (checked.error) {
        return json({ ok: false, error: checked.error }, 400);
      }
      const res = db ? await insertIntoD1(db, checked.entry) : await insertIntoKV(kv, checked.entry);
      return json({
        ok: true,
        storage: db ? 'd1' : 'kv',
        rank: res.rank,
        entry: checked.entry,
        scores: res.scores.slice(0, 10),
      });
    }

    return json({ ok: false, error: 'METHOD_NOT_ALLOWED' }, 405);
  } catch (err) {
    return json({ ok: false, error: 'SERVER_ERROR' }, 500);
  }
}
