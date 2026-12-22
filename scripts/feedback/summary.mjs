// Transparent, deterministic bilingual keyword grouping. Never send text to a model.
const themes = [
  ['Comparaison de variantes', /compar|swap|variant|sideboard|remplac|echange/],
  [
    'Clarté des résultats',
    /expli|expla|clar|confus|score|odds|probab|understand|compren|unclear|compris|jargon|verdict/,
  ],
  ['Terrains et sources', /land|terrain|source|colo[u]?r|couleur|mana base|manabase/],
  ['Import et cartes', /import|past[eé]|carte?|scryfall|coller|pars|decklist/],
  ['Commander', /commander|edh|partner|partenaire/],
  ['Mulligan', /mulligan|opening hand|main de depart/],
  [
    'Mobile et lisibilité',
    /mobile|phone|screen|ecran|small|petit|lisib|scroll|font|contrast|dark|sombre/,
  ],
  ['Vitesse et fiabilité', /slow|crash|bug|lent|fail|load|chargement|freeze|error|erreur/],
  ['Export et partage', /export|pdf|csv|shar|partag|sav[eé]|sauveg|link|lien/],
]

function classify({ comment, answer }) {
  const text = comment.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const labels = themes.filter(([, test]) => test.test(text)).map(([label]) => label)
  if (!labels.length) labels.push('Autres sujets')
  const suggestions =
    /please|could you|would like|wish|would help|\b(add|allow|need|show|include|make|can you|let me|prefer|support)\b|suggest|faudrait|ajout|permett|aimerais|pouvez|souhait|affich|propos|besoin|serait/.test(
      text
    )
  const problems =
    /unclear|confus|hard to|difficult|too (slow|small)|missing|cannot|can.t|didn.t|unable|doesn.t|not (clear|work)|fail|problem|issue|bug|error|erreur|lent|bloqu|impossible|manqu|difficile|pas (clair|compris)|trop petit/.test(
      text
    )
  return { labels, suggestions, problems: problems || (!suggestions && answer !== 'yes') }
}

export function counts(rows) {
  const totals = { yes: 0, partly: 0, no: 0 }
  for (const row of rows) totals[row.answer]++
  return { ...totals, total: rows.length, rate: rows.length ? totals.yes / rows.length : null }
}

export function summarize(rows, days, today = new Date()) {
  const last = today.toISOString().slice(0, 10)
  const first = days
    ? new Date(Date.parse(last) - (days - 1) * 86400000).toISOString().slice(0, 10)
    : ''
  const selected = rows.filter((row) => row.date >= first && row.date <= last)
  const series = new Map()
  const comments = []
  const topics = { problems: new Map(), suggestions: new Map() }
  for (const row of selected) {
    const period = days === 30 ? row.date : row.date.slice(0, 7)
    if (!series.has(period)) series.set(period, [])
    series.get(period).push(row)
    if (!row.comment) continue
    const tags = classify(row)
    comments.push({ ...row, ...tags })
    for (const key of Object.keys(topics)) {
      if (!tags[key]) continue
      const group = topics[key]
      for (const label of tags.labels) group.set(label, (group.get(label) ?? 0) + 1)
    }
  }
  const trend = [...series]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, group]) => ({ period, ...counts(group) }))
  return { ...counts(selected), trend, comments, topics }
}
