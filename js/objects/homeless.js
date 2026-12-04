/* Spielobjekt: Obdachloser Flaschensammler („Sandler“) mit Einkaufswagen, Hund & Sündenbock-Mechanik. */
(function () {
  'use strict';
  const G = window.G;

  function is(n) {
    return !!(n && n.kind === 'homeless');
  }

  function create(count, baseDef) {
    const t = baseDef || G.NpcData.HOMELESS_TYPE;
    const hasDog = Math.random() < 0.55;
    const getsBottle = count % 2 === 1;
    const dir = 1;
    const startX = -60;
    return Object.assign({}, t, {
      x: startX,
      y: G.FLOOR_Y,
      headH: 170,
      dir,
      face: dir,
      speed: 36 + G.rand(0, 32),
      phase: Math.random() * 6,
      seed: Math.random() * 6,
      state: 'walk',
      stopX: G.BIN_X + 26,
      waitT: G.rand(3.8, 6.2),
      sick: 0,
      look: null,
      pointTo: null,
      pointT: 0,
      blamed: false,
      remarked: false,
      hasDog,
      dogX: startX - dir * 50,
      getsBottle,
      checkedBin: false,
      binT: 0,
      parkedCartX: null,
      eating: false,
    });
  }

  function findActive(list) {
    return list.find((s) => is(s) && !s.blamed && s.x > 30 && s.x < G.W - 30) || null;
  }

  function findScapegoat(list) {
    for (const n of list) {
      if (is(n) && !n.blamed && n.x > 25 && n.x < G.W - 25) return n;
    }
    return null;
  }

  function blame(sandler, crowd, timeNow, quiet) {
    sandler.blamed = true;
    sandler.state = 'walk';
    sandler.stopX = null;
    sandler.parkedCartX = null;
    sandler.dir = sandler.x < G.ZONE.x ? -1 : 1;
    sandler.face = sandler.dir;
    sandler.speed = 74;
    crowd.lastBlameAt = timeNow;

    const others = crowd.list
      .filter((n) => n !== sandler && !is(n) && n.x > 30 && n.x < G.W - 30)
      .sort((a, b) => Math.abs(a.x - sandler.x) - Math.abs(b.x - sandler.x));
    for (let i = 0; i < Math.min(2, others.length); i++) {
      const b = others[i];
      b.pointTo = sandler;
      b.pointT = 2.4;
      b.face = sandler.x >= b.x ? 1 : -1;
      b.remarked = true;
      if (i === 0) {
        G.Dialog.say(b, G.NpcData.pickPointLine(b, true), { kind: 'shout', color: '#d35400', life: 3.0, rate: 18, quiet });
      }
    }
    G.Dialog.say(sandler, G.NpcData.pickHomelessComeback(), {
      kind: 'speech', color: '#1b1b1b', life: 3.2, rate: 14, delay: 0.45, quiet,
    });
  }

  function onReachedStop(n) {
    if (!is(n) || n.blamed || n.checkedBin) return false;
    n.checkedBin = true;
    n.state = 'bin';
    n.binT = 0;
    n.face = -1;
    n.parkedCartX = n.x + 46;
    return true;
  }

  function update(n, dt) {
    if (n.state === 'bin') {
      n.binT += dt;
      n.phase = 0;
      n.face = -1;
      const dur = n.getsBottle ? 3.2 : 2.1;
      if (n.binT >= dur) {
        n.state = 'walk';
        n.face = n.dir;
        n.parkedCartX = null;
      }
    }
    if (n.hasDog) {
      const parked = n.parkedCartX !== null && n.parkedCartX !== undefined;
      const goalX = parked ? n.parkedCartX + 42 : n.x - n.face * 50;
      n.dogX += (goalX - n.dogX) * Math.min(1, dt * 4.5);
    }
  }

  function binFrame(n) {
    // Mülleimer wühlen (6/7), dann jeder 2. Sandler grüne Flasche (8) hochhalten
    if (n.getsBottle && n.binT >= 1.55 && n.binT < 2.85) return 8;
    if (n.binT >= (n.getsBottle ? 2.85 : 1.75)) return 0;
    return 6 + (Math.floor(n.binT * 4) % 2);
  }

  function drawDog(ctx, n) {
    if (!n.hasDog) return;
    const walking = n.state === 'walk' && !n.look;
    const df = walking ? 1 + (Math.floor(n.phase * 0.9) % 2) : 0;
    ctx.fillStyle = 'rgba(22, 16, 32, 0.24)';
    G.ellipse(ctx, Math.round(n.dogX), G.FLOOR_Y + 1, 16, 4);
    G.Sprites.drawFrame(ctx, 'npc_dog', df, Math.round(n.dogX), G.FLOOR_Y, {
      flipX: n.face < 0, scale: G.PIX,
    });
  }

  G.Homeless = {
    is,
    create,
    findActive,
    findScapegoat,
    blame,
    onReachedStop,
    update,
    binFrame,
    drawDog,
  };
})();
