/* ==========================================================================
   CARROSSERIE CENTRALE — internationalisation (window.I18N)
   Langues : fr (langue source), en, es. Le texte français du code sert de clé.
   - I18N.t(texte, ...args) : texte de l'interface ; {0}, {1}… = valeurs.
   - I18N.d(valeur) : valeur de données affichée (statut, étape, libellé, note…).
     Traduit si la valeur est connue du dictionnaire, sinon la rend telle quelle.
     L'état (CX.S) reste en français : comparaisons et données ne changent jamais.
   - Changement de langue : I18N.set('en') → enregistré (localStorage) + rechargement.
   ========================================================================== */
(function () {
  const LANGS = { fr: { locale: 'fr-CH', name: 'Français' }, en: { locale: 'en-GB', name: 'English' }, es: { locale: 'es-ES', name: 'Español' } };
  const KEY = 'cc-lang';
  function pick() {
    try { const q = new URLSearchParams(location.search).get('lang'); if (q && LANGS[q]) { localStorage.setItem(KEY, q); return q; } } catch (e) {}
    try { const s = localStorage.getItem(KEY); if (s && LANGS[s]) return s; } catch (e) {}
    for (const l of (navigator.languages || [navigator.language || ''])) { const c = String(l).slice(0, 2).toLowerCase(); if (LANGS[c]) return c; }
    return 'fr';
  }
  const lang = pick(), locale = LANGS[lang].locale;
  /** Dictionnaire : "texte français" → [anglais, espagnol] */
  const DICT = __DICT__;
  const col = lang === 'en' ? 0 : lang === 'es' ? 1 : -1;
  const map = new Map();
  if (col >= 0) for (const k in DICT) { const v = DICT[k][col]; if (v) map.set(k, v); }

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const UNESC = { '&amp;': '&', '&#39;': "'", '&quot;': '"', '&lt;': '<', '&gt;': '>' };
  const esc = s => String(s).replace(/[&<>"']/g, c => ESC[c]);
  const fill = (s, args) => args.length ? s.replace(/\{(\d+)\}/g, (m, i) => +i < args.length ? String(d(args[+i])) : m) : s;

  /** Texte de l'interface (clé = texte français). */
  function t(key, ...args) { return fill(col < 0 ? key : (map.has(key) ? map.get(key) : key), args); }

  /* ---------- modèles « {0} » pour les valeurs composées (journal, données de démo) ---------- */
  let pats = null;
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function patterns() {
    if (pats) return pats;
    pats = [];
    for (const [k, v] of map) {
      if (!/\{\d+\}/.test(k)) continue;
      const lit = k.replace(/\{\d+\}/g, '');
      if ((lit.match(/[A-Za-zÀ-ÿ]/g) || []).length < 4 || /</.test(k) || /\}\{/.test(k)) continue; // {0}{1} collés : ambigu
      const order = [];
      const re = new RegExp('^' + k.split(/(\{\d+\})/).map(p => { const m = p.match(/^\{(\d+)\}$/); if (m) { order.push(+m[1]); return '(.+?)'; } return reEsc(p); }).join('') + '$');
      pats.push({ re, order, v, len: lit.length });
    }
    pats.sort((a, b) => b.len - a.len);
    return pats;
  }
  const SEPS = [' · ', ' — ', ' → ', ' / '];
  const cache = new Map();
  /** Valeur de données affichée : traduite si connue, sinon inchangée. */
  function d(v) {
    if (col < 0 || typeof v !== 'string' || v.length < 2 || v.length > 400 || v.indexOf('<') >= 0) return v;
    let r = map.get(v); if (r !== undefined) return r;
    if (cache.has(v)) return cache.get(v);
    r = look(v);
    if (cache.size > 20000) cache.clear();
    cache.set(v, r);
    return r;
  }
  function look(v) {
    if (!/[A-Za-zÀ-ÿ]{2}/.test(v)) return v;
    const tr = v.trim();
    if (tr !== v) { const x = d(tr); return x !== tr ? v.replace(tr, () => x) : v; }
    if (/&(amp|#39|quot|lt|gt);/.test(v)) { const u = v.replace(/&(amp|#39|quot|lt|gt);/g, m => UNESC[m]); const x = d(u); return x !== u ? esc(x) : v; }
    const c0 = v[0];
    if (c0 !== c0.toUpperCase()) { const cap = c0.toUpperCase() + v.slice(1); const x = map.get(cap); if (x !== undefined) return x[0].toLowerCase() + x.slice(1); }
    for (const p of patterns()) { const m = v.match(p.re); if (m) { const vals = []; p.order.forEach((n, i) => { vals[n] = m[i + 1]; }); return fill(p.v, vals); } }
    for (const sep of SEPS) if (v.indexOf(sep) > 0) { const parts = v.split(sep); const out = parts.map(p => d(p)); if (out.some((p, i) => p !== parts[i])) return out.join(sep); }
    return v;
  }

  /** Traduit le HTML statique (texte + title / placeholder / aria-label). */
  function dom(root) {
    if (col < 0 || !root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentNode && /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(n => { const v = n.nodeValue, s = v.replace(/\s+/g, ' ').trim(); if (!s || !/[A-Za-zÀ-ÿ]{2}/.test(s)) return; const x = d(s); if (x !== s) n.nodeValue = v.replace(/\S[\s\S]*\S|\S/, () => x); });
    root.querySelectorAll('[title],[placeholder],[aria-label]').forEach(el => ['title', 'placeholder', 'aria-label'].forEach(a => { const v = el.getAttribute(a); if (v) { const x = d(v); if (x !== v) el.setAttribute(a, x); } }));
  }

  function set(l) {
    if (!LANGS[l] || l === lang) return;
    try { localStorage.setItem(KEY, l); } catch (e) {}
    const u = new URL(location.href);
    if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); location.replace(u.toString()); } else location.reload();
  }

  window.I18N = { lang, locale, LANGS, t, d, dom, set };

  /* ---------- application à la page ---------- */
  document.documentElement.lang = locale;
  document.title = d(document.title);
  if (col >= 0) {
    // textes dessinés dans les textures 3D (enseignes, panneaux de l'atelier)
    const P = CanvasRenderingContext2D.prototype;
    ['fillText', 'strokeText', 'measureText'].forEach(f => { const o = P[f]; P[f] = function (s, ...a) { return o.call(this, typeof s === 'string' ? d(s) : s, ...a); }; });
    dom(document.body);
  }
  const sw = document.getElementById('lang');
  if (sw) {
    sw.querySelectorAll('button[data-lang]').forEach(b => { b.classList.toggle('on', b.dataset.lang === lang); b.setAttribute('aria-pressed', b.dataset.lang === lang); b.title = LANGS[b.dataset.lang].name; });
    sw.addEventListener('click', e => { const b = e.target.closest('button[data-lang]'); if (b) set(b.dataset.lang); });
  }
})();
