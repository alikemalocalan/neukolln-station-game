/* Zentrale Registry für Spielobjekte, NPC-Profile und UI-Overlays.
 * Neue Features können sich hier einklinken, ohne Kern-Dateien anzufassen. */
(function () {
  'use strict';

  const entities = [];
  const npcs = [];
  const overlays = [];

  function registerEntity(id, factory, opts) {
    if (!id || typeof factory !== 'function') return;
    entities.push({
      id,
      factory,
      zIndex: opts && typeof opts.zIndex === 'number' ? opts.zIndex : 50,
    });
  }

  function registerNpc(def) {
    if (!def || typeof def !== 'object') return;
    npcs.push(def);
  }

  function registerOverlay(id, handler) {
    if (!id || !handler) return;
    overlays.push({ id, handler });
  }

  window.G = window.G || {};
  G.Registry = {
    entities: () => entities.slice(),
    npcs: () => npcs.slice(),
    overlays: () => overlays.slice(),
  };
  G.registerEntity = registerEntity;
  G.registerNpc = registerNpc;
  G.registerOverlay = registerOverlay;
})();
