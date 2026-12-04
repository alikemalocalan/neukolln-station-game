import { handleScoresRequest } from '../../cloudflare/src/scores_core.js';

export async function onRequest(context) {
  return handleScoresRequest(context.request, context.env);
}
