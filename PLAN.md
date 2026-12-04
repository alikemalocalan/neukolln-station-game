# SCHAS-ALARM — Design & Technical Reference

> Written for AI assistants and developers who pick up this project in a new session or on
> another device. Read this file first. It explains what the game is, how the code works,
> every rule and tuning value, and how to test changes. Keep it in sync with the code.
> "Schas" is Austrian slang for a fart.

---

## 0. TL;DR for a new session

- **What:** A browser pixel-art reflex game. A woman waits on the
  platform of **S-Bahnhof Berlin-Neukölln**. Her belly pressure keeps rising. She must let gas
  out without getting caught by the passengers around her. Passing trains cover the noise and
  the smell.
- **Stack:** Plain HTML5 Canvas 2D and vanilla JS. Classic `<script>` tags with no modules, no
  build step and no dependencies. It runs by double-clicking `index.html` (`file://`).
- **Language rules:**
  - Menus, buttons, HUD status labels, level banners, and Game Over cards are clean **standard German**.
  - In-game spoken dialogue, thoughts, and reactions remain **Austrian dialect / Berlin migrant slang** (plus Turkish/Arabic exclamations for Neukölln elders).
  - Code comments are in **German**.
  - The user writes in **Turkish**. Reply to the user in Turkish.
- **Not wanted:** No teacher and no inspector. These were explicitly removed. `js/teacher.js` and
  `js/inspector.js` are dead leftovers that nothing references. Deleting them with `rm` was
  denied by the permission system before, so give the user the command instead of running it.
- **Testing:**
  - `node tools/sim.js` runs the balance simulation with bots.
  - `tools/shot.html` plus headless Chrome renders screenshots (see §9).
  - After every change, run `node --check` on each JS file.
- **History of requirements** (all of them still apply):
  1. Game based on an Instagram "don't fart" flash-game reel.
  2. Setting: Berlin Neukölln S-Bahn.
  3. Pixel art.
  4. German.
  5. The protagonist is the woman, and nobody may be next to her when she farts loudly.
     A passing train makes it OK.
  6. Mobile touch controls.
  7. Silent farts, with game over if she does too much silent farting with people nearby.
  8. Austrian dialect and street slang.
  9. Smell ranges:
     - silent = slow release, long smell range, the option when no train is passing;
     - loud = fast release, very short and weak smell, meant for passing trains;
     - while a train passes, both are allowed and smell is minimal;
     - light smell → bystanders say what Austrian grannies and mums say to a child who farted.

---

## 1. Concept

| Element | Details |
|---|---|
| Location | Berlin, S-Bahnhof Neukölln (flat theatre-stage side view): warm wooden canopy on ornate cast-iron columns, NEUKÖLLN sign, blue DB display, hanging clock, central-right escalator & stairs, benches, orange trash bin, Info-Ruf pillar, route-map column, graffiti wall (`NK44`, `KIEZ`, `SPÄTI`, `12045`, `S41`), trees, Fernsehturm & Altbau houses |
| Protagonist | Woman with ashy-blonde center-parted curtain-bangs hair, gold hoop earrings, long brown suede Penny-Lane coat with mottled grey-beige faux-fur collar & cuffs, cream pleated blouse with ruffled cuffs, dark indigo straight jeans, sharply pointed black heeled ankle boots, braided-handle glossy black hobo bag, and dark-blue smartphone (`phone_look`). **Front-facing**, standing still at `G.ZONE.x = 480`, feet on `G.FLOOR_Y = 452` |
| Goal | Survive as long as possible and score points by releasing gas |
| Threat | Passengers (Berlin street styles, Austrian Oma, conservative Muslim Neukölln elders) walk left/right along `G.FLOOR_Y` or stop near her. If they **hear** or **smell** her, it's game over |
| Help | Detailed side-view S-Bahn trains pass along the track without stopping (`Durchfahrt`) and cover noise & smell. A homeless bottle collector (**Sandler**) near her acts as a one-time **scapegoat** (+500) |
| Fail states | `caught` (heard a loud fart), `smell` (smelled, loud was the source), `silent` (smelled, silent was the source), `burst` (pressure reached 100 %) |

The reference was the Instagram reel `DehWxudxJM0` (genre: "don't fart" flash games). The
mechanic is a genre convention. All art, characters, text and sound are original. Do not copy a
specific existing game.

---

## 2. Tech decisions

| Decision | Reason |
|---|---|
| Canvas 2D + vanilla JS | The user said "Unity JavaScript", but Unity has no JS (only C#), and WebGL builds are heavy. Canvas works everywhere, also in iframes and on mobile |
| Classic scripts + global namespace `window.G` | Works from `file://` (ES modules don't). No bundler |
| Pixel world rendered at **640×360** (`G.WORLD_W=640, G.WORLD_H=360, G.PIX=1.5`) and upscaled without smoothing | Industry-standard Hi-Bit resolution (scales ×2 to 720p, ×3 to 1080p, ×6 to 4K) |
| Real per-character PNG sprite sheets (`assets/sprites/*.png`) packed into `js/sprite_atlas.js` | Built by `tools/build_assets.js` (zero deps) as `file://`-safe base64 PNG Data URIs |
| Own **5×7 bitmap font** (`G.Pix`) | No external fonts (GDPR, offline). Supports ÄÖÜ, ß→SS |
| Web Audio synthesized sound | No audio files |
| No external requests (CDN, fonts, analytics) | Self-contained, embeddable |

---

## 3. File map and responsibilities

The scripts load in this exact order from `index.html`. Each file is an IIFE that adds to
`window.G`.

| File | Lines | Responsibility | Key exports |
|---|---|---|---|
| `js/utils.js` | ~89 | Constants and helpers | `G.W=960, G.H=540, G.WORLD_W=640, G.WORLD_H=360, G.PIX=1.5`, `G.dist`, `rand, pick, clamp, lerp, easeOutBack, roundRect, circle, ellipse, line, mixColor`, `G.isTouch`, storage helpers |
| `js/core/i18n.js` | ~110 | Multi-language helper (`G.t`, `G.tp`, `G.I18n.applyDom`, `?lang=xx` / `pupsAlarm.lang`) | `G.I18n`, `G.t`, `G.tp` |
| `js/data/lang/de.js` | ~260 | Complete German menu/UI & Austrian/Kiez in-game dialogue language pack | `G.I18n.register('de', ...)` |
| `js/core/events.js` | ~45 | Lightweight Event Bus (`on/once/off/emit/clear`) for decoupled entities/systems | `G.Events` |
| `js/core/registry.js` | ~38 | Central registry for plug-in entities, NPC profiles, and UI overlays | `G.Registry`, `G.registerEntity`, `G.registerNpc`, `G.registerOverlay` |
| `js/pixelfont.js` | ~150 | 5×7 bitmap font with cached glyph canvases | `G.Pix.measure(str,scale)`, `G.Pix.text(ctx,str,x,y,{scale,color,outline,align,baseline})`, `G.Pix.toCanvas(str,scale,color,outline)`. Text is upper-cased. `„“”…–×` are mapped to ASCII-like glyphs |
| `js/sprite_atlas.js` | ~20 | Generated PNG Data URI atlas (17 sheets) | `G.ATLAS` (`player`, 13 `npc_*`, `npc_dog`, `trolleys`, `sbahn`) |
| `js/sprites.js` | ~65 | Decodes `G.ATLAS` Data URIs and draws animation frames | `G.Sprites.ready(cb), drawFrame(ctx,sheet,frame,x,y,opts), has(name)` |
| `js/audio.js` | ~280 | Web Audio synth | `G.Audio.init, startFart, updateFart, stopFart, hmm, whoosh, scribble, clack, train, chime, growl, caught, burst, levelUp, brave, click, blip(pitch), blame, isMuted, toggleMute` |
| `js/input.js` | ~90 | Keyboard, mouse and touch → `{loud, silent, down}` | `G.Input`, `G.vibrate(ms)`. Pointers: left half of the canvas = silent, right half = loud (multitouch; loud wins). `touchstart`/`touchmove` call preventDefault (iOS) |
| `js/particles.js` | ~110 | Gas puffs (pixel world) and floating texts (UI layer) | `fx.puff(x,y,opts)`, `fx.text(x,y,str,{color,size})`, `update`, `drawPuffs(worldCtx)`, `drawTexts(uiCtx)` |
| `js/dialog.js` | ~240 | Comic speech balloons above speakers' heads + typewriter + anti-overlap | `G.Dialog.reset, say(speaker,text,opts), update(dt), draw(uiCtx), hasFinal()` |
| `js/objects/train.js` | ~105 | Side-view S-Bahn object (`idle`/`announce`/`passing`, noise cover & events) | `G.Trains` |
| `js/scene.js` | ~510 | Flat side-view Neukölln station, wooden canopy, escalator, zone/smell rings, DB display | `G.FLOOR_Y=452`, `G.ZONE={x:480,r:165}`, `G.ESCALATOR_X=752`, `G.BIN_X=330`, `G.drawFace`, `Station` |
| `js/data/npcs.js` | ~155 | Pure NPC archetype definitions & all Austrian/Kiez dialect dialogue pools | `G.NpcData` |
| `js/objects/homeless.js` | ~115 | Homeless bottle collector (*Sandler*) object: bin search, cart, dog, scapegoat blame | `G.Homeless` |
| `js/crowd.js` | ~225 | 1D side-view crowd lifecycle, walking/waiting, smell reactions | `G.SMELL_MIN=0.12`, `G.Crowd { list, update, isNear, anyNear, nearest, inSmell, anyInSmell, scapegoat, triggerScapegoat, lookAll, draw }` |
| `js/player.js` | ~220 | Front-facing Berlin street style woman at `(G.ZONE.x, G.FLOOR_Y)`: pressure, release, smell, combo, moods, thought balloons | `G.Player { pressure, smell, smellR, smellSource, mode, releasing, combo, loud, mood, update, stop, draw }` |
| `js/hud.js` | ~160 | Pixel HUD on the UI layer | Score, level/record, BAUCHDRUCK bar, VERDACHT bar with status, touch pads, level banner, start hint (first 8 s, y 160..246) |
| `js/game.js` | ~270 | 1D side-view rules, scapegoat slow-mo/grace, state machine, two-layer rendering | `G.Game(canvasCtx, hooks)`, `start, toMenu, pause, resume, update, draw, onRelease, triggerScapegoat, lose, zoneState, sniffing` |
| `js/scores.js` | ~195 | Top-10 leaderboard client: Cloudflare `/api/scores` on `http(s):` + local `localStorage['pupsAlarm.board']` fallback | `G.Scores { load, submit, isHighScore, sanitizeName, list, mode, storage, bestScore, lastName }` |
| `js/main.js` | ~270 | Bootstrapping: fit/scale, rAF loop, menus/overlays, leaderboard UI, fullscreen, keys | `REASONS` texts, `pixelHeading`, `goFullscreen()`, `fit()`, `openBoard()`, `submitScore()` |
| `index.html` | | DOM overlays: `#menu`, `#pause`, `#over`, `#board`, topbar buttons, rotate hint | |
| `css/style.css` | | Pixel UI. Every size is `calc(var(--u) * Npx)`, so the UI scales with the canvas | |
| `functions/api/scores.js` | ~10 | Cloudflare Pages Functions entry (`/api/scores`) delegating to `cloudflare/src/scores_core.js` | `onRequest` |
| `cloudflare/` | | Standalone Worker + D1/KV leaderboard backend & setup docs (`src/scores_core.js`, `src/index.js`, `schema.sql`, `wrangler.toml`, `README.md`) | `handleScoresRequest` |
| `tools/sim.js` | | Headless bot balance simulation | |
| `tools/shot.html` | | Visual test page for headless Chrome | |
| `js/teacher.js`, `js/inspector.js` | | **DEAD CODE.** Unreferenced leftovers, safe to delete | |

---

## 4. Rendering pipeline

`Game.draw()` uses two layers:

1. **Pixel world** on an offscreen canvas of 640×360 (`G.WORLD_W × G.WORLD_H`, `G.PIX = 1.5`). Its ctx has `setTransform(2/3)`, so all
   world drawing uses the logical coordinates 960×540. Order:
   1. background (`station.bg`, pre-rendered: sky, skyline/Fernsehturm, Altbauten, trees, graffiti wall, track, platform, wooden canopy, NEUKÖLLN sign, DB housing, benches, trash bin, Info-Ruf, route-map, escalator)
   2. detailed wide-perspective side-view train (`trains.draw`)
   3. foreground (`station.fg`: ornate cast-iron columns with brackets, clock face, validator)
   4. clock hands + train platform-edge light flicker
   5. zone ring (`drawZone`, not in menu)
   6. **smell cloud** (`drawSmell`, when smell > 0.05)
   7. crowd (`crowd.draw`: side-view NPCs, trolleys, dog along `G.FLOOR_Y`)
   8. puffs
   9. front-facing player (`player.draw`)
   10. full-screen green smell haze (alpha = smell·0.14)
   11. red or white flash on lose

   Screen shake translates by multiples of `G.PIX`.
2. **Upscale** the world onto the main canvas with `imageSmoothingEnabled = false`.
3. **UI layer** on the main canvas, crisp:
   1. Blue DB display text (`drawDisplayText`)
   2. Comic speech balloons (`G.Dialog.draw`: speech, shout, whisper, thought, sorted by speaker Y)
   3. floating fx texts
   4. HUD

`main.js fit()` picks an integer scale when that loses at most 15 % of the area, otherwise a
fractional one. It sets the CSS variable `--u` so the DOM overlays match.

Headless screenshot caveat: the CSS entry animations (`.overlay.show` step/pop, starting at
opacity 0.3/scale 0.85) do not advance in headless Chrome. To screenshot menus, use a copy of
the page with the animations stripped.

---

## 5. Game rules (exact)

### 5.1 State machine
`menu → playing ⇄ paused → caught (2.0 s; burst 2.4 s) → over`, plus `menu → watch` (ambient pixel-art screensaver mode triggered via `ZÜG SCHAU'N`, no HUD or zone ring, trains pass with sound, protagonist cycles calm idle poses: `hair_play`, `phone_look`, `look_train`, `normal`). The `over` state calls
`hooks.onGameOver({reason, time, score, level, trains})`. `main.js` then shows `#over`.
`visibilitychange`/`blur` pause the game.

### 5.2 Pressure
- Grows by `0.058 · (1 + (level−1)·0.14)` per second.
- **Growl** (`*GRUMML*`): every `rand(4.5, 8.5) / (1 + (level−1)·0.08)` s, adds `rand(0.07, 0.13)`.
  Comes with sound, a 60 ms vibration and screen shake.
- Pressure ≥ 1 → `lose('burst')`.
- Release starts above 0.04 pressure and continues down to 0.005 (`START_THRESHOLD`,
  `STOP_THRESHOLD`).

### 5.3 Release modes (`player.js MODES`)
| | LOUD (`loud`) | SILENT (`silent`, "Schleicha") |
|---|---|---|
| Input | Space / ↑ / K; hold the **right** half on touch | L / Shift / ↓; hold the **left** half on touch |
| `rate` (pressure released per s) | **0.45** (fast) | **0.14** (slow) |
| `smell` (smell per unit released) | 0.35 (weak) | 2.4 (strong) |
| `range` (smell radius, 1D logical px from `G.ZONE.x`) | **110** (short) | **250** (long, beyond the 165 zone ring) |
| Sound | Yes. Anyone inside the zone ring hears it | None |
| Points per unit | 1000 | 700 |
| Puffs | 26/s, light green, fast | 9/s, dark green, slow, long life |
| Mood | `relief` | `sneak` |

- **Train factor:** while `trains.covering`, smell gain is multiplied by `TRAIN_SMELL = 0.15`
  and the smell decays at 1.4/s instead of 0.3/s. `smellSource` is not updated during a train.
- **Smell radius** `smellR`:
  - jumps to the mode's range when smell starts from below 0.05;
  - otherwise eases toward the current mode's range (`dt·2.5`).
  - When smell reaches 0, `smellR = 0` and `smellSource = null`.
- **Smell decay** (not releasing): 0.3/s without a train, 1.4/s with one.

### 5.4 Being heard (loud) and Scapegoat ("Sündenbock")
- If `player.loud && crowd.anyNear() && !trains.covering` (a non-homeless NPC is within `ZONE.r = 165` of `ZONE.x`), check `crowd.scapegoat()`:
  - If any unblamed homeless NPC (`kind: 'homeless'`, `!n.blamed`) is visible on the platform (`25..G.W-25`, or `blameGrace > 0`), the fart is blamed on him instead of losing!
  - Otherwise `lose('caught')` **instantly**.
- Scapegoat also absorbs **smell** whenever bystanders smell even faint gas (`player.smell > 0.05` & `anyInSmell`, no train): `triggerScapegoat` runs, suspicion drops (`-0.55`), `smell *= 0.25`, and `blameGrace = 2.6` s — making homeless NPCs a true trainless escape & bonus mechanic.
- **Scapegoat effect:** `+500` score, `SÜNDENBOCK +500` popup, `0.6 s` comic slow-mo (`blameSlow`), up to 2 nearby bystanders point (`pointTo`) + shout blame, homeless NPC flees (`blamed = true`) yelling an anti-capitalist line, and the protagonist celebrates (`cheer` pose raising her hand) with an Austrian Neukölln praise balloon. Repeating within `4.5 s` after a blame triggers the special caught line `"HEAST, DER IS SCHO WEG... DU WOARST DES!"`.

### 5.5 Being smelled (both modes)
- `game.sniffing` = `player.smell > G.SMELL_MIN (0.12)` and some non-homeless NPC has `|n.x − G.ZONE.x| < player.smellR`.
- While sniffing (and not absorbed by scapegoat/`blameGrace`): `suspicion += (smell − 0.05) · 1.2 · dt`.
- Otherwise: `suspicion −= 0.25 · dt`. The value is clamped to 0..1.
- `suspicion ≥ 1` → `lose(player.smellSource === 'silent' ? 'silent' : 'smell')`.
- NPCs in the cloud get `sick = 1.2` (green face). Waiting NPCs leave faster (`waitT −= 2·dt`),
  and walking ones hurry (×1.6).
- **Remarks** (`G.Dialog`, comic balloons above speakers):
  - Each NPC remarks at most once (`n.remarked`). Up to 4 balloons may be open simultaneously, with readable typewriter animation (`17` chars/s speech/thought, `14` whisper, `24` shout, `1.6×` pause on `, . ! ?`, per-line left anchoring) + `G.Audio.blip(pitch)` and anti-overlap layout.
  - All spoken/shouted/mild NPC and player dialogue uses the same crisp pixel box with dark `#18141c` outline, name tag, and tail (`thought` uses cloud circles).
  - Non-elderly NPCs (`young`) grumble immediately in a box when `smell > 0.04` inside `smellR`. Elderly NPCs (`oma`, `teyze`, `amca`) have higher smell sensitivity (`smell > 0.02`) and also grumble immediately without waiting for cooldown.
  - When an unblamed homeless NPC (`SANDLER`) is visible on the platform (`30..G.W-30`), bystanders (especially elderly) point their hand at him (`pointTo` / `frame 5`) and throw a remark either immediately on smelling gas (`< 380 px`) or occasionally while passing nearby (`36..210 px`). Each balloon lives `max(baseLife, typeDur + 1.8 s)` so text remains readable after typing completes. Not shown during blame cooldown or when a `final` balloon is up.
  - `smell < 0.45` → mild dialect/Neukölln line (dark text).
  - `smell ≥ 0.45` → warning line (orange text).
  - High pressure (> 78%) triggers an occasional **thought** balloon above the woman (`NUR NO A BISSL...`).
  - The final line on game over is red text inside a cream-tinted box that never expires.

### 5.6 Trains (`scene.js Trains`)
- States: `idle → announce (1.8 s, chime, DB display blinking `VORSICHT! ZUGDURCHFAHRT!` / line) → passing → idle`.
- `covering` = `passing || echo > 0`. `echo` is a 0.4 s grace period after the train leaves.
  In this window the zone shows `ending` ("GLEI AUS!").
- Cars: 4 (level < 4), 3 (level 4–6), 2 (level ≥ 7). `CAR_W = 400`.
  Speed `640 + min(level,10)·30` px/s.
- Idle interval: `rand(6.5, 10.5) + min(level·0.5, 4)` s.

### 5.7 Crowd (`crowd.js params(level)`)
| Param | Formula |
|---|---|
| spawn interval | `max(1.5, 4.6 − 0.4·level)` × rand(0.7, 1.3) |
| max NPCs | `min(6, 2 + floor(level/2))` |
| stop chance | `min(0.75, 0.35 + 0.06·level)`. 60 % of stoppers stop **inside** the zone ring (`55..150` from `G.ZONE.x`) |
| wait time | `rand(2.2 + 0.2·level, 4.5 + 0.45·level)` |

NPC cast: Berlin young street styles (`TECHNO`, `SPORTY`, `WAVE`, `STYLER`, `PUNK`, `SARA`, `SKATER`, `RAPPER` — 30s Kreuzberg rapper eating a Döner when stopping), elderly (~32% of normal spawns: 60% Austrian `OMA`, 40% conservative Muslim Neukölln residents `TEYZE` & `AMCA`), and homeless `SANDLER` (at most 1 at a time, ~14%+2.5%/level chance after `14 s` gameplay cooldown or `0 s` in menu/watch, with Pfandflaschen trolley + 55% dog; arrives from left, parks cart beside `G.BIN_X`, checks the orange bin, and every 2nd homeless NPC pulls out an empty bottle). ~25% of normal spawns enter from the escalator/stairs (`G.ESCALATOR_X = 752`).

### 5.8 Scoring and levels
- `score += amt · points · combo · (train ? 2 : 1)`. A train shows "ZUGLÄRM X2" once per train.
- Combo: +0.5 for every 0.6 s of continuous release, up to step 6 (×4). Switching mode
  without letting go keeps the combo.
- Survival: +5 points per second.
- Level = `1 + floor(time / 25)`. A banner shows a subtitle from
  `['MEHR LEUTE!','STOSSZEIT!','WENIGER ZÜGE!','VOLLER BAHNSTEIG!','HOCHBETRIEB!']`.
- The record is stored in `localStorage['pupsAlarm.best']`. Mute is stored in
  `localStorage['gazKacagi.muted']`. These are legacy key names: keep them, or players lose
  their records.

### 5.9 Zone ring colors (`game.zoneState` → `station.drawZone`)
Priority order:

| State | Condition | Color | HUD status |
|---|---|---|---|
| `train` | train passing | blue | JETZT! |
| `ending` | echo grace | blinks blue/yellow | GLEICH WEG! |
| `sniff` | `game.sniffing` | blinks orange/red | STINKT! |
| `near` | someone in the 165 ring | red | ACHTUNG! |
| `announce` | train announced | green | ZUG KOMMT |
| `free` | | green | FREI |

The smell cloud (`drawSmell`) is a separate translucent green ellipse with radius `smellR`.
A dotted ring rotates around it.

### 5.10 Player moods (face)
`normal`, `strain` (red face, sweat), `panic` (someone near and pressure > 0.65), `relief`
(loud release, eyes closed), `sneak` (silent release, innocent side glance), `shame` (hands on
face after losing), `wipe_a`/`wipe_b` (brief 0.9 s wiping sweat off her forehead with the back of her hand when gas empties, with an Austrian `"finally done"` speech balloon), `cheer` (raised hand celebration when scapegoat saves her), plus `hair_play`/`phone_look`/`look_train` in `watch` mode. Above 0.85 pressure, white steam puffs come out of her head.

---

## 6. Balance (bot simulation, `node tools/sim.js`)

Averages over 15–25 games each. The values have high variance (±5 s).

| Bot | Strategy | Result (current v2 side-view tuning) |
|---|---|---|
| `silent-spam` | holds silent all the time | ~14.6 s, reason `silent` |
| `smart-loud` | loud only when nobody is near or a train passes | ~74.7 s (level 3.5), dies by `burst` |
| `smart+silent` | smart-loud, silent as an emergency | ~66.9 s (level 3.2) |
| `silent-smart` | silent when nobody is within ~300 px, loud on trains | ~56.7 s (level 2.8) |
| `scapegoat` | smart-loud + actively triggers homeless scapegoat | ~79.3 s (level 3.7, score ~15.7k) |

Targets when re-tuning:
- holding a button blindly must die in under ~15 s;
- skilled play should reach about level 3 (60–70 s);
- silent must stay a real alternative to waiting for a train.

The idle bot (never presses) bursts at ~13 s.

Main knobs:
- `MODES` in `player.js`;
- `TRAIN_SMELL`;
- the smell decay `0.3` in `player.js`;
- suspicion gain `(smell − 0.05)·1.2` in `game.js`;
- `G.SMELL_MIN` in `crowd.js`;
- `params(level)` in `crowd.js`;
- train interval in `scene.js`.

---

## 7. Text inventory (Austrian German)

All in-game text goes through the pixel font. Keep it in **uppercase-friendly** form, and keep
the dialect.

| Where | Lines |
|---|---|
| Title | SCHAS-ALARM; tag "S-BAHNHOF NEUKÖLLN · BAHNSTEIG" |
| Buttons | GEMMA! (start), ZÜG SCHAU'N (watch screensaver), Z'RUCK (exit watch), WEITA (resume), NO AMOI! (restart), TON: AN/AUS, VOLLBILD |
| Rotate hint | HANDY QUER HALTN – IS LEIWANDA! |
| Lose reasons (`main.js REASONS`) | caught `DAWISCHT!` · smell `AM GSTANK DAWISCHT!` · silent `Z'VÜ GSCHLICHN!` · burst `GPLATZT!` |
| Over screen | ZÜG ABGWOART · ★ NEUER REKORD – LEIWAND! ★ |
| Final bubble: caught | OIDA! · HEAST, WOS WOA DES?! · GEH BITTE! · NA SERVAS! |
| Final bubble: smell | PFUI TEIFE! · WER HOT DO GSCHASST?! · DES STINKT JO UR! · BAH, IS DES GRAUSIG! |
| Final bubble: silent | A SCHLEICHA! I RIACH DES! · HEAST, DES WOARST DU, GEL?! · DU WOARST DES! I HOB'S GRIACHN! |
| Final bubble: burst | JESSASMARIA! · I GLAUB I STEH IM WOID! · NA BUMM, OIDA! |
| **MILD** remark | Austrian granny/mum lines (`HOPPALA!...`, `PFUI GACKI!`, …) + Teyze (`ALLAH ALLAH, WER WOA DES?`, `TÖVBE TÖVBE!`, `AYIP, AYIP!`) + Amca (`MASCHALLAH, DES RIACHT ABA!`, `YALLAH, I GEH WEITA...`) + Techno (`DES IS JA WIE IM BERGHAIN-KLO!`) |
| **WARN** remark | `OIDA, WOS RIACHT DO SO?!` · `PFUI DEIXL!` · `HEAST, DO STINKT WOS!` · `NA GEH, DES IS JO GRAUSIG!` + Elder immigrant (`ALLAH ALLAH, DES IS JO GRAUSIG!` · `HEAST, SCHÄM DI!`) |
| **Scapegoat** | Bystanders: `DES WOA SICHA DA SANDLER!` · `OIDA, DA HAWERER DO STINKT SCHO WIEDA!` · `GEH, SCHLEICH DI!` / Homeless: `I WOA'S NED, HEAST!` · `DES WOA DE FESCHE DO!` · `I RIACH NUR NOCH PFAND!` / Repeat: `HEAST, DER IS SCHO WEG... DU WOARST DES!` |
| Thought (player) | `NUR NO A BISSL...` · `GLEI PLATZ I...` · `WO BLEIBT DA ZUG?!` · `HOIT NO AUS!` |
| Gas-finished (player) | `PUH! ENDLI VOABEI!` · `GOTT SEI DANK, NO AMOI GUAT GANGA!` · `SO, DES WOAR'S ENDLI!` · `NA ENDLI! WOS FÜR A ERLÖSUNG!` |
| HUD labels | PUNKTE, LEVEL, REKORD, BAUCHDRUCK ("HÜFE! n%" above 80 %), VERDACHT |
| HUD status | PASST · ZUG KUMMT · GEMMA! · GLEI AUS! · SCHNÜFFL! · OBACHT! |
| Touch pads | LEISE "HALTN · SCHLEICHA" (left) · LAUT "HALTN · SCHAS" (right) |
| Start hint (first 8 s, panel y 99..200; must stay above her head at y≈213) | (touch) LINKS HALTN = LEISE · RECHTS HALTN = LAUT / (desktop) LEERTASTE = LAUT · L ODER SHIFT = LEISE · LAUT: NUR WENN KANA IM KREIS IS – ODER BEIM ZUG! · LEISE: GEHT LANGSAM, RIACHT OWA WEIT – NED Z'VÜ! · FOAHRT A ZUG DURCH, GEHT OIS – DA RIACHT KANA WOS. |
| Fart words | sound words for loud (`SOUND_WORDS`), `*FSSS*`-style words for silent (`SILENT_WORDS`), `*GRUMML*` for growl |
| LED | DURCHFAHRT IN m:ss · VORSICHT! ZUGDURCHFAHRT! · >>> ZUGDURCHFAHRT >>> |

Glossary: Oida = dude · Heast = hey/listen · Gemma = let's go · Dawischt = caught · Schas = fart ·
Schleicha = silent fart · Gstank = stink · riachn = to smell · z'vü = too much · Obacht = watch out ·
Hüfe = help · leiwand = great · Pfui Teife/Deixl = yuck · Gacki = poo (child talk) ·
"Wos ka Miet' zoit, muass ausse" = "whoever doesn't pay rent has to get out" (classic saying
when a child farts).

---

## 8. Mobile specifics
- On touch devices (`G.isTouch`), the start button calls `goFullscreen()`: Fullscreen API plus
  `screen.orientation.lock('landscape')` (Android; iOS ignores it).
- Safe-area padding on `#app`. Portrait with a coarse pointer shows `#rotate`.
- `button { touch-action: manipulation }`, `#game { touch-action: none }`. Long-press callout and
  selection are disabled.
- `navigator.vibrate` is used for growls and for losing.
- Untested on real devices (touch feel, audio unlock on iOS, vibration). Mention this to the user
  when relevant.

---

## 9. Testing workflow

1. **Syntax:** `for f in js/*.js; do node --check "$f"; done`
2. **Balance:** `node tools/sim.js`
   - It loads the real scripts from `index.html` (except `main.js`) into a Node `vm` with a
     Proxy stub canvas.
   - Bots return `'loud' | 'silent' | null` each frame. Add bots at the bottom of the file.
3. **Visual:** `tools/shot.html` builds games, forces states and stacks three 960×540 canvases.
   - To force an idle train, set `g.trains.state='idle'; g.trains.echo=0; g.trains.timer=99`.
   - Render it with:
     ```bash
     "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new \
       --allow-file-access-from-files --window-size=960,1620 \
       --screenshot="$PWD/shot.png" "file://$PWD/tools/shot.html"
     ```
   - The page writes debug JSON into `document.title`. Read it with `--dump-dom | grep title`.
   - Test pages need `<meta charset="utf-8">`, otherwise umlauts break.
4. Open `index.html` in a browser for a manual check. Desktop: Space / L. Touch emulation:
   DevTools.

---

## 10. Conventions and gotchas
- All coordinates are logical 960×540; world canvas is 640×360 (`G.PIX = 1.5`).
- Regenerate PNG sprite sheets (`assets/sprites/*.png`) and `js/sprite_atlas.js` via `node tools/build_assets.js` after editing `tools/build_assets.js`.
- Pixel-font scale 2 or 3 in the world means scale ≥ 3 for readability. Graffiti at scale 2
  looked garbled.
- Do not add external resources. Keep `file://` compatibility (no `fetch` of local files, no ES
  modules).
- New text must use the Austrian dialect and work in the pixel font (check for missing glyphs;
  `G.Pix` maps a few special characters).
- Keep `localStorage` key names.
- The user's environment is a MacBook. Installing tools is allowed if needed.
  Destructive `rm` may be denied: give the user the command instead.
- Delivery: static files (`index.html`, `css/`, `js/`) plus optional Cloudflare Pages Functions
  (`functions/`) / standalone Worker (`cloudflare/`). `tools/` is optional and not needed in
  production. Embed with `<iframe allow="fullscreen">`.

---

## 11. Ideas / backlog

All v2 features from **`FUTURE_FEATURES.md`** (480×270 craftpix-like sprites, front-facing Berlin street style protagonist, detailed side-view NPCs & Neukölln immigrant elders, detailed wide-perspective side-view S-Bahn & wooden canopy station, homeless scapegoat mechanic, and comic-style speech balloons with typewriter & blip audio) are implemented with the flat side-view theatre-stage camera.

Smaller remaining ideas:
- Real-device test pass (iOS audio unlock, vibration, fullscreen behaviour).
- Delete `js/teacher.js` and `js/inspector.js` if still present anywhere.
