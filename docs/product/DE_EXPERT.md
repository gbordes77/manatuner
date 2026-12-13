# Expertise et Commander • contrat de conception

- Thibault ouvre Castability → contrôle facultatif sur la liste active, commandant(s) compris et réserve exclue. Les couleurs de production ne prouvent jamais l’identité. Le contrôle utilise les objets Scryfall entiers, y compris les terrains, via la résolution mutualisée. Une absence, une association inconnue ou un choix de couleur non représenté doit rester explicite.
- David ouvre les détails de ramp → profils réellement envoyés, restrictions du modèle exact et limites des approximations visibles. Aucune modification du moteur de probabilité.
- Natsuki choisit le budget et la graine → simulation reproductible, précision brute exportée et séparation du score de la fréquence. Karim peut changer de graine pour vérifier la sensibilité du résultat. Sarah et Léo conservent le démarrage automatique, sans nouvel écran obligatoire.
- Validation prévue par fixtures de cartes, rejeu déterministe et tests historiques d’annulation. Le contrôle d’identité ne vérifie ni bans ni légalité globale.

## Comportement livré

### Identité

Dans Castability, « Check color identity » vérifie sur demande les noms actifs après échanges. La commande réutilise le cache et le regroupement des requêtes de l’analyse. Les noms manquants peuvent être envoyés à Scryfall. Une nouvelle liste active invalide le contrôle et interrompt une requête en cours. Les partenaires standard, les variantes Partner de même famille reconnue, les noms réciproques « Partner with » et Choose a Background avec Background sont reconnus par texte Oracle. Toute autre association reste inconnue.

L’identité vient de `color_identity` de la carte entière. Le service fait confiance au calcul de Scryfall pour les symboles, les indicateurs et les faces. Il ajoute les restrictions liées aux types de terrain de base. Un tableau vide signifie incolore. Une identité absente ou invalide, une correspondance approximative ou un choix de couleur avant partie non traité donnent « Unknown » sauf si une autre infraction certaine est déjà connue. « Incompatible » liste les couleurs hors identité et les inconnues restent visibles. « Compatible » porte uniquement sur les identités contrôlées. « Not checked » est l’état initial. Le statut ne vérifie ni l’éligibilité du commandant ni les restrictions de tournoi. Une nouvelle vérification peut changer avec les données Oracle.

Références consultées le 13 décembre 2026 · [format officiel](https://magic.wizards.com/en/formats/commander), [identité et types de terrain](https://magic.wizards.com/en/news/feature/commander-masters-release-notes), [variantes Partner](https://magic.wizards.com/en/news/feature/teenage-mutant-ninja-turtles-release-notes).

### Accélérateurs

« Which sources count? » expose les profils de la bibliothèque, le nombre d’exemplaires, le type, la production brute, le délai et la politique d’activation. Les résultats restent agrégés. L’éligibilité exacte est partagée avec le moteur via `producerActivationIssue`. Même une activation éligible reste soumise au reste du deck et au budget.

| Cas                                                              | Frontière du modèle                                                                        |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Sol Ring                                                         | Activation auditée, deux manas incolores.                                                  |
| Llanowar Elves, Elvish Mystic, Fyndhorn Elves, Birds of Paradise | Activations auditées, délai d’un tour.                                                     |
| Arcane Signet                                                    | Estimation toutes couleurs susceptible de surestimer les options hors identité.            |
| Talismans                                                        | Profil partiel, coût en points de vie ignoré.                                              |
| Cultivate, Farseek, Nature’s Lore, Three Visits                  | Profil seulement s’il est reconnu. Pas de recherche de cible réelle dans cette estimation. |
| Chromatic Lantern, Prismatic Omen                                | Fixation universelle omise, la Lantern dispose d’un profil propre de rock.                 |
| MDFC marquée dans les métadonnées de terrain                     | Profil terrain, sans choix entre lancer un sort et jouer un terrain.                       |

### Simulation

Le fichier local `manatuner-mulligan-v1.json` contient la liste complète. Il ne faut le transmettre qu’en connaissance de cause. Le champ `schema` vaut `manatuner/mulligan/v1`, `model` vaut `london-bellman-v1` et `rng` vaut `mulberry32`. La révision de la liste est matérialisée par la copie intégrale et ordonnée de `input.cards` soumise au worker, avec zones et métadonnées. `input` conserve aussi `seed` (entier 0 à 4294967295), `archetype`, `multiplayer` et `iterations` par taille. `assumptions` rappelle le plan à quatre tours, les pioches d’exemple, les mulligans gratuits et l’arrêt à quatre cartes. Le score repose uniquement sur les observations de la main. Aucun réglage Castability ne pilote ce calcul.

`result.distributions` donne des fréquences entre 0 et 1 par classe. `result.policyValues` donne les espérances empiriques sans arrondi en points sur 100. Les champs historiques restent arrondis au plus proche. Les minima entiers affichés prennent le plafond du seuil brut pour que la main atteigne réellement la valeur de continuation. Pour une fréquence proche de 50 %, la marge indicative affichée vaut 1,96 × √(0,25/n), convertie en points de pourcentage. Elle décrit le seul bruit d’échantillonnage, sans intervalle pour la qualité du modèle ou les seuils.

Pour rejouer, ouvrir la même liste dans le même ordre, sélectionner le même archétype, la même règle et la même précision, puis « Replay & export » → « Run seed ». « New seed » produit un autre échantillon. Le fichier ne se réimporte pas dans l’interface. En cas de changement des données externes, utiliser l’instantané dans la même version du service pour un rejeu hors interface.

```ts
const { cards, seed, multiplayer, archetype, iterations } = record.input
const replay = analyzeWithArchetype(cards, archetype, iterations, { seed, multiplayer })
```

## Preuves ciblées locales

- ESLint ciblé et TypeScript sans diagnostic. Vitest sur decisionExpert, mulligan, lot-02-castability, physicalMana et acceleratedAnalytic · 107 tests passés dans 11 fichiers.
- Scénario reproductible dans `tests/e2e/core-flows/decision-expert.spec.js` · fixtures Scryfall, liste synthétique de 100 cartes volontairement hors singleton, Atraxa WUBG compatible sur le seul axe couleur, profil partiel Lantern et Signet, deux exports rigoureusement identiques à graine zéro et 10 000 tirages par taille. Passé sur Vite local dans Chromium 1440 × 900 et WebKit 390 × 844. Firefox 1543 échoue avant navigation, « Could not find profile folder », également avec TMPDIR=/private/tmp. Ces essais de développement ne remplacent pas la qualification du build intégré.
