# ManaTuner — Remédiation finale ASTRA

13 décembre 2026 · Candidat local construit depuis `3914039c4fbb2760f408c339ca57b2887367d398` et les modifications locales. Production de référence pour la publication et le repli immédiat · LOT 2, `dpl_ysyWVLcBL5rcP4KKeq25f5NF8WjY`.

**GO technique.** Le propriétaire a validé les corrections. La publication sur `main` attend son autorisation explicite. [Procédure et critères de repli](../deployment/NATIVE-DEPLOYMENT.md)

## Les 25 anomalies

| ID | Statut | Correction et preuve |
|---|---|---|
| F01 | Publiée · LOT 1 | Le LOT 1 a supprimé la courbe fictive de lancement et sa série fixe. Le code et le build qualifié confirment leur absence. La courbe des valeurs de mana du deck demeure. [LOT 1](REMEDIATION_LOT_01.md) |
| F02 | Publiée · LOT 2 | Résolution incomplète signalée, verdict suspendu et scénario de reprise couvert. |
| F03 | Publiée · LOT 2 | Quantités répétées agrégées par zone, y compris Compare et Post-board. |
| F04 | Publiée · LOT 2 | Commandants hors de la population à piocher, cas partenaire couvert. |
| F05 | Corrigée localement · LOT 3A | Saisie, brouillon, historique et partage alignés sur 1 000 caractères. Tests des bornes et du rechargement. |
| F06 | Publiée · LOT 2 | Accès couleur nul pour les hybrides impayables, testé sur simulation ensemencée. |
| F07 | Corrigée localement | Une même valeur initiale arrondie alimente score, tranche et conseil. La reprise gratuite et la décision payante à sept ont des seuils distincts. Plan d’ouverture hors modèle · efficacité indisponible et poids restants renormalisés. |
| F08 | Publiée · LOT 2 | Couleurs manquantes à zéro, alternatives hybrides et parité des exports. |
| F09 | Publiée · LOT 1 | Absence de sort et coût nul donnent des présentations distinctes. |
| S01 | Publiée · LOT 1 | Lockfile publié qualifié en recette précédente. L’audit actuel du candidat reste à exécuter. |
| S02 | Différée par le propriétaire | Compteur désactivé. |
| S03 | Corrigée localement | Génération masquée et transfert sous la même condition. Le nettoyage cible le dossier de sortie et le budget bloque toute map publique résiduelle. Probe de configuration 0–3 identifiants fictifs. |
| S04 | Durcie localement | Quatre workflows à droits `contents: read`, jeton de checkout non persisté, actions épinglées et suivies. Suppression du second job de publication inactif. Audit actuel et exécution GitHub du futur commit en attente. |
| R01 | Corrigée localement | Worker pour le résumé, le tempo par couleur et le détail exact. Réponses périmées écartées, calcul actif annulable, files priorisées, cache exact compatible entre budgets. |
| R02 | Corrigée localement | Résolution brute partagée entre analyse, terrains et producteurs. Casse normalisée, requêtes en cours mutualisées, délai nominal dépassé réessayable même suivi d’un 404 fuzzy. Les 404 sont distincts et une nouvelle analyse peut réessayer un nom. |
| R03 | Corrigée localement | Budget cumulé JS de 1 600 000 octets après prérendu, par route et dédupliqué. Le test dépasse la somme avec des fichiers sous leurs plafonds individuels. |
| O01 | Corrigée localement · LOT 3B | Signal de montage React et reprise manuelle, avec brouillon et historique conservés dans le scénario de chunk absent. |
| O02 | Corrigée localement | Réserve ouverte avec Entrée ou Espace, limite annoncée, focus conservé ou rendu au déclencheur, Échap et remise à zéro couverts. |
| O03 | Corrigée localement | Couleur de texte liée au thème et listes accessibles pour les couleurs, la courbe de mana et les indicateurs de santé et de terrains. |
| O04 | Corrigée localement | Une source produit HTML, JSON, RSS et sitemap. 65 fiches HTML/JSON, 30 entrées RSS et 100 routes de sitemap contrôlées. Commander Brackets indique 2025 dans les flux et la fiche. Les dates éditoriales non établies sont omises. |
| O05 | Corrigée localement | Marques de démarrage locales à valeurs fixes et procédure Vercel avec référence, contrôles et critères de retour arrière. Exercice distant en attente. |
| A01 | Corrigée localement | Même découverte Vitest en local et à la livraison, tests Node du navigateur et du budget inclus, raccourcis sans suite retirés. |
| A02 | Remédiation ciblée | Parsing unique et typé, population de terrains partagée, prédicat commun de bibliothèque, contrats de messages du worker et de résolution nommée. Refonte des sauvegardes hors de cette extraction. |
| A03 | Corrigée localement | Dépendance `react-hotkeys-hook` et modules sans appelant retirés après recherche des usages. Installation, typage et build réussis. |
| A04 | Corrigée localement | Prérequis Node 22 et npm alignés, liens principaux corrigés, archives locales identifiées, installation depuis un export propre. |

Preuves de publication antérieures pour F02, F03, F04, F06 et F08. [Rapport LOT 2](REMEDIATION_LOT_02.md)

## Qualification locale

| Contrôle | Résultat |
|---|---|
| Installation | Export propre des fichiers suivis et des ajouts nécessaires, Node 22.23.5, npm 11.19.1, `HUSKY=0 npm ci --offline --no-audit` à partir du cache dans l’export sans métadonnées Git. 539 paquets installés. |
| Lint, TypeScript, contrôle du diff | Réussis. |
| Vitest et tests Node | 954/954 dans 98 fichiers Vitest et 7/7 tests Node. Oracles indépendants et simulation d’un million de tirages exécutés, estimation 0,333285 pour un résultat exact de 1/3. |
| Build, prérendu et budget | 101/101 routes. Contrat HTML, cohérence des flux et 404 `noindex` vérifiés. Maximum de 1 150 582 octets pour 11 ressources JS sur Analyzer, plafond 1 600 000 octets. Zéro source map publique. |
| Accessibilité et recettes Chromium | 45 scénarios validés sur le même artefact. Le passage complet a réussi 44 scénarios et a expiré pendant l’attente de stabilisation d’un test axe. Après correction de cette attente, les six contrôles axe rejoués ont réussi. Les graphiques passent en clair et sombre à 390 px, avec alternatives textuelles vérifiées. |
| Audit npm | `npm audit --json --audit-level=high` sur le lockfile qualifié. Graphe complet · 17 avis modérés, 0 élevé, 0 critique. Avec `--omit=dev` · 0 avis. Les deux commandes ont réussi. |

Empreinte SHA-256 du manifeste trié des 160 fichiers du build · `bc15cb650d03bd9371aa2f90fb14dca99543c943feb1cb024a8151c11d8cf3ae`.

## Mesures avant et après

| Mesure locale | LOT 2 | Candidat |
|---|---:|---:|
| Fixture Scryfall froide, réponse simulée, après ouverture de Castability | 3 appels, et 4 avec la variante en minuscules selon ASTRA | 1 collection, aucun GET nominal |
| Latence médiane de la première minuterie UI pendant l’exact froid | 2 300,2 ms | 0,1 ms |
| Retour médian du calcul exact froid | 2 299,4 ms | 2 326,4 ms |
| Retour médian du calcul exact chaud | <0,1 ms | 0,2 ms |
| JS initial de l’accueil, brut | 1 054 508 octets | 1 042 667 octets · −1,13 % |
| JS initial Analyzer, brut | 1 162 423 octets | 1 150 582 octets · −1,02 % |

Chronométrage Chromium, trois mesures isolées par version sur la fixture ASTRA de 60 cartes, 10 terrains G et 10 U dégagés, 4 terrains W engagés, `{4}{U}{G}` au tour 6 sur le play et sans accélération. À 50 000 états, le moteur refuse sur les deux versions. À 1 000 000, `p2=0,2942665184371142` et 96 442 historiques dans les deux cas. Les latences locales varient avec la charge. Le gain mesuré concerne le temps rendu à l’interface. Le temps de calcul froid reste du même ordre. Aucun trafic de mesure envoyé à Scryfall. [Relevé brut des six essais](../history/REMEDIATION-2026-12-13-PERFORMANCE.json)

## Revue simulée du mulligan par les six personas

- **Curieux** · Le score attendu nomme la décision initiale.
- **Régulier** · L’efficacité indisponible est visible sur la main concernée.
- **Tacticien** · Le seuil après la première reprise reste identifiable.
- **Grinder** · La classe de qualité suit le score numérique et les graines restent reproductibles.
- **Architecte** · Le calcul explicite la renormalisation des critères et conserve les oracles des plans pris en charge.
- **Capitaine de Table** · La décision initiale intègre le mulligan gratuit multijoueur.

Le build servi sur le port 4189 correspond octet pour octet au HTML Analyzer de l’artefact qualifié. Il est ouvert dans Google Chrome pour validation visuelle.

## Points ouverts

- Les contrôles GitHub et Vercel porteront sur le commit publié après autorisation. Les 17 avis modérés concernent l’outillage de développement.
- La recette de repli distante reste à faire lors d’une publication autorisée. Les marques de démarrage sont locales et l’état des alertes hébergées est inconnu.
- Certains coûts et plans demeurent hors modèle. La recette automatisée sur viewports simulés complète la validation visuelle à réaliser dans Chrome.

[Analyseur du candidat local](http://127.0.0.1:4189/analyzer)
