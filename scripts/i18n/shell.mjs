/** French texts of `index.html`, applied to the French snapshots by `scripts/prerender.mjs`. */
export const FRENCH_SHELL = {
  'Enable JavaScript and reload this page to use ManaTuner’s deck analyzer.':
    'Activez JavaScript et rechargez cette page pour utiliser l’analyseur de deck ManaTuner.',
  'ManaTuner startup recovery': 'Reprise du démarrage de ManaTuner',
  'Reload ManaTuner': 'Recharger ManaTuner',
  'LLM instructions (llms.txt)': 'Instructions pour les IA, en anglais (llms.txt)',
  'LLM full reference (llms-full.txt)':
    'Référence complète pour les IA, en anglais (llms-full.txt)',
  'Free MTG mana estimates with explicit model limits, supported rocks and dorks, and a description of random opening hands.':
    'Estimations de mana MTG gratuites, avec les limites de chaque modèle, les cailloux et dorks pris en charge et une description de mains de départ au hasard.',
  'Any (browser-based)': 'Tous (dans le navigateur)',
  'Requires a modern browser with JavaScript enabled':
    'Demande un navigateur récent avec JavaScript activé',
  'Explore mana estimates, supported exact goldfish potential, and simulated opening hands. Mana rocks and dorks are included only where the selected model supports them. Results do not predict match wins.':
    'Explorez les estimations de mana, le potentiel exact en goldfish et des mains de départ simulées. Les cailloux et les dorks ne comptent que si le modèle choisi les prend en charge. Les résultats ne prédisent pas de victoires.',
  'Castability analysis with hypergeometric probabilities':
    'Chances de lancer chaque sort, par la loi hypergéométrique',
  'Post-board analysis with sideboard swap editor':
    'Analyse après side, avec un éditeur d’échanges',
  'Creature-aware mana sources (Cavern of Souls modeling)':
    'Sources réservées aux créatures (comme Caverne des âmes)',
  'Mana acceleration detection (13 ramp types, K=3 engine)':
    'Détection du ramp (13 types, moteur K=3)',
  'Opening hand simulator (10,000 hands by default)':
    'Simulateur de mains de départ (10 000 mains par défaut)',
  'Land breakdown and color production matrix': 'Détail des terrains et des couleurs produites',
  'Export analysis as PNG, PDF, JSON or CSV': 'Export de l’analyse en PNG, PDF, JSON ou CSV',
  'Land and colored source draw calculators in English and French':
    'Calculateurs de terrains et de sources de couleur en anglais et en français',
  'Deck analysis runs in your browser without an account':
    'Analyse de deck dans votre navigateur, sans compte',
}

/** Runs in the page: translate the texts that React does not own. */
export function translateShell(texts) {
  const root = document.getElementById('root')
  const outside = (node) => !root.contains(node)
  for (const element of document.querySelectorAll('noscript, #mt-boot-recover')) {
    const text = element.textContent.trim()
    if (texts[text]) element.textContent = texts[text]
  }
  for (const element of document.querySelectorAll('[aria-label], link[title]')) {
    for (const name of ['aria-label', 'title']) {
      const text = element.getAttribute(name)
      if (outside(element) && texts[text]) element.setAttribute(name, texts[text])
    }
  }
  const walk = (value) =>
    typeof value === 'string'
      ? (texts[value] ?? value)
      : Array.isArray(value)
        ? value.map(walk)
        : value && typeof value === 'object'
          ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, walk(item)]))
          : value
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    if (script.textContent.includes('#software"'))
      script.textContent = JSON.stringify(walk(JSON.parse(script.textContent))).replace(
        /</g,
        '\\u003c'
      )
  }
}
