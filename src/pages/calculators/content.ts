import type { Language, Topic } from './routes'

type Page = {
  title: string
  headline: string
  description: string
  label: string
  question: string
  answer: string
  next: string
  imageAlt: string
}

export const content: Record<Language, Record<Topic, Page>> = {
  en: {
    lands: {
      title: 'MTG Land Calculator for 40 & 60 Cards | ManaTuner',
      headline: 'How many lands should I play?',
      description:
        'Compare 23 vs 24 lands in 60 cards or 16 vs 17 in Draft. See the odds of drawing enough lands by your chosen turn, on the play or draw.',
      label: 'Land calculator',
      question: 'Is a 17th land worth the cut in Draft?',
      answer:
        'Pick the turn when missing a land hurts most. In a 40-card Draft or Sealed deck with a key four-drop, test 16 against 17 lands on turn four. Then look at the spell you would cut. The extra land helps you make the drop, but it takes up a slot that could have been a threat.',
      next: 'A tapped land counts here even when it delays your spell. Check the actual costs and timing in the deck analyzer.',
      imageAlt: 'ManaTuner land calculator. Compare 23 and 24 lands in a 60-card deck.',
    },
    sources: {
      title: 'MTG Colored Mana Source Calculator | ManaTuner',
      headline: 'How many colored sources do I need?',
      description:
        'Compare the odds of drawing one, two or three sources of the same color. Test double blue by turn two and see why Karsten’s benchmark differs.',
      label: 'Colored sources',
      question: 'Can I hold up Counterspell on turn two?',
      answer:
        'Start with double blue. Count each land that produces blue once, even if it can also produce black. Swap a nonblue land for an Island, keeping the total land count fixed. Two blue sources in the cards you saw may still leave you short if one enters tapped on turn two.',
      next: 'Check the spell in Castability for timing and payment. Then check what the swap costs your other colors.',
      imageAlt: 'ManaTuner source calculator. Draw two blue sources by turn two.',
    },
    commander: {
      title: 'Commander Land Calculator for EDH Decks | ManaTuner',
      headline: 'How many lands in Commander?',
      description:
        'Test 36 vs 37 lands for your fourth land drop in Commander. Compare a 99 or 98-card library, choose your first draw and separate ramp from lands.',
      label: 'Commander lands',
      question: 'Can a mana rock replace a land?',
      answer:
        'A two-mana rock cannot get a one-land hand to two lands by itself. Start with the fourth land drop, then test your commander with the ramp you can actually cast. With one commander, 99 cards are drawable. Two commanders leave 98. In a regular multiplayer pod, include the turn-one draw.',
      next: 'Mark each commander in a Commander section. Select the turn-one draw in Castability and Multiplayer in Mulligan for a regular pod. Check the colored cost separately from total mana.',
      imageAlt:
        'ManaTuner Commander calculator. Compare 36 and 37 lands with 99 cards in the library.',
    },
  },
  fr: {
    lands: {
      title: 'Calculateur de terrains MTG · 40 ou 60 cartes | ManaTuner',
      headline: 'Combien de terrains jouer à Magic ?',
      description:
        'Comparez 23 ou 24 terrains sur 60 cartes, ou 16 et 17 en Draft. Calculez vos chances de piocher assez de terrains au tour voulu, avec ou sans pioche au tour 1.',
      label: 'Calculateur de terrains',
      question: 'Le 17ᵉ terrain vaut-il une carte en Draft ?',
      answer:
        'Choisissez le tour où manquer un terrain vous coûte le plus cher. En Draft ou en Paquet scellé de 40 cartes, si votre meilleure créature coûte quatre manas, comparez 16 et 17 terrains au tour 4. Regardez ensuite le sort à retirer. Le terrain supplémentaire facilite votre quatrième pose au prix d’une menace potentielle.',
      next: 'Un terrain engagé compte dans la pioche même s’il retarde votre sort. Vérifiez le coût et le tour du sort dans l’analyseur de deck.',
      imageAlt: 'Calculateur ManaTuner. Comparer 23 et 24 terrains dans un deck de 60 cartes.',
    },
    sources: {
      title: 'Calculateur de sources de mana coloré MTG | ManaTuner',
      headline: 'Combien de sources de mana coloré faut-il ?',
      description:
        'Testez vos chances de piocher une, deux ou trois sources de la même couleur. Comparez deux bases de mana pour avoir double bleu au tour 2.',
      label: 'Sources de mana',
      question: 'Puis-je garder deux bleus pour Contresort au tour 2 ?',
      answer:
        'Comptez chaque terrain qui produit du bleu une fois, même s’il peut aussi produire du noir. Remplacez un terrain qui ne produit pas de bleu par une Île, à nombre de terrains constant. Même avec deux sources bleues parmi les cartes vues, une arrivée engagée au tour 2 peut empêcher de lancer Contresort.',
      next: 'Vérifiez le paiement du sort dans l’onglet Chances de lancer. Regardez ensuite ce que cet échange coûte à vos autres couleurs.',
      imageAlt: 'Calculateur ManaTuner. Piocher deux sources bleues au tour 2.',
    },
    commander: {
      title: 'Combien de terrains en Commander ? Calculateur EDH | ManaTuner',
      headline: 'Combien de terrains en Commander ?',
      description:
        'Comparez 36 et 37 terrains en Commander. Testez votre quatrième pose avec 99 ou 98 cartes à piocher et distinguez les terrains des accélérateurs.',
      label: 'Terrains en Commander',
      question: 'Un caillou peut-il remplacer un terrain ?',
      answer:
        'Avec un seul terrain de base et aucun autre mana, un artefact à deux manas ne vous aide pas à démarrer. Testez la quatrième pose, puis le coût du commandant avec les accélérateurs jouables. Un commandant laisse 99 cartes en bibliothèque, deux en laissent 98. À une table multijoueur classique, comptez la pioche du premier tour.',
      next: 'Indiquez chaque commandant dans une section « Commandant ». À plusieurs, activez la pioche au premier tour dans Chances de lancer et le mode Multijoueur dans Mulligan. Vérifiez les couleurs requises en plus du coût total.',
      imageAlt:
        'Calculateur Commander ManaTuner. Comparer 36 et 37 terrains sur 99 cartes à piocher.',
    },
  },
}
