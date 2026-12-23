// Fusionne tr/*.json (id → [en, es]) avec keys.json → dict.json (fr → [en, es]) et valide.
const fs = require('fs'), path = require('path');
const keys = JSON.parse(fs.readFileSync(path.join(__dirname, 'keys.json'), 'utf8'));
const dir = path.join(__dirname, 'tr');
const dict = {}, problems = [];
let seen = new Set();
const ph = s => (s.match(/\{\d+\}/g) || []).sort();
const tags = s => (s.match(/<\/?[a-z][^>]*>/gi) || []).map(t => t.replace(/\s+/g, ' ')).sort();
const attrs = s => (s.match(/[\w-]+="/g) || []).sort().join(',');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
  const tr = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  for (const id in tr) {
    const k = keys[+id]; if (!k) { problems.push(`${f} #${id}: unknown id`); continue; }
    if (seen.has(id)) problems.push(`${f} #${id}: duplicate`); seen.add(id);
    const v = tr[id]; if (!Array.isArray(v) || v.length !== 2) { problems.push(`${f} #${id}: bad shape`); continue; }
    v.forEach((x, li) => {
      const L = ['en', 'es'][li];
      if (typeof x !== 'string' || !x) { problems.push(`${f} #${id} ${L}: empty`); return; }
      const pk = ph(k.k), px = ph(x);
      const extra = px.filter(p => !pk.includes(p)), missing = [...new Set(pk)].filter(p => !px.includes(p));
      if (extra.length) problems.push(`${f} #${id} ${L}: extra placeholder ${extra} | ${k.k} => ${x}`);
      if (missing.length) problems.push(`~ ${f} #${id} ${L}: missing ${missing} | ${k.k} => ${x}`);
      if (tags(k.k).join() !== tags(x).join()) problems.push(`${f} #${id} ${L}: tags differ | ${k.k} => ${x}`);
      if (attrs(k.k) !== attrs(x)) problems.push(`${f} #${id} ${L}: attrs differ`);
      const r = x.length / Math.max(1, k.k.length);
      if (k.k.length > 12 && (r < 0.45 || r > 2.2)) problems.push(`~ ${f} #${id} ${L}: length ratio ${r.toFixed(2)} | ${k.k} => ${x}`);
    });
    dict[k.k] = v;
  }
}
// clés ajoutées à la main (clé française → [en, es]), hors keys.json
const extraPath = path.join(__dirname, 'extra.json');
if (fs.existsSync(extraPath)) {
  const ex = JSON.parse(fs.readFileSync(extraPath, 'utf8'));
  for (const fr in ex) {
    const v = ex[fr];
    if (!Array.isArray(v) || v.length !== 2 || !v[0] || !v[1]) { problems.push(`extra ${fr}: bad shape`); continue; }
    v.forEach((x, li) => { const pk = ph(fr), px = ph(x); if (px.some(p => !pk.includes(p))) problems.push(`extra ${fr} ${['en','es'][li]}: extra placeholder`); });
    if (dict[fr]) problems.push(`~ extra ${fr}: overrides keys.json translation`);
    dict[fr] = v;
  }
}
fs.writeFileSync(path.join(__dirname, 'dict.json'), JSON.stringify(dict, null, 0));
const hard = problems.filter(p => !p.startsWith('~')), soft = problems.filter(p => p.startsWith('~'));
console.log(`translated ${Object.keys(dict).length}/${keys.length} · errors ${hard.length} · warnings ${soft.length}`);
hard.forEach(p => console.log('ERR', p.slice(0, 260)));
if (process.argv.includes('-w')) soft.forEach(p => console.log('WARN', p.slice(0, 260)));
