# Future Features (v2) — IMPLEMENTED (2026-12-03)

> Status: **implemented (v2).** All design decisions in §7 were implemented on 2026-12-03.
> See `PLAN.md` for the live technical reference.
> Reply to the user in Turkish. In-game text stays in Austrian dialect (see `PLAN.md` §7).

---

## 1. Visual overhaul: detailed pixel art (craftpix-like)

### 1.1 Style target
The reference is the craftpix "Main Characters Home – Free Top-Down Pixel Art" preview:
https://img.craftpix.net/2025/04/Main-Characters-Home-Free-Top-Down-Pixel-Art.gif

It is a **style reference only**. Do not copy its assets.

| Feature of the style | What it means for us |
|---|---|
| Shading | Dark outline and 3–4 shade ramps per material |
| Props | Many small, detailed props |
| Palette | Saturated but soft |
| Detail | Texture on tiles, wood and foliage |

| Topic | Plan |
|---|---|
| Resolution | World from 320×180 (`PIX=3`) to **480×270 (`PIX=2`)**. Logical coordinates stay 960×540, so the art gets 1.5× more detail |
| Sprite method | **Palette-indexed sprites defined in code**: arrays of strings such as `"..kkK.."` plus a palette map. They are compiled once into offscreen canvases and cached. No image files, so `file://` keeps working |
| Characters | Sprites of about 24×44 px. Animations: walk (4 frames), idle breathing, sniff, shock, laugh, angry. Layers: body, head, hair, accessory, so few sprites give many variations |
| Protagonist | More detail: mini-skirt folds, leather-jacket highlights, hair animation. Facial expressions as separate small sprites (normal, strain, panic, relief, sneak, shame) |
| Lighting | Shadow band under the canopy, sun patches, light flicker on the platform edge when a train passes |

### 1.2 Accurate S-Bahnhof Neukölln (from reference photos)
Photo references:
- https://c7.alamy.com/comp/2E26DR9/22102020-s-bahnhof-neuklln-hotspot-zu-corona-zeiten-neuklln-berlin-deutschland-no-model-release-2E26DR9.jpg (stock photo, reference only)
- https://commons.wikimedia.org/wiki/File:Bahnhof_Neuk%C3%B6lln_Berlin.jpg

Observed details to reproduce:
- **Island platform** with tracks on **both** sides:
  - Ring lines S41/S42 on one side;
  - S45/S46/S47 on the other.
- **Warm wooden canopy** (planks plus beams) on **ornate dark cast-iron columns** with decorative
  brackets.
  - ⚠ The current game draws a *green* canopy, which is wrong. Fix this in v2.
- **Escalators and stairs** in the middle of the platform, with metal and glass railings.
  Passengers come up and go down here. Use it as a new spawn and exit point.
- Dark stone tile floor with lighter mosaic strips. White/yellow tactile guidance strips along
  the edges.
- **Blue DB destination displays**, for example `S41 Ring ↻`, `S47 Spindlersfeld`,
  `S46 Königs Wusterhausen`, next stop `Hermannstraße`.
- Round station clock hanging from the canopy.
- Yellow warning signs. "Info-Ruf" pillars. Red/white bollards. A free-standing route-map
  column with graffiti tags.
- Background: lots of trees and greenery, a brick wall or building, Altbau houses. Keep the
  existing graffiti and the Späti feel.
- S-Bahn trains in red/ochre: windows with passenger silhouettes, doors, more detail.

### 1.3 Perspective (DECIDED: B, 3/4 top-down)

```
A) SIDE VIEW (current, more detail)     B) 3/4 TOP-DOWN (like the craftpix reference)
┌──────────────────────────────┐        ┌──────────────────────────────┐
│ ═══wood canopy═ ◷ [S41 Ring] │        │ ▓▓▓▓▓ track 1 (S41/S42) ▓▓▓▓ │
│  ║      ║   W    ║      ║    │        │  ║  P    ║  [escalator] ║ P │
│ P→      ║  (◯)   ║    ←P     │        │      P     ( W )    🛒H      │
│▓▓▓▓▓▓▓▓track▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│        │ ▓▓▓▓▓ track 2 (S45/46/47) ▓▓ │
└──────────────────────────────┘        └──────────────────────────────┘
W = woman, P = passenger, H = homeless person, ◯ = hearing zone
```

- **A:** All current rules stay as they are. Low risk.
- **B:** Closest to the reference.
  - The island platform becomes visible, trains come on **two tracks**, the zone becomes a real
    circle, and NPCs move in 2D.
  - It needs a near-rewrite of `scene.js`, `crowd.js` and the player drawing. The rules move
    from 1D `|dx|` to 2D distance.
- **The user chose B** (2026-12-03).

---

## 2. New NPC: homeless person ("Sandler") and the blame mechanic

### 2.1 Character
- A typical Berlin look:
  - shopping trolley full of deposit bottles (Pfandflaschen);
  - rolled sleeping bag;
  - beard and beanie;
  - sometimes a dog.
- Walks slowly. Sometimes stops at the trash bin to look for bottles.
- Spawns rarely (at most one at a time). Spawn chance grows a little with the level.
- Portray him **sympathetically**. He gets the witty comebacks and must not be just the butt of
  the joke.

### 2.2 Mechanic "Sündenbock" (scapegoat)
- If the homeless person is within about **100 px** of the woman, the noise or smell she
  produces is **attributed to him**:
  - a loud fart does not cause `caught`, even when other passengers are in the zone;
  - the smell adds no suspicion to her.
- Bystanders blame him with a bubble.
- Bonus popup: **SÜNDENBOCK +500**.
- **Limit:**
  - Each homeless NPC absorbs blame **once** (`n.blamed = true`). He then protests and leaves
    faster.
  - If she farts again soon after (≈3 s), or with an already-blamed homeless NPC nearby, people
    get suspicious and normal rules apply. Optional line:
    „HEAST, DER IS SCHO WEG… DU WOARST DES!"
- Suggested data: `TYPES` entry `{ kind: 'homeless', ... }`; `crowd.scapegoat()` returns an
  eligible homeless NPC near `ZONE.x`; `game.onRelease` / `lose` check it first.
- The sim bots need a "use the scapegoat" strategy to check the balance.

### 2.3 Lines (Austrian dialect)
| Who | Lines |
|---|---|
| Bystanders blaming | DES WOA SICHA DA SANDLER! · OIDA, DA HAWERER DO STINKT SCHO WIEDA! · GEH, SCHLEICH DI! |
| Homeless comebacks | I WOA'S NED, HEAST! · DES WOA DE FESCHE DO! · I RIACH NUR NOCH PFAND! |

---

## 3. Dialogue system: comic-book speech balloons (DECIDED)

User decision (2026-12-03): **every** line appears in a balloon **directly above the head of the
person who speaks**, like in comic books. There is **no** big bottom dialogue box and no
portrait panel. Courtroom games such as Ace Attorney were only an inspiration for the
punchiness. Do **not** copy their logos, characters or the "Objection!" graphic.

| Type | Look and behaviour |
|---|---|
| **Speech balloon** (normal remarks) | Directly above the speaker's head, follows them while they walk. White rounded-rectangle pixel balloon, thick black outline, a tail pointing to the mouth. Small **name tag** on the top edge (`OMA`, `PUNK`, `TECHNO`, `TEYZE`, `AMCA`, `SANDLER`…). Text appears with a **typewriter effect**. Each character plays a short "blip" sound with a per-character pitch |
| **Shout balloon** (exclamations, being caught) | Jagged burst shape with a slight shake and bigger letters: „OIDA!", „HEAST!", „ALLAH ALLAH!" |
| **Whisper balloon** (mild remarks, optional) | Dashed outline, smaller text: the granny/mum lines |
| **Thought balloon** (optional) | Cloud shape with small trailing circles, for the woman's own thoughts, e.g. „NUR NO A BISSL…" when the pressure is high |
| **Blame moment** | The accuser's shout balloon appears over them, with the tail and a short "pointing" pose aimed at the homeless person or the woman. The game slows down for about 0.6 s for comic timing |
| **Game over** | The final line appears as a shout balloon above the nearest NPC. Then the score overlay appears |

Text colours: mild text black, warning text orange, final/caught text red (as now).

Layout rules:
- Several balloons may be open at the same time (at most 3).
- Balloons must not overlap each other: stack them upward or nudge them sideways.
- Clamp balloons to the screen.
- Never cover the woman's face or the zone ring.
- In the 3/4 view, draw balloons on the UI layer, sorted by the speaker's y.

Implementation idea:
- A new `js/dialog.js` (`G.Dialog`) owns the balloon list, the typewriter, the blips and the
  layout. `crowd.bubble` / `drawBubble` move into it.
- New audio: `G.Audio.blip(pitch)`.

---

## 4. Character styling: Berlin street style + Neukölln residents

User request (2026-12-03): the woman and the young people dress in **Berlin street style** as
described in the references below. **Some** of the older NPCs are **conservative Muslim
immigrants**, like many long-time Neukölln residents (Sonnenallee, Hermannstraße,
Maybachufer market).

### 4.1 References
- Street-style photo (GQ / Getty), seen and analysed:
  https://media.gq-magazin.de/photos/67c832adb79124c178e6a5c1/master/w_1600%2Cc_limit/GettyImages-2198632107.jpg
- Rolling Stone DE, "Style People of Berlin pt. 1" (2019):
  https://www.rollingstone.de/style-people-of-berlin-pt-1-1781595/
  - Only the article text was read; the photos could not be seen.

Key points from the Rolling Stone article:
- Berlin style is self-expression, "ein Statement".
- **Black** is the dominant base: „dieser schwarze Techno-Szene-Look".
- Punk and slightly BDSM-leaning, practical pieces.
- Mixing and layering: „das Zusammenwerfen von Klamotten".
- Second-hand and flea-market pieces (Humana, Flohmarkt) mixed with modern sportswear.
- „In Neukölln siehst du öfter den coolen sportlichen Style".
- "Edgy und weird"; the only no-go is boring: „Langweilig ist ein Fashion No-Go".
- Everything coexists, „von alternativ bis aufgemotzt".

The three people the article describes:
| Who | Look |
|---|---|
| Sara, 31 | Colorful and simple |
| David, 33 | Second-hand coat, sportswear, glam/New Wave accents |
| Natalie, 19 | All black techno look: oversized („fette") bomber from the flea market, Weekday trousers, New Rock platform boots |

Visual details from the GQ photo:
| Person | Details |
|---|---|
| Centre | Shaggy **mohair/fuzzy bomber** in dark charcoal/purple-black. Collared shirt with a **checkered tie**. **Distressed, waxed-leather-look baggy jorts** worn *over* **wide pinstripe trousers** (layering). Chunky black **platform loafers/derby shoes**. Curly hair. **Tinted oval sunglasses** in salmon/pink. **Black studded bag hung with plush charms** |
| Right | Long **oversized grey wool coat** with a belt, **plaid wool scarf**, grey sneakers, phone in hand |
| Background | Black puffer jackets, workwear jacket, cargo pants, cap, white tube socks with stripes, a tote bag |

### 4.2 The protagonist (≈35, mini skirt is mandatory)
The mini skirt stays. It becomes Berlin techno/street style:
- **Black leather or vinyl mini skirt**, maybe with a chain belt.
- Sheer or ripped black tights, or bare legs with white tube socks.
- **Oversized fuzzy mohair bomber** (charcoal/purple-black), or an oversized flea-market
  bomber. A mesh or band top under it.
- **Chunky platform boots** in the New Rock style, black.
- **Tinted oval sunglasses** (pink/salmon) pushed up or worn.
- **Studded black bag with plush charms.** Silver rings and a choker.
- Hair: a messy bob or curls; an optional streak of colour as her single bright accent, in
  Sara's "bunt und einfach" spirit.
- Palette: mostly black and charcoal, with one bright accent (the pink glasses, the bag charm
  or the hair).

### 4.3 Young NPCs (replace or restyle the current hipster/punk/teen types)
Build them from layered parts so many combinations are possible:
- **Techno kid:** all black, oversized bomber, wide cargo pants, platform boots, bucket hat or
  buzz cut, small sling bag.
- **Neukölln sporty:** track jacket or tracksuit, cap, puffer jacket, chunky sneakers, cross-body
  bag. „cooler sportlicher Style".
- **Thrift / New Wave:** long oversized second-hand coat, plaid scarf, sweater vest or tie, a
  glam accent (earring, painted nails), loafers.
- **Layer queen/king:** jorts over pinstripe trousers, checkered tie, fuzzy jacket, tinted
  glasses.
- **Punk** (keep): mohawk, studded leather jacket, patches, boots.
- **Colourful simple** (Sara type): one bright jacket over a simple dress, sneakers.

Common details: tote bags, phones in hand, white tube socks, chunky soles, silver jewellery,
bag charms.

### 4.4 Older NPCs: Neukölln residents (some conservative Muslim immigrants)
Some of the older NPCs, not all of them, look like elderly conservative Muslim immigrants
(Turkish/Arab background). **Share: 40 % of elderly spawns** (decided by the user). The existing
Austrian-style Oma with a trolley stays as another elderly type.

- **Elderly woman:**
  - headscarf in varied colours and patterns (floral, beige, navy, plum), tied under the chin;
  - long buttoned coat (pardesü/manteau) in beige, grey, brown or navy;
  - long skirt, comfortable flat shoes;
  - wheeled shopping trolley or bags full of groceries from the Maybachufer market (leeks,
    bread loaves, oranges);
  - sometimes a younger woman or a grandchild at her side.
- **Elderly man:**
  - grey beard or moustache;
  - flat cap, or a white or knitted prayer cap (takke/kufi);
  - cardigan or knitted vest over a buttoned shirt, plain dark jacket, pleated trousers;
  - prayer beads (tesbih) clicking in his hand; sometimes a walking stick or a plastic bag
    with bread.
- **Behaviour:** slower walk, they like to stop and wait (the man may sit on the bench). They
  react to farts like everyone else.

**Depiction rules:**
- Depict them respectfully and believably, as ordinary neighbours.
- No caricature: no exaggerated features, no religious mockery, no jokes about their faith or
  origin.
- The humour comes only from the fart situation, exactly as with the other NPCs.

### 4.5 Lines for the new NPCs (DECIDED: option B)
Option A: everyone speaks the same Austrian dialect, as now.

**Option B, chosen by the user:** the dialect with occasional Turkish or Arabic exclamations, which fits
the real Neukölln street-language mix:

| Who | Example lines |
|---|---|
| Elderly immigrant woman (mild) | ALLAH ALLAH, WER WOA DES? · TÖVBE TÖVBE! · AYIP, AYIP! |
| Elderly immigrant man (mild) | MASCHALLAH, DES RIACHT ABA! · YALLAH, I GEH WEITA… |
| Elderly (warn/final) | ALLAH ALLAH, DES IS JO GRAUSIG! · HEAST, SCHÄM DI! |
| Young NPCs | the current Oida/Heast slang; techno kid: „DES IS JA WIE IM BERGHAIN-KLO!" |

Pixel-font note: write Turkish ş/ı/ğ as S/I/G, and „Maşallah" as MASCHALLAH. Ö and Ü are
supported.

---

## 5. Implementation order (when approved)

1. **Sprite infrastructure:** palette, sprite compiler and cache, animation helper, switch the
   world to 480×270 (`PIX=2`).
2. **Station** (3/4 top-down): wooden canopy, cast-iron columns, escalator, blue displays,
   two tracks.
3. **Characters:** the woman restyled in Berlin street style (§4.2), the young NPC types (§4.3),
   the elderly types including the Neukölln immigrant elders (§4.4), the homeless person (+ trolley,
   dog).
4. **Rules adaptation** (3/4 view): 2D distances, zone circle, trains on two tracks, escalator
   spawns.
5. **Scapegoat mechanic:** blame, lines, bonus, limits.
6. **Dialogue system:** comic balloons above the speakers (speech, shout, whisper, thought),
   typewriter text and blip sounds.
7. **Verification and docs:**
   - bot sim, including a scapegoat bot;
   - `tools/shot.html` scenarios;
   - mobile check;
   - update `PLAN.md`, `CLAUDE.md` and `README.md`.

---

## 6. Constraints that still apply
- Classic scripts, global `window.G`, no ES modules, no external resources, `file://` must work.
- Keep the localStorage keys (`pupsAlarm.best`, `gazKacagi.muted`).
- No teacher or inspector characters.
- Use Austrian dialect for all in-game text, and only glyphs the pixel font supports.

---

## 7. Decisions

All decisions were made by the user on 2026-12-03. **None is open.** The features are still
**not to be implemented until the user says so.**

| # | Topic | Decision |
|---|---|---|
| 1 | Perspective | **A: Flat side view (theatre-stage camera)** with front-facing protagonist at `x=480` on `G.FLOOR_Y`, detailed 480×270 sprites (user updated on 2026-12-03) |
| 2 | Scapegoat scope | The homeless person absorbs **both loud and silent** farts, **once** per homeless NPC |
| 3 | Dialogue | **Comic-book balloons directly above the speaker** (no bottom dialogue box) |
| 4 | Elderly immigrant lines | Austrian dialect **mixed with Turkish/Arabic exclamations**, like the Turkish and Arab immigrants of Neukölln |
| 5 | Share of elderly immigrant NPCs | **40 %** of elderly spawns |
