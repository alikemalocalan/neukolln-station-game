# CLAUDE.md

Browser pixel-art game **SCHAS-ALARM** (HTML5 Canvas + vanilla JS, no build, no deps).
**Read `PLAN.md` first.** It is the full design and technical reference: rules, constants,
file map, text inventory and test workflow.

v2 Hi-Bit pixel art is implemented: 640×360 internal world (`G.PIX=1.5`), flat side-view theatre-stage camera with front-facing protagonist, per-character PNG sprite sheets in `assets/sprites/` packed into `js/sprite_atlas.js` via `node tools/build_assets.js`, `js/dialog.js`, Neukölln residents, homeless scapegoat.

## Must-follow conventions
- Reply to the user in **Turkish**.
- In-game text: German in **Austrian/Viennese street dialect**.
- Code comments: German.
- No teacher and no inspector characters. `js/teacher.js` and `js/inspector.js` are dead code.
- Keep `file://` compatibility: classic `<script>` tags, global `window.G`, no ES modules, no
  external resources.
- Keep the localStorage keys `pupsAlarm.best` and `gazKacagi.muted`.
- After changing rules or tuning, update `PLAN.md` (§5 rules, §6 balance, §7 texts).

## Verify changes
```bash
for f in js/*.js; do node --check "$f"; done   # syntax
node tools/sim.js                              # balance bots (see PLAN.md §6 for targets)
```
For visual checks, see PLAN.md §9 (headless Chrome + `tools/shot.html`).
