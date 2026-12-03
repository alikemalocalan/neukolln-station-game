// Headless balance simulation: runs bots through the real game code (no browser).
// Usage: node tools/sim.js [projectRoot]   (default: parent folder of tools/)
const vm = require('vm'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const handler = { get(t, p) { if (p in t) return t[p]; return (...a) => stub; }, set(t, p, v) { t[p] = v; return true; } };
const stub = new Proxy({ measureText: () => ({ width: 10 }) }, handler);
const ctx = vm.createContext({ console, Math, performance: { now: () => 0 }, navigator: {}, document: { createElement: () => new Proxy({ getContext: () => stub }, handler) } });
ctx.window = ctx;
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const s of [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(s => !s.includes('main.js'))) vm.runInContext(fs.readFileSync(path.join(root, s), 'utf8'), ctx, { filename: s });
const G = ctx.G;
function run(name, bot, games) {
  const res = []; let over = null;
  const game = new G.Game(stub, { onGameOver: r => { over = r; } });
  for (let i = 0; i < 300; i++) { game.update(1/60, { down: false }); game.draw(); }
  for (let gi = 0; gi < games; gi++) {
    over = null; game.start();
    for (let f = 0; f < 60 * 600 && !over; f++) {
      const m = bot(game); const inp = { loud: m === 'loud', silent: m === 'silent', down: !!m };
      game.update(1/60, inp); if (f % 30 === 0) game.draw();
    }
    res.push(over || { reason: 'timeout', time: 600, score: game.score, level: game.level, trains: game.trains.count });
  }
  const reasons = {}; res.forEach(r => reasons[r.reason] = (reasons[r.reason] || 0) + 1);
  const avg = k => (res.reduce((a, r) => a + r[k], 0) / res.length).toFixed(1);
  console.log(name.padEnd(12), 'time', avg('time'), 's | score', avg('score'), '| level', avg('level'), '|', JSON.stringify(reasons));
}
const Z = () => G.ZONE;
const dist = n => G.dist(n.x, n.y, Z().x, Z().y);
const danger = g => g.crowd.list.some(n => {
  if (n.kind === 'homeless') return false;
  const d = dist(n);
  const approaching = (Z().x - n.x) * (n.tx - n.x) + (Z().y - n.y) * (n.ty - n.y) > 0;
  return d < Z().r + 22 + (n.state !== 'wait' && approaching ? 48 : 0);
});
const smartLoud = g => {
  const p = g.player, tr = g.trains;
  if (tr.covering && (tr.state === 'passing' || !g.crowd.anyNear())) return p.pressure > 0.02 ? 'loud' : null;
  if (tr.covering) return null;
  if (danger(g) || p.smell > 0.35) return null;
  return (p.pressure > (tr.state === 'announce' ? 0.9 : 0.35) || (p.releasing && p.pressure > 0.1)) ? 'loud' : null;
};
run('silent-spam', g => 'silent', 15);
run('smart-loud', smartLoud, 25);
run('smart+silent', g => {
  const r = smartLoud(g); if (r) return r;
  const p = g.player;
  // Notfall: leise, solange Verdacht niedrig
  if (p.pressure > 0.82 && g.suspicion < 0.55) return 'silent';
  if (p.mode === 'silent' && p.pressure > 0.6 && g.suspicion < 0.55) return 'silent';
  return null;
}, 25);
run('silent-smart', g => {
  const p = g.player, tr = g.trains;
  if (tr.covering) return p.pressure > 0.02 ? 'loud' : null;
  const far = !g.crowd.list.some(n => n.kind !== 'homeless' && dist(n) < 250);
  if (far && (p.pressure > 0.3 || (p.releasing && p.pressure > 0.05))) return 'silent';
  if (p.pressure > 0.9 && !danger(g)) return 'loud';
  return null;
}, 25);
run('scapegoat', g => {
  const p = g.player, tr = g.trains;
  if (tr.covering) return p.pressure > 0.02 ? 'loud' : null;
  // Nutzt aktiv den Sandler als Sündenbock bei hohem Druck oder wenn jemand nah ist
  if (g.crowd.scapegoat() && p.pressure > 0.55) return 'loud';
  const r = smartLoud(g); if (r) return r;
  if (p.pressure > 0.82 && g.suspicion < 0.55) return 'silent';
  return null;
}, 25);
