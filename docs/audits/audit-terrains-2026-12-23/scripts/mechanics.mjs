// One mechanic per card, decided from the printed text (through reference.mjs), never from the app.
import { summarize, letters } from './reference.mjs'
const bits = (m) => letters(m & 31).length
export function mechanic(card, sheet) {
  const f = sheet.faces[0], z = summarize(sheet)
  const text = (card.oracle_text ?? card.card_faces.map((x) => x.oracle_text).join('\n')).replace(/\([^)]*\)/g, '')
  const type = card.type_line
  if (sheet.front === 'modal') return 'Deux faces : sort ou terrain'
  if (sheet.front === 'spell') return 'Sort qui devient un terrain'
  if (sheet.faces.length > 1) return 'Pathway'
  if (card.layout === 'transform') return 'Terrain qui se transforme en terrain'
  if (card.layout === 'adventure') return 'Terrain avec aventure'
  if (f.basic) return /Snow/.test(type) ? 'Base enneigée' : 'Terrain de base'
  if (f.copy) return 'Copie un autre terrain'
  if (/Saga/.test(type)) return 'Terrain-saga'
  if (f.isChosenType) return 'Type de base choisi à l’entrée'
  if (f.makesType || /^(Nonbasic lands are|Lands you control have|As long as you control six|As long as this card is in your graveyard, lands|Lands with the chosen name|Other Caves)/m.test(text)) return 'Change les autres terrains'
  if (f.fetch) {
    if (f.fetch.cost.onEnter) return 'Recherche à l’entrée (New Capenna)'
    if (!f.fetch.cost.needs.length && f.fetch.cost.mana === 0) {
      if (!f.fetch.basicOnly && !f.fetch.tapped && f.fetch.named.length === 2) return f.entry.kind === 'tapped' ? 'Fetchland lente (Mirage)' : 'Fetchland'
      if (f.fetch.named.length === 3) return 'Landscape (incolore, puis recherche)'
      if (f.fetch.named.length === 0 && !z.free) return f.fetch.tapped ? 'Recherche lente (Evolving Wilds)' : 'Recherche rapide (Prismatic Vista)'
      return 'Autre recherche gratuite'
    }
    return 'Recherche payante (Panorama, Myriad)'
  }
  const e = f.entry, colors = bits(z.free), t2 = f.types.length
  const surveil = /When this land enters, surveil 1/.test(text), cycling = /^Cycling|^\w+cycling|^Basic landcycling/m.test(text)
  if (t2 >= 3) return 'Triome'
  if (t2 === 2) {
    if (e.kind === 'untapped') return 'Double d’origine'
    if (e.kind === 'payLife') return 'Terrain de choc'
    if (e.kind === 'minBasics') return 'Terrain de bataille'
    if (e.kind === 'opponentLands') return 'Turbulent (terrains adverses)'
    if (surveil) return 'Terrain de surveillance'
    if (cycling) return 'Double typé engagé à cycle'
    return 'Double typé engagé'
  }
  if (/return a land you control to its owner's hand/.test(text) && e.kind === 'tapped') return 'Terrain de rebond'
  if (f.entryCost && /untapped (Plains|Island|Swamp|Mountain|Forest)/.test(f.entryCost)) return 'Karoo (rend un terrain de base)'
  if (f.entryCost && /non-Lair/.test(f.entryCost)) return 'Repaire (rend un terrain)'
  if (e.kind === 'opponents') return 'Bond (multijoueur)'
  if (e.kind === 'opponentLands') return 'Turbulent (terrains adverses)'
  if (e.kind === 'lifeTotal') return 'Seuil de vie (Duskmourn)'
  if (e.kind === 'needsPermanent') return 'Demande un permanent en jeu'
  if (e.kind === 'minType') return 'Demande trois autres terrains du même type'
  if (e.kind === 'reveal') return /Plains|Island|Swamp|Mountain|Forest/.test(e.what) ? 'À révéler (type de base)' : 'À révéler (type de créature)'
  if (e.kind === 'turnMax' || /tappedOnPlay/.test(e.kind)) return 'Dépend du tour ou du premier joueur'
  if (/becomes? an? .*creature/i.test(text) && !/target|copy of/.test(text.match(/[^\n]*becomes? an? [^\n]*creature/i)[0])) return 'Terrain-créature'
  if (/Channel —/.test(text)) return 'Terrain à canaliser'
  const conds = f.abilities.filter((a) => a.condition)
  if (conds.some((a) => /entered this turn or/.test(a.condition))) return 'Actif si frais ou avec une base (cycle inédit)'
  if (conds.some((a) => /^you control an? (Plains|Island|Swamp|Mountain|Forest)/.test(a.condition))) return /Tainted|Nimbus/.test(card.name) ? 'Couleur sous condition de type (Tainted)' : 'Verge'
  if (e.kind === 'maxOther' && colors >= 2) return 'Terrain rapide'
  if (e.kind === 'minOther' && colors >= 2) return 'Terrain lent'
  if (e.kind === 'hasType' && colors >= 2) return 'Terrain à vérification'
  if (/^\{[WUBRG]\/[WUBRG]\}, \{T\}: Add/m.test(text)) return 'Terrain à filtre (hybride)'
  if (/^\{1\}, \{T\}: Add \{[WUBRG]\}\{[WUBRG]\}\.$/m.test(text)) return 'Terrain à filtre (un mana)'
  if (/Pay 1 life: Add \{[WUBRG]\} or \{[WUBRG]\}/.test(text) && /Sacrifice this land: Draw a card/.test(text)) return 'Terrain d’horizon'
  if (/Urza's (Mine|Tower|Power Plant)/.test(card.name) || /Locus/.test(type)) return 'Tron et Cloudpost'
  const every = f.abilities
  if (every.some((a) => a.out.amount === null)) return /storage counter/.test(text) ? 'À réserve de compteurs' : 'Quantité variable (Coffers, Cradle, Nykthos)'
  if (/storage counter/.test(text)) return 'À réserve de compteurs'
  if (/depletion counters? on it/.test(text)) return 'À compteurs d’épuisement'
  const any = (a) => (a.out.mask & 31) === 31
  if (every.some((a) => any(a))) {
    const a = every.filter(any)
    if (a.some((x) => x.out.chosen)) return 'Couleur choisie à l’entrée'
    if (a.some((x) => x.out.commander && x.cost.mana === 0)) return 'Identité du commandant'
    if (a.every((x) => x.cost.mana > 0)) return 'Cinq couleurs contre paiement'
    const open = a.filter((x) => x.cost.mana === 0 && !x.restriction && !x.condition && !x.out.depends && !x.cost.needs.length)
    if (open.length) return /charge counter|mining counter/.test(text) ? 'Cinq couleurs à compteurs' : /\{E\}/.test(text) ? 'Cinq couleurs à énergie' : /Sacrifice this land: Add/.test(text) ? 'Couleur contre sacrifice' : 'Cinq couleurs sans condition'
    if (a.some((x) => x.restriction)) return a.some((x) => /creature spell/.test(x.restriction ?? '')) ? 'Cinq couleurs, créatures seulement' : 'Cinq couleurs, certains sorts seulement'
    return 'Cinq couleurs sous condition'
  }
  if (z.free === 0 && !z.conditional && !z.restricted && !z.paid && !z.resource) return 'Sans mana'
  if (/Sacrifice this land: Add \{/.test(text)) return 'Couleur contre sacrifice'
  if (every.some((a) => a.out.amount >= 2 && a.cost.mana === 0)) return 'Deux manas ou plus'
  if (every.some((a) => a.cost.mana > 0) && colors < bits(z.paid | z.free)) return 'Seconde couleur contre paiement'
  if (colors === 2 && (z.free & 32) && /deals? 1 damage to you/.test(text)) return 'Terrain douloureux'
  if (every.some((a) => a.restriction)) return 'Mana réservé (hors cinq couleurs)'
  if (e.kind === 'tapped') {
    if (/Gate/.test(type)) return 'Porte'
    if (/^Temple of/.test(card.name) && /scry 1/.test(text)) return 'Temple (regard)'
    if (/you gain 1 life/.test(text) && colors === 2) return 'Engagé avec gain de vie'
    if (colors >= 3) return 'Engagé trois couleurs'
    if (colors === 2) return 'Double engagé simple'
    if (cycling) return 'Une couleur, engagé à cycle'
    return colors ? 'Une couleur, engagé avec effet' : 'Incolore utilitaire'
  }
  if (['hasType', 'minOther', 'maxOther', 'minBasics'].includes(e.kind)) return 'Une couleur, entrée sous condition'
  if (colors >= 2) return 'Double dégagé avec contrepartie'
  if (colors === 1) return 'Une couleur, utilitaire'
  return 'Incolore utilitaire'
}
