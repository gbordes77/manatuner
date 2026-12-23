// Builds index.html, RAPPORT.md and terrains.csv from one set of numbers. Usage: node build.mjs <data folder> <output folder>
import { writeFileSync } from 'node:fs'
import { load, rank, LEVELS, LEADS, LOTS, DONT } from './content.mjs'
const [data, out] = process.argv.slice(2)
const d = load(data), errs = rank(d), { paper, total: T } = d, N = paper.length
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
// French spacing: no line break before « : ; ? ! % » or inside a number.
const ty = (s) => s.replace(/« /g, '«\u00a0').replace(/ (»|%|:|;|\?|!)/g, '\u00a0$1').replace(/(\d) (\d{3})\b/g, '$1\u00a0$2')
const nf = (n) => String(n).replace(/(\d)(\d{3})$/, '$1 $2')
const fr = (n, k = 1) => Number(n).toFixed(k).replace('.', ',')
const signed = (n, k = 1) => (n > 0 ? '+' : n < 0 ? '−' : '') + fr(Math.abs(n), k)
const front = (n) => n.split(' // ')[0]
const sf = (n) => `https://scryfall.com/search?q=${encodeURIComponent(`!"${front(n)}"`)}`
const gh = ([f, l]) => `https://github.com/gbordes77/manatuner/blob/38700ec/${f}#L${l}`
const ORDER = ['juste', 'annonce', 'cache', 'faux']

// ---- sets and mechanics
const sets = [...paper.reduce((m, r) => { const s = m.get(r.set) ?? { code: r.set, name: r.setName, date: r.released, rows: [] }; s.rows.push(r); if (r.released < s.date) s.date = r.released; return m.set(r.set, s) }, new Map()).values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.code < b.code ? -1 : 1))
const mechs = [...paper.reduce((m, r) => m.set(r.mechanic, [...(m.get(r.mechanic) ?? []), r]), new Map())].map(([name, rows]) => ({ name, rows: rows.sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9)), c: d.count(rows) })).sort((a, b) => b.c.faux - a.c.faux || b.rows.length - a.rows.length)
const eras = [[1993, 1999], [2000, 2007], [2008, 2014], [2015, 2019], [2020, 2023], [2024, 2026]].map(([a, b]) => { const rows = paper.filter((r) => +r.released.slice(0, 4) >= a && +r.released.slice(0, 4) <= b); return { label: `${a} à ${b}`, n: rows.length, c: d.count(rows) } })
const last = [['hob', 'The Hobbit', '14 août 2026'], ['fra', 'Reality Fracture', '2 octobre 2026'], ['trk', 'Star Trek', '13 novembre 2026']].map(([code, name, date]) => ({ code, name, date, rows: paper.filter((r) => r.set === code) })).map((s) => ({ ...s, c: d.count(s.rows) }))
const LAST = {
  hob: ['Les cinq doubles engagés simples.', 'Elven Passage et Hobbit Hole lus dégagés. The Lonely Mountain : « Equipment » pris pour un type de base.', 'Bushwhack au tour 1 : jusqu’à 97 % affiché. Sans Elfe à montrer, la vérité est 84 %.'],
  fra: ['Hall of Echoes, Hexhaven Dueling Arena et Roiling Canopy.', 'Les dix doubles qui demandent un planeswalker, Room of Refuge et Theorist’s Sanctum.', 'Des terrains annoncés dégagés dès le tour 2 alors qu’aucun planeswalker n’est en jeu : environ 2 points de trop.'],
  trk: ['Les dix planètes à deux couleurs et les cinq terrains « deux autres terrains ou plus ».', 'Les cinq « Anomaly » : la couleur vient d’un jeton créé pour quatre à six manas. Et Starfleet Academy.', 'Cinq couleurs offertes par un terrain incolore : jusqu’à 18,5 points de trop.'],
}
const FORMATS = [['standard', 'Standard'], ['pioneer', 'Pioneer'], ['modern', 'Modern'], ['pauper', 'Pauper'], ['legacy', 'Legacy']]
const mean = (ds, k) => ds.reduce((s, x) => s + x.rows.reduce((a, r) => a + Math.abs(r[k]) * r.q, 0) / x.rows.reduce((a, r) => a + r.q, 0), 0) / ds.length
const gains = [...FORMATS.map(([f, l]) => ({ l, v: ['gap', 'lot1', 'lot1.5'].map((k) => mean(d.lots.filter((x) => x.format === f), k)) })), ...d.edh.map((x) => ({ l: x.name.replace(/^(exemple|EDHREC|construit) : /, '').replace(/ — Superfriends.*| \(Midrange Combo\)/, ''), tag: x.name.startsWith('exemple') ? 'exemple du site' : x.name.startsWith('EDHREC') ? 'deck moyen EDHREC' : 'deck construit pour ce test', v: [x.now, x.lots['1'], x.lots['1.5']] }))]
const all = ['gap', 'lot1', 'lot1.5'].map((k) => mean(d.lots, k))
const off = (t, k = 'gap') => Math.round((100 * d.lots.filter((x) => x.rows.some((r) => Math.abs(r[k]) >= t)).length) / d.lots.length)
const legal = [['standard', 'Standard'], ['pioneer', 'Pioneer'], ['modern', 'Modern'], ['pauper', 'Pauper'], ['commander', 'Commander']].map(([f, l]) => { const x = paper.filter((r) => r.legal.includes(f)); return { l, n: x.length, c: d.count(x) } })
const apart = ['numérique', 'humoristique', 'à venir'].map((s) => { const x = d.rows.filter((r) => r.scope === s); return { s, n: x.length, c: d.count(x) } })

const ANSWER = [
  `Toutes les extensions sont reconnues : les ${nf(N)} terrains imprimés, de 1993 à Star Trek en novembre 2026, sont trouvés par leur nom.`,
  `Mais tous ne sont pas compris : ${T.juste} sont justes, ${T.annonce} approximatifs et annoncés, ${T.cache} approximatifs sans que le joueur le sache, et ${T.faux} sont faux.`,
  `C’est sérieux pour un vrai joueur : sur 60 listes de tournoi récentes, ${off(5)} % affichent au moins un sort décalé de 5 points ou plus. Le moteur de calcul, lui, est bon : ce sont les fiches des terrains qui le trompent.`,
]
const PUBLIC = [
  ['Un faux conseil en Standard', 'J’ai importé une liste du Challenge Standard du 22 décembre. Le site écrit « Blue needs the most help: 16 sources for a Karsten target of 18 ». Le deck en a 20 : les quatre Multiversal Passage sont oubliées.'],
  ['Huit terrains qui n’en sont pas', 'Avec 20 Island, 4 The One Ring et 4 Ojer Pakpatiq, le site annonce « 28 lands », un score de 96 % « Excellent » et Counterspell à 91 %. La vérité est 20 terrains et 82,4 %. Les deux cartes ont disparu de la liste des sorts.'],
]
const METHOD = [
  ['Inventaire', `Téléchargé une seule fois sur Scryfall le 23 décembre 2026 : 1 264 terrains. ${nf(N)} sont imprimés et sortis. À part : 25 cartes numériques, 9 humoristiques, 2 annoncées (Shimmering Citadel et Temple of Khonshu). 55 autres terrains de test ou de fête, absents de la recherche normale de Scryfall, ne sont pas étudiés. Chaque nom a été essayé en entier, recto, verso, sans accent et au format Arena, avec 43 noms alternatifs comme Kitezh, Sunken City. Seules trois impressions au numéro inhabituel échouent au format Arena.`],
  ['Référence séparée', 'J’ai écrit un lecteur de cartes qui n’utilise aucune ligne du projet. Il s’arrête s’il ne comprend pas une phrase. Il en reste une, sans effet, sur Gemstone Mine. Ses couleurs concordent avec celles de Scryfall partout, sauf 14 cartes expliquées une à une.'],
  ['Calcul séparé', 'J’ai aussi écrit un calculateur qui joue les terrains tour par tour. Il retrouve 82,42 % et 87,75 % pour Counterspell avec 20 Island. Il donne le même résultat que le mode exact du site sur 36 cas, et des valeurs calculables de tête sur 15 autres.'],
  ['Contrôle à la main', '92 terrains tirés au hasard, relus carte sous les yeux. Premier tirage de 52 : 2 erreurs dans mon classement, corrigées partout. Second tirage de 40 : aucune erreur. Le taux d’erreur restant est donc probablement sous 7 %. J’ai relu en plus les terrains accusés hors des grands cycles, ce qui m’a fait retirer deux accusations (Vesuva et Echoing Deeps).'],
  ['Listes réelles', '489 listes publiées par MTGO, du 17 au 23 décembre 2026, dans 16 tournois. 60 tirées au hasard ont été recalculées en entier, à 1,4 point près. Pour Commander : EDHREC, consulté le même jour. MTGGoldfish refuse les accès automatiques, je ne l’ai pas utilisé.'],
  ['Ce que veut dire « faux »', 'Une phrase de la carte est ignorée ou mal lue, et au moins un sort courant s’en trouve décalé d’un point ou plus, avec 4 exemplaires parmi 24 terrains. Les fetchlands sont classés « caché » : le site simplifie sans le dire.'],
]
const LIMITS = [
  'Même question que le site : premier joueur, sept cartes, sans mulligan, sans adversaire. Le jeu en second n’a pas été mesuré.',
  'Les terrains qui dépendent d’une créature, d’un planeswalker ou des points de vie sont jugés comme si la condition n’était pas remplie. En partie, elle l’est parfois.',
  'Je ne sais pas à quelle fréquence Exotic Orchard donne la bonne couleur en vraie partie.',
  'Mon calcul ne retire pas de la bibliothèque les terrains cherchés, et ignore que City of Traitors se sacrifie.',
  'Les gains annoncés pour les lots viennent d’un prototype hors du projet, qui lit les cartes comme ma référence. Le développement devra les retrouver.',
  'Le mode exact accepte 122 terrains et Tempo 151 : je n’y ai trouvé aucune erreur. Tempo a ses propres règles, justes même pour Treetop Village dont la fiche est fausse. Tous deux refusent les autres terrains, ce qui est honnête. Le mulligan lit les mêmes fiches que l’estimation, donc hérite de leurs erreurs.',
  'Le glossaire du site range trois terrains de surveillance (Elegant Parlor, Lush Portico, Raucous Theater) dans les terrains « sous condition ». Ils arrivent toujours engagés.',
]
const RECO = 'Oui, lancer. Commencer par le lot 1, puis les lots 2 et 3. Laisser le lot 4 de côté.'
const RECOWHY = `Le lot 1 suffit à remettre Standard et Pioneer d’aplomb et retire de vrais faux conseils. Le lot 2 est petit et règle Modern et Legacy. Le lot 3 évite de refaire cet audit à chaque extension. Ensemble, ils ramènent l’écart moyen de ${fr(all[0])} à ${fr(all[2])} point sur les listes de tournoi.`

// ---- CSV
const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`
const STATE = { juste: 'juste', annonce: 'approximatif annoncé', cache: 'approximatif caché', faux: 'faux' }
writeFileSync(`${out}/terrains.csv`, '\ufeff' + ['nom;extension;code;date;périmètre;mécanique;état;attendu;obtenu;effet en points (4 exemplaires);sort;tour;effet en points (1 exemplaire en Commander);fiche;mode exact;Tempo;explication;lien', ...d.rows.map((r) => [q(r.name), q(r.setName), r.set, r.released, r.scope, q(r.mechanic), STATE[r.level], q(r.expected), q(r.got), fr(r.effect.gap), q(r.effect.spell ?? ''), r.effect.turn ?? '', r.single == null ? '' : fr(r.single), r.seed ? 'manuelle' : 'automatique', r.engines.exact ? 'accepté' : 'refusé', r.engines.tempo ? 'accepté' : 'refusé', q(r.issues.map((i) => i.text).join(' ')), q(sf(r.name))].join(';'))].join('\n') + '\n')

// ---- Markdown
const link = (n) => `[${front(n)}](${sf(n)})`
const md = `# Les terrains de Magic sont-ils bien pris en compte ? · 23 décembre 2026

Audit de ManaTuner 2.10.1. Ce document se lit seul. La même chose en page web : [index.html](index.html). Une ligne par terrain : [terrains.csv](terrains.csv). Pour refaire la mesure : [scripts](scripts/README.md).

## 1. La réponse en trois phrases

${ANSWER.map((x, i) => `${i + 1}. ${x}`).join('\n')}

Vérifié sur le site public :

${PUBLIC.map(([t, x]) => `- **${t}.** ${x}`).join('\n')}

## 2. La couverture par extension

Aucune extension ne manque : ${sets.length} extensions ont apporté des terrains nouveaux, et tous sont reconnus. Les trous sont dans la compréhension.

| Période | Terrains nouveaux | Justes | Annoncés | Cachés | Faux |
| --- | --- | --- | --- | --- | --- |
${eras.map((e) => `| ${e.label} | ${e.n} | ${ORDER.map((k) => e.c[k]).join(' | ')} |`).join('\n')}

| Format | Terrains légaux | Justes | Annoncés | Cachés | Faux |
| --- | --- | --- | --- | --- | --- |
${legal.map((e) => `| ${e.l} | ${e.n} | ${ORDER.map((k) => e.c[k]).join(' | ')} |`).join('\n')}

À part, non comptés ci-dessus : ${apart.map((a) => `${a.n} ${a.s} (${a.c.faux} faux)`).join(', ')}.

### Les trois dernières sorties

${last.map((s) => `- **${s.name}, ${s.date}.** ${s.rows.length} terrains, ${s.c.faux} faux. Bien lu : ${LAST[s.code][0]} Mal lu : ${LAST[s.code][1]} Ce que voit le joueur : ${LAST[s.code][2]}`).join('\n')}

### Toutes les extensions

| Extension | Sortie | Terrains | Justes | Annoncés | Cachés | Faux |
| --- | --- | --- | --- | --- | --- | --- |
${sets.map((s) => { const c = d.count(s.rows); return `| ${s.name} (${s.code}) | ${s.date} | ${s.rows.length} | ${ORDER.map((k) => c[k] || '').join(' | ')} |` }).join('\n')}

## 3. La couverture par type de terrain

| Mécanique | Terrains | Justes | Annoncés | Cachés | Faux | Exemple |
| --- | --- | --- | --- | --- | --- | --- |
${mechs.map((m) => `| ${m.name} | ${m.rows.length} | ${ORDER.map((k) => m.c[k] || '').join(' | ')} | ${link(m.rows[0].name)} |`).join('\n')}

## 4. Les erreurs qui comptent

Classées par fréquence × écart. La fréquence vient de 489 listes MTGO et d’EDHREC. L’écart est celui du sort le plus touché, tours 1 à 5.

${errs.map((e, i) => `### ${i + 1}. ${e.title}

- **Cartes :** ${e.cards.map(link).join(', ')}
- **Exemple :** ${e.spell} (${e.cost}) au tour ${e.turn}. Le site dit ${fr(e.site)} %. La vérité est ${fr(e.truth)} %. Écart : ${signed(e.gap)} points, donc ${e.gap > 0 ? 'trop optimiste' : 'trop sévère'}.
- **Deck :** ${e.link ? `[${e.deck}](${e.link})` : e.deck}
- **Qui est touché :** ${e.who}
- **Cause :** ${e.cause} (\`${e.code.join(':')}\`)${e.note ? `\n- **À savoir :** ${e.note}` : ''}
- **Poids :** ${fr(e.score, 2)}`).join('\n\n')}

### Tes pistes, une par une

| Piste | Verdict | Détail |
| --- | --- | --- |
${LEADS.map((l) => `| ${l.join(' | ')} |`).join('\n')}

## 5. Ce qu’il faut mettre en place

Écart moyen entre le site et la vérité, en points :

| Decks | Aujourd’hui | Après le lot 1 | Après les lots 1 et 2 |
| --- | --- | --- | --- |
| 60 listes de tournoi | ${all.map((v) => fr(v)).join(' | ')} |
${gains.map((g) => `| ${g.l}${g.tag ? `, ${g.tag}` : ''} | ${g.v.map((v) => fr(v)).join(' | ')} |`).join('\n')}

${LOTS.map((l) => `### ${l.n} · ${l.t} · ${l.verdict}

- **Le problème réglé :** ${l.problem}
- **Ça vaut le coup ?** ${l.worth}
- **Effort :** ${l.effort}
- **Risque :** ${l.risk}
- **Ce qui bougera pour les joueurs :** ${l.moves}
- **C’est réussi si :** ${l.done}`).join('\n\n')}

## 6. Ce que je conseille de ne pas faire

${DONT.map(([a, b]) => `- **${a}.** ${b}`).join('\n')}

## 7. Ma recommandation

**${RECO}** ${RECOWHY}

La mission est prête : [PROMPT-TERRAINS-DEV.md](../../prompts/PROMPT-TERRAINS-DEV.md).

## 8. Méthode et limites

${METHOD.map(([a, b]) => `- **${a}.** ${b}`).join('\n')}

Ce que je n’ai pas pu contrôler :

${LIMITS.map((x) => `- ${x}`).join('\n')}
`
writeFileSync(`${out}/RAPPORT.md`, ty(md))

// ---- HTML
const bar = (c, n) => `<span class="bar" role="img" aria-label="${ORDER.map((k) => `${c[k]} ${LEVELS[k]}`).join(', ')}">${ORDER.filter((k) => c[k]).map((k) => `<i class="${k}" style="flex:${c[k]}"></i>`).join('')}</span>`
const a = (n) => `<a href="${esc(sf(n))}">${esc(front(n))}</a>`
const small = { m: mechs.map((m) => m.name), s: sets.map((s) => [s.code, s.name, s.date.slice(0, 4)]) }
const search = d.rows.map((r) => [r.name, ORDER.indexOf(r.level), sets.findIndex((s) => s.code === r.set), small.m.indexOf(r.mechanic), r.expected, r.got, r.effect.gap, r.effect.spell ?? '', r.issues.map((i) => i.text).join(' ')])
const maxGain = Math.max(...gains.map((g) => g.v[0]))
const html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>Audit des terrains ManaTuner</title>
<meta name="claude:search" content="Rapport d'audit en français sur la lecture des terrains de Magic par ManaTuner. On y voit la couverture par extension et par type de terrain, les erreurs classées, les lots proposés et une recommandation. Un champ permet de chercher un terrain. Page claire sur fond pierre, avec une mosaïque de carrés colorés.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;700;800&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#e7e4df,#171513);--panel:light-dark(#fff,#1f1d1a);--ink:light-dark(#171513,#efece6);--soft:light-dark(#57524a,#b3aca0);--line:light-dark(#d2cdc4,#3a3631);--juste:light-dark(#2a78d6,#3987e5);--annonce:light-dark(#1baf7a,#199e70);--cache:light-dark(#eda100,#bd9a1c);--faux:light-dark(#e34948,#e0443f)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html{scroll-padding-top:64px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Schibsted Grotesk",system-ui,-apple-system,"Segoe UI",sans-serif;overflow-x:clip}
.w{max-width:1160px;margin:auto;padding:0 max(16px,4vw)}
h1{font-size:clamp(32px,5.4vw,52px);line-height:1.05;font-weight:800;margin:0 0 20px;text-wrap:balance;max-width:22ch}
h2{font-size:clamp(25px,3.4vw,34px);line-height:1.12;font-weight:800;margin:0 0 10px;text-wrap:balance}
h3{font-size:19px;line-height:1.3;margin:0 0 6px}
p{margin:0 0 12px;max-width:68ch}a{color:inherit;text-underline-offset:3px}
section{padding-block:clamp(30px,4.5vw,56px);border-top:1px solid var(--line)}
header{padding-block:clamp(28px,5vw,56px)}header p{font-size:18px}.ans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 32px}
nav{position:sticky;top:0;background:var(--bg);border-block:1px solid var(--line);z-index:5}
nav div{display:flex;gap:20px;overflow-x:auto;white-space:nowrap}nav a{padding:12px 0;font-size:15px;text-decoration:none;flex:none}nav a:hover{text-decoration:underline}
.lead{color:var(--soft)}
.panel{background:var(--panel);border-radius:10px;padding:clamp(16px,2.4vw,26px);margin-top:18px}
.bar{display:flex;gap:2px;height:14px;width:100%}.bar i{border-radius:2px;min-width:3px}
.big .bar{height:46px}
i.juste,.k.juste{background:var(--juste)}i.annonce,.k.annonce{background:var(--annonce)}i.cache,.k.cache{background:var(--cache)}i.faux,.k.faux{background:var(--faux)}
.keys{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-top:16px}
.keys b{display:block;font-size:clamp(26px,4vw,40px);line-height:1;font-weight:800;margin-bottom:4px}
.k{display:inline-block;width:11px;height:11px;border-radius:2px;margin-right:6px}
.mosaic{display:flex;flex-wrap:wrap;gap:12px 14px;align-items:flex-end}
.mosaic figure{margin:0}.mosaic div{display:grid;grid-template-rows:repeat(5,9px);grid-auto-flow:column;gap:2px}
.mosaic i{width:9px;height:9px;border-radius:2px;cursor:pointer}.mosaic figcaption{font-size:13px;line-height:1.2;margin-top:4px;color:var(--soft)}
.now{min-height:52px;margin:16px 0 0;padding-top:12px;border-top:1px solid var(--line);font-size:15px;max-width:none}
table{width:100%;border-collapse:collapse;font-size:15px}th{text-align:left;font-weight:700;padding:8px 10px 8px 0;border-bottom:2px solid var(--ink)}td{padding:9px 10px 9px 0;border-bottom:1px solid var(--line);vertical-align:top}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
.scroll{overflow-x:auto}
details{margin-top:18px}summary{cursor:pointer;font-weight:700;padding:10px 0;min-height:44px}
.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}.three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.err{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,300px);gap:10px 34px;padding:22px 0;border-bottom:1px solid var(--line)}.err:last-child{border:0}
.err p{margin:0 0 8px;font-size:15.5px}.err h3 span{color:var(--soft);font-weight:500;margin-right:8px}
.duo{font-size:14px}.duo div{display:grid;grid-template-columns:52px minmax(0,1fr) 50px;gap:8px;align-items:center;margin-bottom:5px}.duo u{display:block;height:12px;border-radius:0 4px 4px 0;text-decoration:none;background:var(--soft)}.duo u.s{background:var(--ink)}.duo b{text-align:right;font-variant-numeric:tabular-nums}
.err .gap{font-size:28px;font-weight:800;line-height:1.1;margin:8px 0 2px}.err .gap small{font-size:14px;font-weight:500;color:var(--soft)}
code{font:13px/1.5 ui-monospace,Menlo,monospace;overflow-wrap:anywhere}
.gain{display:grid;grid-template-columns:minmax(0,210px) minmax(0,1fr);gap:4px 18px;padding:11px 0;border-bottom:1px solid var(--line)}.gain:last-child{border:0}.gain small{display:block;color:var(--soft);font-size:13px}
.gain p{display:grid;grid-template-columns:minmax(0,1fr) 104px;gap:8px;align-items:center;margin:0 0 3px;font-size:13px;max-width:none}.gain u{display:block;height:9px;border-radius:0 4px 4px 0;background:var(--ink);text-decoration:none}.gain p:nth-child(2) u{opacity:.6}.gain p:nth-child(3) u{background:var(--juste)}
dl{margin:12px 0 0}dt{font-weight:700;margin-top:10px;font-size:15px}dd{margin:0;font-size:15.5px}
.tag{display:inline-block;border:1px solid var(--ink);border-radius:20px;padding:2px 11px;font-size:13.5px;font-weight:500}
.reco{background:var(--ink);color:var(--bg);border:0}.reco h2{font-size:clamp(27px,4.4vw,44px);max-width:20ch}.reco p{font-size:18px}
input{font:inherit;width:100%;max-width:440px;min-height:46px;padding:8px 14px;border:2px solid var(--ink);border-radius:8px;background:var(--bg);color:var(--ink)}
input:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid var(--juste);outline-offset:2px}
.hit{padding:13px 0;border-bottom:1px solid var(--line);font-size:15px}.hit p{margin:3px 0 0;max-width:none}
ul{padding-left:20px;margin:10px 0}li{margin-bottom:9px;max-width:72ch}
@media(max-width:820px){.ans,.two,.three,.err{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){.keys{grid-template-columns:repeat(2,minmax(0,1fr))}.gain{grid-template-columns:minmax(0,1fr)}table{font-size:13.5px}.stack thead{display:none}.stack tr{display:grid;padding-block:10px;border-bottom:1px solid var(--line)}.stack td{display:flow-root;border:0;padding:3px 0 3px 8em}.stack td.n{text-align:left}.stack td::before{content:attr(data-l);float:left;width:7.5em;margin-left:-8em;color:var(--soft)}.stack td.first{padding-left:0;font-weight:700}.stack td.first::before{display:none}}
</style></head><body>
<header class="w"><h1>Tous les terrains sont reconnus. Près d’un sur trois est mal compris.</h1>
<div class="ans">${ANSWER.map((x) => `<p>${esc(x)}</p>`).join('')}</div>
<div class="panel big">${bar(T)}<div class="keys">${ORDER.map((k) => `<div><b>${T[k]}</b><span class="k ${k}"></span>${LEVELS[k]}</div>`).join('')}</div>
<p class="lead" style="margin:16px 0 0">${nf(N)} terrains imprimés, comparés un par un au texte de la carte. ManaTuner 2.10.1, le 23 décembre 2026.</p></div></header>
<nav><div class="w">${[['extensions', 'Extensions'], ['types', 'Types'], ['erreurs', 'Erreurs'], ['lots', 'Que faire'], ['non', 'À éviter'], ['avis', 'Mon avis'], ['methode', 'Méthode'], ['chercher', 'Chercher un terrain']].map(([h, t]) => `<a href="#${h}">${t}</a>`).join('')}</div></nav>

<section id="extensions"><div class="w"><h2>Aucune extension ne manque, mais chaque époque a ses trous</h2>
<p class="lead">Un carré est un terrain nouveau. ${sets.length} extensions, de la plus ancienne à la plus récente. Touchez un carré pour voir la carte.</p>
<div class="panel"><p style="font-size:14px">${ORDER.map((k) => `<span style="margin-right:16px;white-space:nowrap"><span class="k ${k}"></span>${LEVELS[k]}</span>`).join(' ')}</p><div class="mosaic" id="mos"></div><p class="now" id="now" aria-live="polite">Les carrés rouges des dernières extensions sont surtout des cycles inédits.</p></div>
<div class="panel"><div class="scroll"><table class="stack"><thead><tr><th>Période</th><th class="n">Terrains</th><th class="n">Justes</th><th class="n">Annoncés</th><th class="n">Cachés</th><th class="n">Faux</th></tr></thead><tbody>${[...eras.map((e) => [e.label, e]), ...legal.map((e) => [`Légaux en ${e.l}`, e])].map(([l, e]) => `<tr><td class="first">${l}</td><td class="n" data-l="Terrains">${e.n}</td>${ORDER.map((k, i) => `<td class="n" data-l="${['Justes', 'Annoncés', 'Cachés', 'Faux'][i]}">${e.c[k]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
<p class="lead" style="margin:14px 0 0;font-size:14.5px">À part, non comptés : ${apart.map((x) => `${x.n} ${x.s === 'à venir' ? 'à venir' : x.s + 's'} (${x.c.faux} faux)`).join(', ')}.</p></div>
<details><summary>Voir les ${sets.length} extensions en tableau</summary><div class="panel scroll"><table class="stack"><thead><tr><th>Extension</th><th>Sortie</th><th class="n">Terrains</th><th class="n">Justes</th><th class="n">Annoncés</th><th class="n">Cachés</th><th class="n">Faux</th></tr></thead><tbody>${sets.map((s) => { const c = d.count(s.rows); return `<tr><td class="first">${esc(s.name)}</td><td data-l="Sortie">${s.date}</td><td class="n" data-l="Terrains">${s.rows.length}</td>${ORDER.map((k, i) => `<td class="n" data-l="${['Justes', 'Annoncés', 'Cachés', 'Faux'][i]}">${c[k]}</td>`).join('')}</tr>` }).join('')}</tbody></table></div></details>
<h3 style="margin-top:34px">Ce qui s’est passé aux trois dernières sorties</h3>
<div class="three">${last.map((s) => `<div class="panel"><h3>${s.name}</h3><p class="lead">${s.date}, ${s.rows.length} terrains, ${s.c.faux} faux</p>${bar(s.c)}<dl><dt>Bien lu</dt><dd>${esc(LAST[s.code][0])}</dd><dt>Mal lu</dt><dd>${esc(LAST[s.code][1])}</dd><dt>Ce que voit le joueur</dt><dd>${esc(LAST[s.code][2])}</dd></dl></div>`).join('')}</div></div></section>

<section id="types"><div class="w"><h2>Les grands cycles simples sont justes, les règles particulières non</h2>
<p class="lead">${mechs.length} mécaniques, rangées d’après le texte des cartes. Les plus mal lues d’abord. ${mechs.filter((m) => !m.c.faux).length} n’ont aucun terrain faux.</p>
<div class="panel"><table class="stack"><thead><tr><th style="width:36%">Mécanique</th><th class="n">Terrains</th><th class="n">Faux</th><th style="width:26%">État</th><th>Exemple</th></tr></thead><tbody>${mechs.map((m) => `<tr><td class="first">${esc(m.name)}</td><td class="n" data-l="Terrains">${m.rows.length}</td><td class="n" data-l="Faux">${m.c.faux}</td><td data-l="État">${bar(m.c)}</td><td data-l="Exemple">${a(m.rows[0].name)}</td></tr>`).join('')}</tbody></table></div></div></section>

<section id="erreurs"><div class="w"><h2>Les ${errs.length} erreurs qui comptent</h2>
<p class="lead">Classées par fréquence × écart, sur 489 listes de tournoi MTGO et les chiffres d’EDHREC. Un écart positif veut dire que le site est trop optimiste.</p>
<div class="two">${PUBLIC.map(([t, x]) => `<div class="panel"><h3>${esc(t)}</h3><p style="margin:0">${esc(x)}</p><p class="lead" style="margin:8px 0 0;font-size:14px">Vu sur www.manatuner.app le 23 décembre 2026.</p></div>`).join('')}</div>
<div class="panel">${errs.map((e, i) => `<article class="err"><div><h3><span>${i + 1}</span>${esc(e.title)}</h3><p>${e.cards.map(a).join(', ')}</p><p>${esc(e.who)}</p><p><strong>Cause.</strong> ${esc(e.cause)}</p>${e.note ? `<p class="lead">${esc(e.note)}</p>` : ''}<p style="margin:0"><a href="${gh(e.code)}"><code>${e.code.join(':')}</code></a></p></div>
<div class="duo"><div><span>Site</span><u class="s" style="width:${e.site}%"></u><b>${fr(e.site)}</b></div><div><span>Vérité</span><u style="width:${e.truth}%"></u><b>${fr(e.truth)}</b></div><p class="gap">${signed(e.gap)} <small>points, ${e.gap > 0 ? 'trop optimiste' : 'trop sévère'}</small></p><p>${esc(e.spell)} ${esc(e.cost)} au tour ${e.turn}. ${e.link ? `<a href="${e.link}">${esc(e.deck)}</a>` : esc(e.deck)}.</p></div></article>`).join('')}</div>
<details><summary>Tes huit pistes, une par une</summary><div class="panel"><table class="stack"><thead><tr><th style="width:38%">Piste</th><th style="width:18%">Verdict</th><th>Détail</th></tr></thead><tbody>${LEADS.map((l) => `<tr><td class="first">${esc(l[0])}</td><td data-l="Verdict">${esc(l[1])}</td><td data-l="Détail">${esc(l[2])}</td></tr>`).join('')}</tbody></table></div></details></div></section>

<section id="lots"><div class="w"><h2>Corriger les fiches enlève plus de la moitié de l’écart, les fetchlands presque tout le reste</h2>
<p class="lead">Écart moyen entre le site et la vérité, en points. J’ai essayé les corrections hors du projet avant de les proposer.</p>
<div class="panel">${[{ l: '60 listes de tournoi', v: all }, ...gains].map((g) => `<div class="gain"><div><strong>${esc(g.l)}</strong>${g.tag ? `<small>${g.tag}</small>` : ''}</div><div>${['aujourd’hui', 'lot 1', 'lots 1 et 2'].map((t, i) => `<p><u style="width:${Math.max(0.6, (100 * g.v[i]) / maxGain)}%"></u><span>${fr(g.v[i])} <span class="lead">${t === 'aujourd’hui' ? 'actuel' : t.replace(' et ', '+')}</span></span></p>`).join('')}</div></div>`).join('')}</div>
<div class="two">${LOTS.map((l) => `<div class="panel"><h3>${l.n} · ${esc(l.t)}</h3><span class="tag">${esc(l.verdict)}</span><dl><dt>Le problème réglé</dt><dd>${esc(l.problem)}</dd><dt>Ça vaut le coup ?</dt><dd>${esc(l.worth)}</dd><dt>Effort</dt><dd>${esc(l.effort)}</dd><dt>Risque de casser autre chose</dt><dd>${esc(l.risk)}</dd><dt>Ce qui bougera pour les joueurs</dt><dd>${esc(l.moves)}</dd><dt>C’est réussi si</dt><dd>${esc(l.done)}</dd></dl></div>`).join('')}</div></div></section>

<section id="non"><div class="w"><h2>Ce que je te conseille de ne pas faire</h2><ul>${DONT.map(([x, y]) => `<li><strong>${esc(x)}.</strong> ${esc(y)}</li>`).join('')}</ul></div></section>

<section id="avis" class="reco"><div class="w"><h2>${esc(RECO)}</h2><p>${esc(RECOWHY)}</p></div></section>

<section id="methode"><div class="w"><h2>Méthode et limites</h2><div class="two"><div class="panel"><h3>Comment j’ai fait</h3><ul>${METHOD.map(([x, y]) => `<li><strong>${esc(x)}.</strong> ${esc(y)}</li>`).join('')}</ul></div><div class="panel"><h3>Ce qu’il faut garder en tête</h3><ul>${LIMITS.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div></div></section>

<section id="chercher"><div class="w"><h2>Chercher un terrain</h2><p class="lead">Les 1 264 terrains, avec ce que dit la carte et ce que comprend le site. L’effet est le plus grand écart, avec 4 exemplaires.</p><label for="q">Nom du terrain, en anglais</label><br><input id="q" type="search" value="Evolving Wilds" autocomplete="off"><div id="hits" aria-live="polite"></div></div></section>
<script>{
const L=${JSON.stringify(ORDER.map((k) => LEVELS[k]))},K=${JSON.stringify(ORDER)},S=${JSON.stringify(small.s)},M=${JSON.stringify(small.m)}
const D=[
${search.map((x) => JSON.stringify(x).replace(/</g, '\\u003c')).join(',\n')}
]
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),F=n=>n.split(' // ')[0],U=n=>'https://scryfall.com/search?q='+encodeURIComponent('!"'+F(n)+'"')
const P=g=>(g>0?'+':g<0?'−':'')+Math.abs(g).toFixed(1).replace('.',',')
const mos=document.getElementById('mos'),now=document.getElementById('now')
mos.innerHTML=S.map((s,i)=>{const c=D.map((d,j)=>[d,j]).filter(([d])=>d[2]===i).sort((a,b)=>a[0][1]-b[0][1]);return '<figure><div>'+c.map(([d,j])=>'<i class="'+K[d[1]]+'" data-j="'+j+'" title="'+E(F(d[0]))+'"></i>').join('')+'</div><figcaption title="'+E(s[1])+'">'+E(s[0].toUpperCase())+'<br>'+s[2]+'</figcaption></figure>'}).join('')
const show=e=>{const j=e.target.dataset?.j;if(j===undefined)return;const d=D[j];now.innerHTML='<strong><a href="'+U(d[0])+'">'+E(F(d[0]))+'</a></strong>, '+E(S[d[2]][1])+' '+S[d[2]][2]+' : '+L[d[1]]+'. '+E(d[8]||'Rien à signaler.')}
mos.addEventListener('click',show);mos.addEventListener('mouseover',show)
const q=document.getElementById('q'),hits=document.getElementById('hits')
const find=()=>{const t=q.value.trim().toLowerCase();if(t.length<2){hits.innerHTML='<p class="hit">Tapez au moins deux lettres.</p>';return}const r=D.filter(d=>d[0].toLowerCase().includes(t));hits.innerHTML=r.length?r.slice(0,12).map(d=>'<div class="hit"><strong><a href="'+U(d[0])+'">'+E(d[0])+'</a></strong> <span style="white-space:nowrap"><span class="k '+K[d[1]]+'"></span>'+L[d[1]]+'</span><p class="lead">'+E(M[d[3]]??'')+(S[d[2]]?', '+E(S[d[2]][1])+' '+S[d[2]][2]:'')+'</p><p>Carte : '+E(d[4])+'</p><p>Site : '+E(d[5])+'</p>'+(d[6]?'<p>Effet : '+P(d[6])+' points pour '+E(d[7])+'</p>':'')+(d[8]?'<p class="lead">'+E(d[8])+'</p>':'')+'</div>').join('')+(r.length>12?'<p class="hit">'+(r.length-12)+' autres. Précisez le nom.</p>':''):'<p class="hit">Aucun terrain de ce nom.</p>'}
q.addEventListener('input',find);find()
}</script></body></html>
`
// Typography on visible text only: tags, styles and scripts stay untouched.
const cut = html.indexOf('<body>'), end = html.lastIndexOf('<script>')
writeFileSync(`${out}/index.html`, html.slice(0, cut) + html.slice(cut, end).replace(/>[^<]+</g, ty) + html.slice(end))
console.log('sets', sets.length, 'mechs', mechs.length, 'clean mechs', mechs.filter((m) => !m.c.faux).length, 'eras', eras.map((e) => `${e.label} ${e.n}/${e.c.faux}`).join(' · '), 'html kB', Math.round(html.length / 1024))
console.log('gains', all.map((v) => fr(v)), 'off', off(3), off(5), off(10), 'apart', JSON.stringify(apart))
for (const [i, e] of errs.entries()) console.log(i + 1, e.key, fr(e.score, 2), signed(e.gap), 'one', e.one)
