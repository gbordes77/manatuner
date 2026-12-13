# ManaTuner — Decision Experience

Roadmap produit validée le 13 décembre 2026. Compare devient le cœur de la prise de décision. Chaque lot doit apporter un bénéfice perceptible aux joueurs et préserver les garanties mathématiques obtenues avec ASTRA. Le Master Plan distinguera la priorité stratégique de chaque lot de l’ordre d’implémentation dicté par les dépendances.

## Roadmap

| Lot                             | Priorité   | Effort | Périmètre                                                                                                                                                          |
| ------------------------------- | ---------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 — Comparaison et décision     | Critique   | L      | Comparaison estimée avec des hypothèses compatibles, préservation des comparaisons exactes, anticipation des limitations et Health Score relié aux sorts concrets. |
| 2 — Compréhension immédiate     | Très haute | M      | Simplification du parcours mobile, réduction de la surcharge cognitive, amélioration du parcours Commander et clarification des liens de partage.                  |
| 3 — Partage et reproductibilité | Haute      | L      | Visuel avant/après partageable, export des paramètres réellement utilisés, reproductibilité du post-board, versionnement des exports et changelog.                 |
| 4 — Expertise et Commander      | Ciblée     | L      | Détail des accélérateurs modélisés, reproductibilité des simulations de mulligan et validation facultative de l’identité couleur.                                  |

## Objectifs produit

Repères historiques sur 100 · août **81** (meilleur résultat historique), septembre **64,4**, décembre **73,89**. Les conditions des audits historiques diffèrent. Les cibles internes sont **80/100** au minimum, **83/100** pour un très bon résultat et **86,7/100** pour l’objectif ambitieux. Ces scores proviennent d’évaluations par personas simulés. La validation humaine doit confronter leurs constats aux usages de véritables joueurs. Réaudit produit de décembre (archive locale `PERSONA_AUDIT_2026-12-13.md`)

| Persona  | Décembre /5 | Objectif ambitieux /5 |
| -------- | ----------: | --------------------: |
| Léo      |        3,17 |                  4,00 |
| Sarah    |        4,17 |                  4,50 |
| Karim    |        3,83 |                  4,50 |
| Natsuki  |        3,50 |                  4,00 |
| David    |        4,00 |                  4,50 |
| Thibault |        3,50 |                  4,50 |

## Prochaine mission · Master Plan

Mener une mission unique de conception fonctionnelle et technique avec **Astra 6.3 High**, sans écrire de code applicatif. Le document servira de référence commune aux quatre lots et devra définir les éléments suivants.

- Le parcours utilisateur cible et les maquettes des principaux écrans.
- L’architecture de Compare exact et estimé, et le contrat mathématique de comparabilité.
- Le contrat de reproductibilité des analyses et les données à prévoir dès le lot 1 pour les exports du lot 3.
- La cohérence entre les quatre lots, leurs dépendances et l’ordre d’implémentation qui en découle.
- Les critères d’acceptation de chaque lot et les avis distincts des [six personas canoniques](../personas/mtg-player-personas.md) sur les solutions envisagées.

## Répartition des missions

| Mission                                         | Modèle    | Raisonnement |
| ----------------------------------------------- | --------- | ------------ |
| Master Plan de Decision Experience              | Astra 6.3 | High         |
| Implémentation lot 1 · Compare                  | Sol 6.2   | High         |
| Implémentation lot 2 · UX                       | Sol 6.2   | Medium       |
| Implémentation lot 3 · Partage                  | Sol 6.2   | Medium       |
| Implémentation lot 4 · Expertise                | Sol 6.2   | High         |
| Commit, push et publication, après autorisation | Sol 6.2   | Low          |
| Réaudit final des six personas                  | Astra 6.3 | High         |

Travailler en mono-agent, utiliser Graphify pour les analyses d’impact et réutiliser les six personas canoniques. Prévoir des validations ciblées pour chaque lot et le réaudit des six personas à la fin.

## Chantiers parallèles

- **ASTRA · 89/100.** Chantier technique clôturé. Préserver ses acquis pendant la mise en œuvre de Decision Experience. Validation finale (archive locale `../audits/ASTRA_FINAL_VALIDATION.md`)
- **Acquisition.** Mener en parallèle une communication ciblée auprès des joueurs.
- **Validation humaine.** Démarrer des sessions avec de véritables joueurs pour confronter les résultats des personas aux usages observés.
