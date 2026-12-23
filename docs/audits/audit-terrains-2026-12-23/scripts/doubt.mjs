// A small, separate detector: would a few plain questions have caught the misread lands?
// It only sees the Scryfall text and the sheet built by the app.
export function doubts(card, got) {
  const face = card.card_faces?.find((f) => /\bLand\b/.test(f.type_line ?? ''))
  const text = (card.oracle_text ?? face?.oracle_text ?? '').replace(/\([^)]*\)/g, ''), type = card.type_line ?? '', out = []
  const known = /^(control_lands_max|control_lands_min|control_basics_min|turn_threshold|pay_life)$/
  const cond = got.condition, basic = (cond?.basicTypes ?? []).every((t) => /^(Plains|Island|Swamp|Mountain|Forest|basic)$/i.test(t))
  if (card.card_faces && !/\bLand\b/.test(card.card_faces[0].type_line.split('—')[0]) && card.layout !== 'modal_dfc') out.push('recto non terrain')
  if (/enters? tapped/.test(text) && !(got.entry === 'always_tapped' && /enters tapped\.$/m.test(text) && !/If (you|this)|reveal|unless/.test(text)) && !(got.entry === 'conditional' && (known.test(cond?.type) || basic))) out.push('entrée non comprise')
  for (const line of text.split('\n')) {
    const m = line.match(/^(?:[\w' -]+ — )?([^:"]+): (.*\bAdd .*)$/)
    if (!m) continue
    if (/\{(\d|[WUBRG](\/[WUBRG])?)\}/.test(m[1])) out.push('mana payant')
    if (/Spend this mana only/.test(m[2])) out.push('mana réservé')
    if (/Activate only|If you control|could produce|among|for each|X mana/.test(m[2])) out.push('mana sous condition')
    if (/creature|artifact|counters from/.test(m[1])) out.push('autre ressource')
    if (/\{\w\}\{\w\}|(two|three|four) mana/.test(m[2]) && got.amount === 1) out.push('plusieurs manas')
  }
  if (!/\bAdd\b/.test(text) && !/search your library/i.test(text) && !/Plains|Island|Swamp|Mountain|Forest/.test(type)) out.push('aucun mana lu')
  if (/search your library for a basic (Plains|Island|Swamp|Mountain|Forest)/i.test(text) || (/search your library for a.*land card/i.test(text) && /battlefield tapped/.test(text))) out.push('recherche lente')
  if (/sacrifice (it unless|two lands|a land)|return a land|unless you return|would enter, sacrifice/.test(text)) out.push('coût à l’entrée')
  if (/token[^.]*"\{T\}: Add/.test(text) || /have "\{T\}/.test(text)) out.push('mana d’une autre carte')
  if (/choose a (color|basic land type)/.test(text)) out.push('couleur choisie')
  return [...new Set(out)]
}
