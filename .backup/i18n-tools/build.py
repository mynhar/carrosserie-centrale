#!/usr/bin/env python3
"""Construit index.html internationalisé à partir de l'original français.
usage: build.py ORIGINAL OUT [dict.json]"""
import json, re, subprocess, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
orig, out = sys.argv[1], sys.argv[2]
dict_path = sys.argv[3] if len(sys.argv) > 3 else None

stage1 = os.path.join(HERE, 'stage1.html')
subprocess.run(['node', os.path.join(HERE, 'codemod.js'), orig, stage1, os.path.join(HERE, 'report.json')], check=True)
s = open(stage1, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, f'{n} occurrence(s) instead of {count}: {old[:90]!r}'
    s = s.replace(old, new)

# ---------- textes posés directement dans le DOM ----------
rep("const ph = () => { inp.placeholder = mode === 'bo' ? 'Rechercher plaque, client, n° OR, devis, sinistre, facture…' : 'Plaque, client, n° OR, sinistre…'; };",
    "const ph = () => { inp.placeholder = I18N.d(mode === 'bo' ? 'Rechercher plaque, client, n° OR, devis, sinistre, facture…' : 'Plaque, client, n° OR, sinistre…'); };")
rep("if (em) em.textContent = m || ''; });", "if (em) em.textContent = I18N.d(m || ''); });")
rep(".textContent = q.lines.length + ' ligne' + (q.lines.length > 1 ? 's' : '');",
    ".textContent = I18N.t('{0} ligne{1}', q.lines.length, q.lines.length > 1 ? 's' : '');")
# ---------- valeurs de données composées hors gabarit ----------
rep(": 'le ' + fmtD(dOf(q.sentAt))", ": I18N.t('le {0}', fmtD(dOf(q.sentAt)))")
rep("I18N.d('pour ' + esc(BO.dt(r.dueAt)))", "I18N.t('pour {0}', esc(BO.dt(r.dueAt)))")
rep("a.status === 'Fait' ? ' · fait' :", "a.status === 'Fait' ? I18N.t(' · fait') :")
rep("p.qty + ' ' + p.unit", "p.qty + ' ' + I18N.d(p.unit)", 2)
rep("c.type + ' ouverte'", "I18N.t('{0} ouverte', c.type)")
rep("e.name + ' – ' + e.title", "e.name + ' – ' + I18N.d(e.title)")
rep("return (dd === 0 ? 'Auj.' : dd === 1 ? 'Demain' : dd === -1 ? 'Hier' : U.fmtDate(d)) + (t ? ' ' + t : '');",
    "return I18N.d(dd === 0 ? 'Auj.' : dd === 1 ? 'Demain' : dd === -1 ? 'Hier' : U.fmtDate(d)) + (t ? ' ' + t : '');")
rep("I18N.d(esc(l.piece.slice(0, 18)))", "esc(I18N.d(l.piece).slice(0, 18))")
rep("CX.slotLabel(s) + (s !== r.slot && !CX.slotFree(s) ? ' (occupé)' : '')",
    "I18N.d(CX.slotLabel(s)) + (s !== r.slot && !CX.slotFree(s) ? I18N.t(' (occupé)') : '')")
rep("l.qty + '× ' + l.label", "l.qty + '× ' + I18N.d(l.label)", 2)
rep("c.name + (c.type === 'entreprise' ? ' (entreprise)' : '')", "c.name + (c.type === 'entreprise' ? I18N.t(' (entreprise)') : '')")
rep("I18N.d(BO.roLink(r) + ' · ' + esc(CX.STAGES[r.stage].s))", "BO.roLink(r) + ' · ' + I18N.d(esc(CX.STAGES[r.stage].s))")
# carte 3D : dates relatives (« Aujourd'hui », « Demain »…)
rep('os=t=>t===0?"Aujourd\'hui":t===1?"Demain":t===-1?"Hier":fe(t,!1)',
    'os=t=>t===0?I18N.t("Aujourd\'hui"):t===1?I18N.t("Demain"):t===-1?I18N.t("Hier"):fe(t,!1)')
rep('.replace("Aujourd\'hui","")', '.replace(I18N.t("Aujourd\'hui"),"")')
rep('I18N.d("fin "+os(t.due[0]).toLowerCase()+" "+t.due[1])', 'I18N.t("fin {0}",os(t.due[0]).toLowerCase()+" "+t.due[1])')
# littéraux français affectés à textContent
s, n = re.subn(r"\.textContent = ('(?:[^'\\]|\\.)*[A-Za-zÀ-ÿ]{3,}(?:[^'\\]|\\.)*')", r".textContent = I18N.d(\1)", s)
print('textContent literals wrapped:', n)
# carte 3D (minifiée) : titre de zone et sous-titre
rep('E("#zt").textContent=e.n,E("#zs").textContent=`${e.pct} % \\xB7 ${e.sub}`',
    'E("#zt").textContent=I18N.d(e.n),E("#zs").textContent=`${e.pct} % \\xB7 ${I18N.d(e.sub)}`')

# ---------- formats de date / nombre selon la langue ----------
s, n1 = re.subn(r"toLocale(Date|Time)?String\('fr-CH'", r"toLocale\1String(I18N.locale", s)
s, n2 = re.subn(r'toLocale(Date|Time)?String\("fr-CH"', r"toLocale\1String(I18N.locale", s)
print('locale calls switched:', n1, n2)

# ---------- sélecteur de langue (barre du haut) ----------
rep('<button class="bell" id="bell">',
    '<div class="lang" id="lang" role="group" aria-label="Langue"><button data-lang="fr">FR</button><button data-lang="en">EN</button><button data-lang="es">ES</button></div>\n  <button class="bell" id="bell">')
rep('.bell b.bump{transform:scale(1.3)}',
    '.bell b.bump{transform:scale(1.3)}\n'
    '.lang{display:flex;gap:2px;padding:3px;border-radius:10px;background:#f1f3f5;border:1px solid var(--line2);flex:none}\n'
    '.lang button{height:26px;min-width:30px;padding:0 6px;border-radius:7px;font-size:11px;font-weight:800;letter-spacing:.04em;color:var(--ink3)}\n'
    '.lang button:hover{color:var(--ink)}\n'
    '.lang button.on{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(16,18,24,.1),0 0 0 1px var(--line2)}\n'
    '.top .search{flex-shrink:1;min-width:180px}')

# ---------- bloc I18N (avant le socle de données CX) ----------
d = {}
if dict_path and os.path.exists(dict_path):
    d = json.load(open(dict_path, encoding='utf-8'))
dict_js = '{\n' + ',\n'.join('    ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) for k, v in d.items()) + '\n  }'
core = open(os.path.join(HERE, 'i18n-core.js'), encoding='utf-8').read().replace('__DICT__', dict_js)
anchor = '<script>\n/* ==========================================================================\n   CARROSSERIE CENTRALE SA — socle de données partagé'
rep(anchor, '<script>\n' + core + '</script>\n' + anchor)

open(out, 'w', encoding='utf-8').write(s)
print('written', out, len(s), 'chars, dict entries:', len(d))
