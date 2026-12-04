import { handleScoresRequest, json } from './scores_core.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/scores' || url.pathname === '/scores' || url.pathname === '/') {
      return handleScoresRequest(request, env);
    }
    return json({ ok: false, error: 'NOT_FOUND' }, 404);
  },
};
