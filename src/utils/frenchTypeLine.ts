/** Card types as printed on French cards. Subtypes are left out: they have no list on this device. */
const TYPES: Record<string, string> = {
  Artifact: 'Artefact',
  Battle: 'Bataille',
  Creature: 'Créature',
  Enchantment: 'Enchantement',
  Instant: 'Éphémère',
  Land: 'Terrain',
  Planeswalker: 'Planeswalker',
  Sorcery: 'Rituel',
  Kindred: 'Apparenté',
  Tribal: 'Tribal',
}
const SUPERTYPES: Record<string, string> = {
  // i18n-ignore: already French
  Basic: 'de base',
  Legendary: 'légendaire',
  Snow: 'neigeux',
}

/** `Legendary Artifact Creature — Golem` → `Créature-artefact légendaire`. */
export function frenchTypeLine(typeLine: string): string {
  return typeLine
    .split(' // ')
    .map((face) => {
      const words = face.split('—')[0].trim().split(/\s+/)
      const types = words.map((word) => TYPES[word]).filter(Boolean)
      const supertypes = words.map((word) => SUPERTYPES[word]).filter(Boolean)
      if (!types.length) return ''
      // French cards print the main type first: « Créature-artefact », « Créature-enchantement ».
      const [main, ...rest] = types.includes('Créature')
        ? ['Créature', ...types.filter((type) => type !== 'Créature')]
        : types.includes('Terrain')
          ? ['Terrain', ...types.filter((type) => type !== 'Terrain')]
          : types
      const name = [main, ...rest.map((type) => type.toLowerCase())].join('-')
      const agree = (word: string) =>
        word === 'neigeux' && main === 'Créature' ? 'neigeuse' : word
      return [name, ...supertypes.map(agree)].join(' ')
    })
    .filter(Boolean)
    .join(' // ')
}
