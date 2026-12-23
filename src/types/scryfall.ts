export interface ScryfallCardFace {
  name: string
  /** Name on the card itself when it is not in English. */
  printed_name?: string
  mana_cost?: string
  type_line: string
  oracle_text?: string
  colors?: string[]
  image_uris?: {
    small?: string
    normal?: string
    large?: string
    png?: string
    art_crop?: string
    border_crop?: string
  }
}

export interface ScryfallCard {
  id: string
  name: string
  /** Name on the card itself when it is not in English. */
  printed_name?: string
  /** Popularity in Commander: 1 is the most played card. */
  edhrec_rank?: number
  mana_cost?: string
  cmc: number
  type_line: string
  oracle_text?: string
  colors: string[]
  color_identity: string[]
  produced_mana?: string[]
  keywords?: string[]
  layout: string
  set: string
  collector_number?: string
  set_name?: string
  rarity: string
  image_uris?: {
    small?: string
    normal?: string
    large?: string
    png?: string
    art_crop?: string
    border_crop?: string
  }
  card_faces?: ScryfallCardFace[]
  prices?: {
    usd?: string
    usd_foil?: string
    eur?: string
    eur_foil?: string
  }
  legalities?: {
    standard?: string
    pioneer?: string
    modern?: string
    legacy?: string
    vintage?: string
    commander?: string
  }
}
