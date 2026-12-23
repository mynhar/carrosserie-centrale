// Codemod i18n : enveloppe les textes affichés avec I18N.t() / I18N.d().
// Usage : node codemod.js in.html out.html report.json
const fs = require('fs');
const acorn = require('acorn');
const [, , IN, OUT, REPORT] = process.argv;
const html = fs.readFileSync(IN, 'utf8');

const report = { keys: new Map(), concat: [], htmlLit: [], skipped: [] };
const addKey = (k, where) => { if (!report.keys.has(k)) report.keys.set(k, where); };

/* ---------- heuristiques ---------- */
const LET = /[A-Za-zÀ-ÖØ-öø-ÿŒœ]/;
const UNITS = /^(CHF|km|h|min|L|ml|kg|px|x|×|%|°C|AM|PM|OK|SMS|QR|TWINT|PDF|CSV|JSON|ADAS|LED|SUVA|CFC|IBAN|IDE|VD|GE|FR|NE|VS|BE|ZH)$/;
/** texte « affichable » dans un contexte HTML (indulgent) */
const runHasText = s => { const t = s.replace(/\{\d+\}/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').trim(); return /[A-Za-zÀ-ÖØ-öø-ÿŒœ]{2,}/.test(t) && !UNITS.test(t); };
/** littéral « français » hors HTML (strict) */
const isFrench = s0 => {
  const s = String(s0).replace(/<[^>]*>/g, ' ');
  if (!/[A-Za-zÀ-ÖØ-öø-ÿŒœ]{2,}/.test(s)) return false;
  if (/[@]|https?:|mailto:|^[#.\[]|\bpx\b|rgba?\(|;charset|^[a-z]+\/[a-z]|[{};]\s*$|^\s*[\w-]+:\s*[\w#]/.test(s)) return false;
  const t = s.trim();
  if (UNITS.test(t)) return false;
  if (/[À-ÖØ-öø-ÿŒœ’]/.test(s)) return true;                 // accents / apostrophe typographique
  if (/[A-Za-z]{2,}[\s,.:;!?]+[A-Za-z]{2,}/.test(s)) return true; // au moins deux mots
  if (/^[A-Z][a-z]{2,}/.test(t)) return true;                  // mot capitalisé
  return false;
};
const hasTag = s => /<\/?[a-zA-Z][\w-]*(\s|>|\/|$)/.test(s);

/* ---------- blocs <script> ---------- */
const blocks = [];
{ const re = /<script( type="module")?>([\s\S]*?)<\/script>/g; let m;
  while ((m = re.exec(html))) { const start = m.index + m[0].indexOf('>') + 1; blocks.push({ module: !!m[1], start, end: start + m[2].length, code: m[2], line: html.slice(0, start).split('\n').length }); } }

const HTMLFN = /^(icon|P|plate|chip|av|avs|cav|ins|insChip|status|stage|roLink|vehCell|custCell|empCell|mapBtn|pbar|prog|stars|logo|carPic|kpi|empty|seg|tabs|head|crumb)$/;
const calleeName = c => c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : '';
const isI18nCall = n => n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.name === 'I18N';
const COMPARE = new Set(['===', '!==', '==', '!=', 'in', 'instanceof', '<', '>', '<=', '>=']);

function processBlock(b) {
  const code = b.code;
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: b.module ? 'module' : 'script', locations: true });
  // parents
  const parent = new Map();
  (function link(n, p) { if (!n || typeof n.type !== 'string') return; parent.set(n, p); for (const k in n) { if (k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && link(c, n)); else if (v && typeof v.type === 'string') link(v, n); } })(ast, null);
  // zones exclues : function seed() (données canoniques)
  const excluded = [];
  (function find(n) { if (!n || typeof n.type !== 'string') return; if (n.type === 'FunctionDeclaration' && n.id && n.id.name === 'seed') { excluded.push([n.start, n.end]); return; } for (const k in n) { if (k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(find); else if (v && typeof v.type === 'string') find(v); } })(ast);
  const inExcluded = n => excluded.some(([a, z]) => n.start >= a && n.end <= z);
  const where = n => `L${b.line + n.loc.start.line - 1}`;
  const src = n => code.slice(n.start, n.end);
  const children = n => { const out = []; for (const k in n) { if (k === 'loc' || k === 'type') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && out.push(c)); else if (v && typeof v.type === 'string') out.push(v); } return out.sort((a, c) => a.start - c.start); };
  /** reconstruit le source de n en remplaçant les enfants par fn(enfant) */
  const splice = (n, fn) => { let s = '', pos = n.start; for (const c of children(n)) { if (c.start < pos) continue; s += code.slice(pos, c.start) + fn(c); pos = c.end; } return s + code.slice(pos, n.end); };

  /* ---------- chaîne de concaténation ---------- */
  const isStrLit = n => n.type === 'Literal' && typeof n.value === 'string';
  const stringy = n => isStrLit(n) || n.type === 'TemplateLiteral' || (n.type === 'BinaryExpression' && n.operator === '+' && (stringy(n.left) || stringy(n.right)));
  const flatten = n => (n.type === 'BinaryExpression' && n.operator === '+' && stringy(n)) ? (stringy(n.left) ? flatten(n.left) : [n.left]).concat(stringy(n.left) ? flatten(n.right) : (stringy(n.right) ? flatten(n.right) : [n.right])) : [n];
  const chainHasFrench = parts => parts.some(p => (isStrLit(p) && (isFrench(p.value) || (hasTag(p.value) && runHasText(p.value)))));
  const inLogicPosition = n => {
    let c = n, p = parent.get(c);
    while (p && (p.type === 'ConditionalExpression' && p.test !== c || p.type === 'LogicalExpression' || p.type === 'SequenceExpression' && false)) { c = p; p = parent.get(c); }
    if (!p) return false;
    if (p.type === 'BinaryExpression' && COMPARE.has(p.operator)) return true;
    if (p.type === 'SwitchCase') return true;
    if (p.type === 'Property' && p.key === c) return true;
    if (p.type === 'MemberExpression' && p.computed && p.property === c) return true;
    if (p.type === 'AssignmentExpression' && p.right === c && p.left.type === 'MemberExpression' && /^(className|id|href|src|cssText|font|fillStyle|key)$/.test(p.left.property.name || '')) return true;
    if (p.type === 'CallExpression' && p.callee.type === 'MemberExpression' && /^(add|remove|toggle|contains|createElement|getElementById|setProperty)$/.test(p.callee.property.name || '')) return true;
    if (p.type === 'ArrayExpression') { const gp = parent.get(p); if (gp && gp.type === 'MemberExpression' && gp.object === p && gp.property && gp.property.name === 'includes') return true; }
    if (p.type === 'CallExpression' && p.callee.type === 'MemberExpression' && ['includes', 'indexOf', 'startsWith', 'endsWith', 'test', 'querySelector', 'querySelectorAll', 'closest', 'getItem', 'setItem', 'removeItem', 'replace', 'split', 'match'].includes(p.callee.property.name)) return true;
    return false;
  };

  /** segments d'un template (cooked) ou d'une chaîne convertie */
  const tplSegs = n => { const segs = []; n.quasis.forEach((q, i) => { segs.push({ t: 'txt', s: q.value.cooked }); if (i < n.expressions.length) segs.push({ t: 'expr', n: n.expressions[i] }); }); return segs; };
  const chainSegs = parts => parts.map(p => isStrLit(p) ? { t: 'txt', s: p.value } : p.type === 'TemplateLiteral' ? null : { t: 'expr', n: p }).flatMap((x, i) => x ? [x] : tplSegs(parts[i]));
  const escRaw = s => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');

  const isHtmlProducer = n => {
    if (n.type === 'CallExpression') return HTMLFN.test(calleeName(n.callee)) || (calleeName(n.callee) === 'join');
    if (n.type === 'TemplateLiteral') return n.quasis.some(q => hasTag(q.value.cooked || ''));
    if (n.type === 'ConditionalExpression') return isHtmlProducer(n.consequent) || isHtmlProducer(n.alternate);
    if (n.type === 'LogicalExpression') return isHtmlProducer(n.right);
    if (isStrLit(n)) return hasTag(n.value);
    return false;
  };

  /* ---------- expression affichée (texte HTML / attribut d'affichage) ---------- */
  function genDisplay(n) {
    if (isStrLit(n)) {
      if (hasTag(n.value)) return genSegs(chainSegs([n]), n, true) || src(n);
      if (runHasText(n.value) && isFrench(n.value)) { addKey(n.value, where(n)); return `I18N.t(${JSON.stringify(n.value)})`; }
      return src(n);
    }
    if (n.type === 'Literal') return src(n);
    if (n.type === 'TemplateLiteral') return genTemplate(n);
    if (isI18nCall(n)) return src(n);
    if (n.type === 'ConditionalExpression') return splice(n, c => c === n.test ? gen(c) : genDisplay(c));
    if (n.type === 'LogicalExpression') return splice(n, c => (n.operator === '&&' && c === n.left) ? gen(c) : genDisplay(c));
    if (n.type === 'BinaryExpression' && n.operator === '+' && stringy(n)) {
      const parts = flatten(n);
      if (chainHasFrench(parts)) { report.concat.push([where(n), src(n).slice(0, 140)]); const r = genSegs(chainSegs(parts), n, parts.some(p => isStrLit(p) && hasTag(p.value))); if (r) return r; }
      return `I18N.d(${gen(n)})`;
    }
    if (isHtmlProducer(n)) return gen(n);
    if (n.type === 'ArrowFunctionExpression' || n.type === 'FunctionExpression' || n.type === 'ObjectExpression' || n.type === 'ArrayExpression') return gen(n);
    return `I18N.d(${gen(n)})`;
  }
  const wrapTpl = s => s; // genSegs renvoie déjà une expression

  /** Génère une expression (template littéral) à partir de segments texte/expr.
   *  markup=true : analyse HTML (texte vs balises/attributs) ; sinon tout le template est un « run ». */
  function genSegs(segs, node, markup) {
    // état HTML
    let out = '`', st = 'TEXT', quote = '', attr = '', tagBuf = '', rawTag = false;
    let run = [];           // items du run courant : {t:'txt', s} | {t:'expr', n}
    let runCtx = 'text';    // 'text' | 'attr'
    let changed = false;
    const DISPLAY_ATTR = /^(title|placeholder|aria-label|alt|data-tip|data-title)$/i;
    const flushRun = () => {
      if (!run.length) return;
      // fusion des textes
      const items = []; run.forEach(it => { if (it.t === 'txt' && items.length && items[items.length - 1].t === 'txt') items[items.length - 1].s += it.s; else items.push({ ...it }); });
      // rognage : espaces, balises inline et expressions productrices d'HTML en tête / queue
      const head = [], tail = [];
      const trimEdge = (arr, fromStart) => {
        const acc = [];
        while (arr.length) {
          const it = fromStart ? arr[0] : arr[arr.length - 1];
          if (it.t === 'expr') { if (isHtmlProducer(it.n) || !markup && false) { acc.push(it); fromStart ? arr.shift() : arr.pop(); continue; } break; }
          // texte : rogner espaces + balises inline en bord
          let s = it.s, cut = '';
          if (fromStart) { const m = s.match(/^(\s|<\/?(?:b|strong|em|i|u|br)\s*\/?>)+/); if (m) { cut = m[0]; s = s.slice(cut.length); } }
          else { const m = s.match(/(\s|<\/?(?:b|strong|em|i|u|br)\s*\/?>)+$/); if (m) { cut = m[0]; s = s.slice(0, s.length - cut.length); } }
          if (cut) acc.push({ t: 'txt', s: cut });
          if (s) { it.s = s; break; } else { fromStart ? arr.shift() : arr.pop(); }
        }
        return fromStart ? acc : acc.reverse();
      };
      const mid = items.slice();
      head.push(...trimEdge(mid, true)); tail.push(...trimEdge(mid, false));
      const emitPlain = it => it.t === 'txt' ? escRaw(it.s) : '${' + (runCtx === 'skip' ? gen(it.n) : genDisplay(it.n)) + '}';
      let key = '', args = [];
      mid.forEach(it => { if (it.t === 'txt') { if (/\{\d+\}/.test(it.s)) throw new Error('literal {n} in text at ' + where(node)); key += it.s; } else { key += '{' + args.length + '}'; args.push(it.n); } });
      if (mid.length && runHasText(key) && (markup || mid.some(it => it.t === 'txt' && isFrench(it.s)))) {
        addKey(key, where(node));
        out += head.map(emitPlain).join('') + '${I18N.t(' + JSON.stringify(key) + args.map(a => ', ' + gen(a)).join('') + ')}' + tail.map(emitPlain).join('');
        changed = true;
      } else {
        const all = head.concat(mid, tail);
        if (markup && all.some(it => it.t === 'expr')) changed = true;
        out += all.map(it => it.t === 'txt' ? escRaw(it.s) : '${' + (markup ? genDisplay(it.n) : gen(it.n)) + '}').join('');
      }
      run = [];
    };
    const INLINE = /^<\/?(?:b|strong|em|i|u|br)\s*\/?>/;
    if (!markup) {
      // tout est un run de texte
      runCtx = 'text';
      for (const sg of segs) run.push(sg.t === 'txt' ? { t: 'txt', s: sg.s } : sg);
      flushRun();
      return changed ? out + '`' : null;
    }
    for (let si = 0; si < segs.length; si++) {
      const sg = segs[si];
      if (sg.t === 'expr') {
        if (st === 'TEXT') { run.push(sg); }
        else if (st === 'ATTRV' && DISPLAY_ATTR.test(attr)) { run.push(sg); }
        else out += '${' + gen(sg.n) + '}';
        continue;
      }
      const s = sg.s;
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (st === 'TEXT') {
          if (ch === '<') {
            const rest = s.slice(i);
            const im = rest.match(INLINE);
            if (im) { run.push({ t: 'txt', s: im[0] }); i += im[0].length - 1; continue; }
            if (/^<(\/?[a-zA-Z!]|$)/.test(rest) && !(rest.length === 1 && si === segs.length - 1)) {
              flushRun();
              if (rest.startsWith('<!--')) { st = 'COMMENT'; out += '<!--'; i += 3; continue; }
              st = 'TAG'; tagBuf = ''; out += '<'; continue;
            }
          }
          run.push({ t: 'txt', s: ch });
        } else if (st === 'TAG') {
          out += escRaw(ch);
          if (ch === '>') { const tn = (tagBuf.match(/^\s*([a-zA-Z][\w-]*)/) || [])[1] || ''; st = /^(style|script)$/i.test(tn) ? 'RAW' : 'TEXT'; rawTag = tn.toLowerCase(); attr = ''; continue; }
          if (ch === '"' || ch === "'") { const m = tagBuf.match(/([\w:-]+)\s*=\s*$/); attr = m ? m[1] : ''; quote = ch; st = 'ATTRV'; tagBuf += ch; continue; }
          tagBuf += ch;
        } else if (st === 'ATTRV') {
          if (ch === quote) {
            if (DISPLAY_ATTR.test(attr)) { runCtx = 'text'; flushRun(); }
            out += escRaw(ch); st = 'TAG'; tagBuf += ch; attr = ''; continue;
          }
          if (DISPLAY_ATTR.test(attr)) run.push({ t: 'txt', s: ch }); else out += escRaw(ch);
          tagBuf += ch;
        } else if (st === 'RAW') {
          out += escRaw(ch);
          if (s.slice(i + 1, i + 3 + rawTag.length).toLowerCase() === '/' + rawTag + '>' && ch === '<') { st = 'TAG'; tagBuf = ''; }
        } else if (st === 'COMMENT') {
          out += escRaw(ch);
          if (ch === '>' && s.slice(i - 2, i) === '--') st = 'TEXT';
        }
      }
    }
    flushRun();
    return changed ? out + '`' : null;
  }

  function genTemplate(n) {
    const segs = tplSegs(n);
    if (n.quasis.some(q => q.value.cooked == null)) return splice(n, gen);
    const markup = n.quasis.some(q => hasTag(q.value.cooked));
    const r = genSegs(segs, n, markup);
    return r == null ? splice(n, gen) : r;
  }

  /* ---------- parcours générique ---------- */
  function gen(n) {
    if (inExcluded(n)) return src(n);
    switch (n.type) {
      case 'TemplateLiteral': {
        const p = parent.get(n);
        if (p && p.type === 'TaggedTemplateExpression') return splice(n, gen);
        if (inLogicPosition(n)) return splice(n, gen);
        return genTemplate(n);
      }
      case 'Literal': {
        if (!isStrLit(n)) return src(n);
        const p = parent.get(n);
        if (!p || (p.type === 'Property' && p.key === n) || p.type === 'ImportDeclaration' || p.type === 'ExportNamedDeclaration' || (p.type === 'ExpressionStatement' && p.directive)) return src(n);
        if (hasTag(n.value) && runHasText(n.value.replace(/<[^>]*>/g, ' ')) && /<\/?[a-z][\w-]*[^>]*>[^<]*[A-Za-zÀ-ÿ]{2,}/i.test(n.value) && !inLogicPosition(n)) {
          const r = genSegs(chainSegs([n]), n, true);
          if (r) { report.htmlLit.push([where(n), n.value.slice(0, 120)]); return r; }
        }
        return src(n);
      }
      case 'BinaryExpression': {
        if (n.operator === '+' && stringy(n)) {
          const p = parent.get(n);
          const isTop = !(p && p.type === 'BinaryExpression' && p.operator === '+' && stringy(p));
          const parts = flatten(n);
          if (isTop && chainHasFrench(parts) && !inLogicPosition(n)) {
            report.concat.push([where(n), src(n).slice(0, 140)]);
            const markup = parts.some(p2 => isStrLit(p2) && hasTag(p2.value));
            const r = genSegs(chainSegs(parts), n, markup);
            if (r) return r;
          }
        }
        return splice(n, gen);
      }
      default:
        return splice(n, gen);
    }
  }
  return gen(ast);
}

let outHtml = '', pos = 0;
for (const b of blocks) {
  let ncode;
  try { ncode = b.code.trim() === 'APP.boot();' ? b.code : processBlock(b); }
  catch (e) { console.error('block @' + b.line, e.stack); process.exit(1); }
  // validation syntaxique
  try { acorn.parse(ncode, { ecmaVersion: 'latest', sourceType: b.module ? 'module' : 'script' }); }
  catch (e) { console.error('OUTPUT PARSE ERROR block @' + b.line, e.message, JSON.stringify(ncode.slice(Math.max(0, e.pos - 200), e.pos + 100))); process.exit(1); }
  outHtml += html.slice(pos, b.start) + ncode; pos = b.end;
}
outHtml += html.slice(pos);
fs.writeFileSync(OUT, outHtml);
fs.writeFileSync(REPORT, JSON.stringify({ keys: [...report.keys.entries()], concat: report.concat, htmlLit: report.htmlLit }, null, 1));
console.log('keys:', report.keys.size, 'concat:', report.concat.length, 'htmlLit:', report.htmlLit.length, 'size:', html.length, '->', outHtml.length);
