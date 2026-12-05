/* Menschenmenge auf dem Bahnsteig (Seitenansicht entlang G.FLOOR_Y):
 * nutzt NPC-Profile aus `js/data/npcs.js` und die Sandler-Sündenbock-Logik aus `js/objects/homeless.js`. */
(function () {
  'use strict';
  const G = window.G;

  const SMELL_MIN = (G.SMELL_MIN = 0.12);

  class Crowd {
    constructor() {
      this.reset();
    }

    reset() {
      this.list = [];
      this.spawnT = 2.2;
      this.homelessCd = 14;
      this.homelessCount = 0;
      this.remarkCd = 0;
      this.tauntCd = 0;
      this.lastBlameAt = -99;
    }

    params(level) {
      return {
        interval: Math.max(1.5, 4.6 - level * 0.4),
        max: Math.min(6, 2 + Math.floor(level / 2)),
        stopChance: Math.min(0.75, 0.35 + level * 0.06),
        waitMin: 2.2 + level * 0.2,
        waitMax: 4.5 + level * 0.45,
      };
    }

    hasHomeless() {
      return this.list.some((n) => G.Homeless.is(n));
    }

    spawn(level, forceType) {
      const p = this.params(level);
      const allowH = !this.hasHomeless() && this.homelessCd <= 0;
      const t =
        forceType === 'homeless'
          ? G.NpcData.HOMELESS_TYPE
          : forceType === 'rapper'
            ? G.NpcData.RAPPER_TYPE
            : (forceType || G.NpcData.pickArchetype(allowH, level));
      const isHomeless = G.Homeless.is(t);
      let npc;

      if (isHomeless) {
        this.homelessCd = 14;
        this.homelessCount++;
        npc = G.Homeless.create(this.homelessCount, t);
      } else {
        const useEsc = Math.random() < 0.25;
        const dir = useEsc ? (Math.random() < 0.65 ? -1 : 1) : (Math.random() < 0.5 ? 1 : -1);
        const startX = useEsc ? G.ESCALATOR_X : (dir > 0 ? -60 : G.W + 60);
        let stopX = null;
        if (Math.random() < p.stopChance) {
          if (Math.random() < 0.6) {
            const side = Math.random() < 0.5 ? -1 : 1;
            stopX = G.ZONE.x + side * G.rand(55, G.ZONE.r - 15);
          } else {
            stopX = G.rand(130, 830);
          }
          if ((dir > 0 && stopX < startX) || (dir < 0 && stopX > startX)) stopX = null;
        }
        npc = Object.assign({}, t, {
          x: startX,
          y: G.FLOOR_Y,
          headH: 170,
          dir,
          face: dir,
          speed: (t.slow ? 40 : 58) + G.rand(0, 32),
          phase: Math.random() * 6,
          seed: Math.random() * 6,
          state: 'walk',
          stopX,
          waitT: G.rand(p.waitMin, p.waitMax),
          sick: 0,
          look: null,
          pointTo: null,
          pointT: 0,
          blamed: false,
          remarked: false,
          hasDog: false,
          parkedCartX: null,
          eating: false,
        });
      }
      this.list.push(npc);
      return npc;
    }

    isNear(n) {
      return !G.Homeless.is(n) && Math.abs(n.x - G.ZONE.x) < G.ZONE.r;
    }

    anyNear() {
      return this.list.some((n) => this.isNear(n));
    }

    inSmell(n, R) {
      return !G.Homeless.is(n) && Math.abs(n.x - G.ZONE.x) < R;
    }

    anyInSmell(R) {
      return R > 0 && this.list.some((n) => this.inSmell(n, R));
    }

    scapegoat() {
      return G.Homeless.findScapegoat(this.list);
    }

    nearest(includeHomeless) {
      let best = null, d = Infinity;
      for (const n of this.list) {
        if (!includeHomeless && G.Homeless.is(n)) continue;
        const dd = Math.abs(n.x - G.ZONE.x);
        if (dd < d && n.x > 20 && n.x < G.W - 20) {
          d = dd;
          best = n;
        }
      }
      return best || (includeHomeless ? null : this.nearest(true));
    }

    triggerScapegoat(sandler, timeNow, quiet) {
      G.Homeless.blame(sandler, this, timeNow, quiet);
    }

    update(dt, level, smell, smellR, frozen, gameTime) {
      this.remarkCd -= dt;
      this.tauntCd = Math.max(0, this.tauntCd - dt);
      this.homelessCd = Math.max(0, this.homelessCd - dt);
      if (!frozen) {
        const p = this.params(level);
        this.spawnT -= dt;
        if (this.spawnT <= 0) {
          if (this.list.length < p.max) this.spawn(level);
          this.spawnT = p.interval * G.rand(0.7, 1.3);
        }
      }

      const activeSandler = G.Homeless.findActive(this.list);
      const pointAtSandler = (n, hasSmell) => {
        if (!activeSandler) return;
        n.pointTo = activeSandler;
        n.pointT = 2.4;
        n.face = activeSandler.x >= n.x ? 1 : -1;
        G.Dialog.say(n, G.NpcData.pickPointLine(n, hasSmell), {
          kind: 'speech',
          color: hasSmell ? '#d35400' : '#2b2b2b',
          life: 4.0,
        });
      };

      for (let i = this.list.length - 1; i >= 0; i--) {
        const n = this.list[i];
        n.sick = Math.max(0, n.sick - dt);
        if (n.pointT > 0) {
          n.pointT -= dt;
          if (n.pointTo) n.face = n.pointTo.x >= n.x ? 1 : -1;
          if (n.pointT <= 0) n.pointTo = null;
        }
        if (n.look) {
          n.face = n.x < G.ZONE.x ? 1 : -1;
          continue;
        }

        const isH = G.Homeless.is(n);
        const noFinal = !G.Dialog.hasFinal() && !(gameTime - this.lastBlameAt < 2.2);
        if (!frozen && !isH && this.inSmell(n, smellR)) {
          if (smell > SMELL_MIN) {
            n.sick = 1.2;
            if (n.state === 'wait') n.waitT -= dt * 2;
          }
          const isElder = n.group !== 'young';
          const sens = isElder ? 0.02 : 0.04;
          if (smell > sens && !n.remarked && noFinal) {
            n.remarked = true;
            if (activeSandler && Math.abs(activeSandler.x - n.x) < 380) {
              pointAtSandler(n, true);
            } else {
              const strong = smell >= 0.45;
              const line = isElder
                ? (strong ? G.NpcData.pickWarnLine(n) : G.NpcData.pickMildLine(n))
                : (strong ? G.NpcData.pickWarnLine(n) : G.NpcData.pickYoungGrumble(n));
              G.Dialog.say(n, line, {
                kind: 'speech',
                color: strong ? '#d35400' : '#2b2b2b',
                life: 3.8,
              });
            }
          }
        } else if (!frozen && activeSandler && !isH && !n.remarked && !n.pointTo && this.tauntCd <= 0 && noFinal) {
          const dist = Math.abs(activeSandler.x - n.x);
          const chance = n.group !== 'young' ? 0.65 : 0.3;
          if (dist > 36 && dist < 210 && n.x > 40 && n.x < G.W - 40 && Math.random() < dt * chance) {
            n.remarked = true;
            this.tauntCd = 4.5;
            pointAtSandler(n, false);
          }
        }

        if (n.state === 'walk') {
          if (n.pointTo && !n.blamed) {
            n.phase = 0;
          } else {
            const hurry = n.blamed ? 1.55 : n.sick > 0 ? 1.6 : 1;
            n.x += n.dir * n.speed * hurry * dt;
            n.phase += dt * n.speed * hurry * 0.13;
            if (n.stopX !== null && (n.dir > 0 ? n.x >= n.stopX : n.x <= n.stopX)) {
              n.x = n.stopX;
              n.stopX = null;
              if (!G.Homeless.onReachedStop(n)) {
                n.state = 'wait';
                if (n.eatAnim) n.eating = Math.random() < 0.8;
              }
            }
            if (n.x < -90 || n.x > G.W + 90) this.list.splice(i, 1);
          }
        } else if (n.state === 'wait') {
          n.waitT -= dt;
          n.phase = 0;
          if (n.trolleyIdx !== 0 && !n.pointTo && Math.random() < dt * 0.4) n.face = -n.face;
          if (n.waitT <= 0) {
            n.state = 'walk';
            n.face = n.dir;
            n.eating = false;
          }
        }

        G.Homeless.update(n, dt);
      }
    }

    lookAll(reason, gameTime) {
      const faces = reason === 'smell' || reason === 'silent' ? ['sick'] : reason === 'burst' ? ['shock', 'laugh'] : ['shock', 'laugh', 'angry'];
      for (const n of this.list) n.look = G.pick(faces);
      const n = this.nearest(false);
      const recentBlame = (gameTime - this.lastBlameAt) <= 4.5;
      if (n) {
        G.Dialog.say(n, G.NpcData.pickFinalLine(n, reason, recentBlame), {
          kind: 'shout',
          color: '#c1121f',
          final: true,
        });
      }
    }

    draw(ctx, t) {
      for (const n of this.list) {
        G.Homeless.drawDog(ctx, n);
        drawPerson(ctx, n, t);
      }
    }
  }

  function drawPerson(ctx, n, t) {
    const walking = n.state === 'walk' && !n.look;
    let frame = 0;
    if (n.pointTo) {
      frame = 5;
    } else if (n.state === 'bin' && !n.look) {
      frame = G.Homeless.binFrame(n);
    } else if (n.eating && n.state === 'wait' && !n.look) {
      frame = 6 + (Math.floor(t * 3.2) % 2);
    } else if (walking) {
      frame = 1 + (Math.floor(n.phase) % 4);
    }
    const reaction = n.look || (n.sick > 0 ? 'sick' : null);
    const x = Math.round(n.x);

    ctx.save();
    ctx.fillStyle = 'rgba(22, 16, 32, 0.25)';
    G.ellipse(ctx, x, G.FLOOR_Y + 1, 24, 5);

    if (n.trolleyIdx !== undefined) {
      const parked = n.parkedCartX !== null && n.parkedCartX !== undefined;
      const tx = parked ? Math.round(n.parkedCartX) : x + n.face * (n.trolleyIdx === 0 ? 46 : -30);
      G.Sprites.drawFrame(ctx, 'trolleys', n.trolleyIdx, tx, G.FLOOR_Y, {
        flipX: parked ? false : n.face < 0, scale: G.PIX,
      });
    }

    G.Sprites.drawFrame(ctx, n.sheet, frame, x, G.FLOOR_Y, {
      flipX: n.face < 0, scale: G.PIX,
    });

    if (reaction) {
      G.drawFace(ctx, reaction, x, G.FLOOR_Y - 174, 13);
    }
    ctx.restore();
  }

  G.Crowd = Crowd;
})();
