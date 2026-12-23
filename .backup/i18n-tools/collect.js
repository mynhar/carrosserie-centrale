// Collecte des chaînes à traduire : clés T (report.json) + littéraux français (pour I18N.d) + HTML statique
const fs = require('fs');
const acorn = require('acorn');
const walk = require('acorn-walk');
const [, , IN, REPORT, OUT] = process.argv;
const html = fs.readFileSync(IN, 'utf8');
const rep = JSON.parse(fs.readFileSync(REPORT, 'utf8'));

const isFrench = s0 => {
  const s = String(s0).replace(/<[^>]*>/g, ' ');
  if (!/[A-Za-zÀ-ÖØ-öø-ÿŒœ]{2,}/.test(s)) return false;
  if (/[@]|https?:|mailto:|^[#.\[]|\bpx\b|rgba?\(|;charset|^[a-z]+\/[a-z]|[{};]\s*$|^\s*[\w-]+:\s*[\w#]/.test(s)) return false;
  if (/^[\w-]+$/.test(s) && /^[a-z]/.test(s) && !/[À-ÿ]/.test(s)) return false; // identifiants
  if (/[À-ÖØ-öø-ÿŒœ’]/.test(s)) return true;
  if (/[A-Za-z]{2,}[\s,.:;!?]+[A-Za-z]{2,}/.test(s)) return true;
  if (/^[A-Z][a-z]{2,}/.test(s.trim())) return true;
  return false;
};

const keys = new Map(); // fr -> {src, where}
rep.keys.forEach(([k, w]) => keys.set(k, { src: 'T', where: w }));

const re = /<script( type="module")?>([\s\S]*?)<\/script>/g; let m;
while ((m = re.exec(html))) {
  const line0 = html.slice(0, m.index).split('\n').length;
  let ast; try { ast = acorn.parse(m[2], { ecmaVersion: 'latest', sourceType: m[1] ? 'module' : 'script', locations: true }); } catch (e) { continue; }
  walk.fullAncestor(ast, (n, st, anc) => {
    if (n.type !== 'Literal' || typeof n.value !== 'string') return;
    const p = anc[anc.length - 2];
    if (p && p.type === 'Property' && p.key === n) return;
    const v = n.value.trim();
    if (!v || /<[a-z]/i.test(v) || !isFrench(v)) return;
    if (v.length > 400) return;
    if (!keys.has(v)) keys.set(v, { src: 'L', where: 'L' + (line0 + n.loc.start.line - 1) });
  });
}
// HTML statique (hors scripts / styles)
const body = html.slice(html.indexOf('<body>'), html.indexOf('<script>', html.indexOf('<body>')));
const texts = body.replace(/<svg[\s\S]*?<\/svg>/g, ' ').split(/<[^>]+>/).map(s => s.replace(/\s+/g, ' ').trim()).filter(s => /[A-Za-zÀ-ÿ]{2,}/.test(s));
const attrs = [...body.matchAll(/(?:title|placeholder|aria-label)="([^"]+)"/g)].map(x => x[1]);
const title = html.match(/<title>([^<]+)<\/title>/)[1];
[...texts, ...attrs, title].forEach(v => { if (!keys.has(v)) keys.set(v, { src: 'H', where: 'html' }); });

const list = [...keys.entries()].map(([k, o], i) => ({ i, k, src: o.src, w: o.where }));
fs.writeFileSync(OUT, JSON.stringify(list, null, 0));
const by = s => list.filter(x => x.src === s);
console.log('T keys', by('T').length, 'literals', by('L').length, 'static html', by('H').length, 'total', list.length, 'chars', list.reduce((a, x) => a + x.k.length, 0));
