/* Mehrsprachigkeits-System (i18n): Lädt Sprachpakete unter `js/data/lang/*.js`,
 * übersetzt Spieltexte über Punkt-Pfade `G.t('hud.points')` und aktualisiert DOM-Elemente über `data-i18n*`. */
(function () {
  'use strict';
  const G = window.G;
  const LANG_KEY = 'pupsAlarm.lang';
  const packs = Object.create(null);
  let active = 'de';

  function detectLang() {
    try {
      if (typeof location !== 'undefined' && location.search) {
        const m = /[?&]lang=([a-z]{2})/i.exec(location.search);
        if (m) return m[1].toLowerCase();
      }
    } catch (e) {}
    const saved = G.storage ? G.storage.get(LANG_KEY, '') : '';
    return saved || 'de';
  }
  active = detectLang();

  function lookup(dict, path) {
    if (!dict || !path) return undefined;
    const parts = path.split('.');
    let cur = dict;
    for (let i = 0; i < parts.length; i++) {
      if (cur == null || typeof cur !== 'object') return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function raw(path) {
    const curPack = packs[active];
    let val = lookup(curPack, path);
    if (val === undefined && active !== 'de') val = lookup(packs.de, path);
    return val;
  }

  function t(path, vars) {
    let val = raw(path);
    if (Array.isArray(val)) val = G.pick(val);
    if (val === undefined || val === null) return path;
    let str = String(val);
    if (vars && typeof vars === 'object') {
      for (const k of Object.keys(vars)) {
        str = str.split('{' + k + '}').join(String(vars[k]));
      }
    }
    return str;
  }

  function pick(path) {
    const val = raw(path);
    if (Array.isArray(val) && val.length) return G.pick(val);
    return val !== undefined ? String(val) : path;
  }

  function locale() {
    return t('meta.locale') || 'de-DE';
  }

  function applyDom(root) {
    if (typeof document === 'undefined') return;
    const scope = root || document;
    if (!scope || typeof scope.querySelectorAll !== 'function') return;
    const htmlEl = document.documentElement;
    if (htmlEl) htmlEl.lang = packs[active] ? active : 'de';
    const htmlTitle = raw('meta.htmlTitle');
    if (htmlTitle && scope === document) document.title = htmlTitle;

    scope.querySelectorAll('[data-i18n]').forEach((el) => {
      const val = raw(el.dataset.i18n);
      if (val !== undefined) el.textContent = String(val);
    });
    scope.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const val = raw(el.dataset.i18nHtml);
      if (val !== undefined) el.innerHTML = String(val);
    });
    scope.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const val = raw(el.dataset.i18nTitle);
      if (val !== undefined) el.setAttribute('title', String(val));
    });
    scope.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const val = raw(el.dataset.i18nPlaceholder);
      if (val !== undefined) el.setAttribute('placeholder', String(val));
    });
    scope.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const val = raw(el.dataset.i18nAria);
      if (val !== undefined) el.setAttribute('aria-label', String(val));
    });
  }

  function register(code, dict) {
    if (!code || !dict) return;
    packs[code.toLowerCase()] = dict;
    if (typeof document !== 'undefined' && (code.toLowerCase() === active || !packs[active])) {
      applyDom(document);
    }
  }

  function setLang(code) {
    const next = String(code || 'de').toLowerCase();
    if (!packs[next]) return false;
    active = next;
    if (G.storage) G.storage.set(LANG_KEY, next);
    applyDom(typeof document !== 'undefined' ? document : null);
    return true;
  }

  window.G = window.G || {};
  G.I18n = {
    register,
    setLang,
    lang: () => (packs[active] ? active : 'de'),
    languages: () => Object.keys(packs),
    locale,
    raw,
    t,
    pick,
    applyDom,
  };
  G.t = t;
  G.tp = pick;
})();
