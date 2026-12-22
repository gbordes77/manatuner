# ManaTuner 2.8.0 · Validation indépendante du 13 décembre 2026

**GO local pour publication.** Le statut distant et les résultats sur le domaine public sont établis séparément après le push. Base vérifiée sur main, origin/main, GitHub et Vercel, `079b7499e86722341c316f4751a777a8f312f473`.

## Ce que le joueur peut décider

[Decision Experience](DECISION_EXPERIENCE_IMPLEMENTATION.md) relie le diagnostic de la bibliothèque à un changement de liste et au paiement d’un sort. [Advanced](advanced/DECISION_EXPERIENCE_ADVANCED_IMPLEMENTATION.md) ajoute la date des poses, deux plans de réserve, l’import de recettes et le rejeu par graine. Les liens #d= transportent liste, nom et onglet. Le JSON privé inclut les révisions. La restauration recalcule les résultats.

Le [réaudit simulé des six profils](advanced/DECISION_EXPERIENCE_ADVANCED_PERSONAS.md) passe de 73,89 à 81,67 puis 82,78 sur 100. Sarah et David perdent chacun 0,17 sur 5 depuis la première étape. La couverture exacte et la transmission du protocole restent des freins. Sept visites Chrome ont été rejouées sur le candidat corrigé sans réattribuer les notes. Aucun participant humain.

## Anomalies corrigées pendant la qualification

- Deux sauvegardes sans cartes pouvaient interrompre Compare. Le résumé reste lisible et le calcul par sort invite à réanalyser. Test de composant sur deux historiques minimaux.
- Le plan saisi pouvait employer une autre face que le résultat résolu. L’export sans échange conserve la liste résolue. Le rejeu avec échange reconnaît les alias documentés, dont Agadeem, et refuse une carte étrangère ou une cible absente.
- Une source incolore omise donnait un faux zéro dans le pool. Pour {C}, les dix painlands sont complétés si le contrat concorde. Un filtre non vérifié rend le résultat indisponible. Contrôle combinatoire sur 20 sources dans 60 cartes.
- Un delta de 0,65 point pouvait apparaître comme 0,7 avec une marge de 0,69. Écran et PNG affichent désormais deux décimales et utilisent la même borne supérieure pour le verdict.
- Le flux publié s’arrêtait à 2.7.8. La nouvelle entrée anglaise et celle du changelog concordent. Les manifestes, la version visible et les métadonnées indiquent 2.8.0. Node est limité à ^22.12.0.

## Contrôle mathématique

[Contrat, familles et limites](advanced/DECISION_EXPERIENCE_TEMPO_MODEL.md) · [Oracles](advanced/oracles.md) · [Programme combinatoire](decision-evidence/oracle.py)

| Sort et tour                  | Référence A → B en %              | Simulation tempo A → B en % | B − A en points avec borne à 95 % |
| ----------------------------- | --------------------------------- | --------------------------- | --------------------------------- |
| Burn · Eidolon T2             | physical-v1 82,421159 → 79,570826 | 82,27 → 79,35               | −2,92 ± 0,53                      |
| Dimir · Enduring Curiosity T4 | pool-v1 60,018240 → 64,726872     | 58,39 → 63,33               | +4,94 ± 0,67                      |
| Rakdos · Thoughtseize T1      | pool-v1 96,017436 → 95,172650     | 91,70 → 90,04               | −1,66 ± 0,41                      |

Le calcul physique exact se limite aux paiements admis. Le pool estime la disponibilité en supposant les couleurs immédiatement utilisables. Le tempo simule 10 000 paires de tirages de graine 20261213, sur le play, sept cartes, sans mulligan ni ramp. Il recherche une séquence de poses légales en connaissant les pioches et suppose les points de vie disponibles. Un terrain engagé pioché au dernier tour explique une partie de l’écart. Aucune de ces trois mesures n’exige la pioche du sort. Une politique en information cachée poserait une autre question. Le Health Score reste heuristique.

Les six valeurs historiques recalculées depuis les nouveaux exports par math.comb diffèrent au plus de 1,43 × 10⁻¹⁴ point. Toutes les lignes de référence et les simulations reproduisent les exports Advanced. Les 21 tests tempo inclus dans Vitest ont aussi été exécutés isolément, dont 576 ordres exhaustifs, A/A, inversion, ordre de liste, terrains conditionnels, mêmes couleurs à temporalité différente, zéro, inconnue, absence d’exigence, caches et refus de budget. Mesure ponctuelle du moteur seul sur Burn, Dimir et Rakdos, respectivement 35,25, 27,32 et 18,74 ms.

La borne ne couvre que l’échantillonnage. Limites de 250 cartes, T8, 50 000 états et 20 secondes. Une interruption ou un dépassement ne fournit aucun delta partiel. Les fetchlands et les effets dépendant de la table restent hors contrat tempo.

## Preuves locales

- Installation isolée issue de la base Git et des seuls fichiers retenus. Node 22.23.5, npm ci, 539 paquets. npm run build:vercel réussi après remplacement de replaceAll dans un nouveau test incompatible avec la cible TypeScript.
- ESLint et TypeScript sans erreur, Vitest 1 014/1 014, scripts Node 7/7. Audit npm complet avec 17 alertes modérées, aucune haute ou critique. npm audit --omit=dev sans alerte.
- 101 routes prérendues, métadonnées, flux, fichiers locaux et 404 noindex conformes. Budgets JavaScript respectés, worker tempo de 11 043 octets, aucune source map publique.
- Chromium livraison 45/45, dont axe, clavier, focus et contrastes. Audit Chromium et WebKit 136/136 avec fixtures, dont réseau et stockage dégradés, annulations, résultats périmés, historique, partage, recettes malformées, thèmes et mobile. Performance en série 32/32, chargement initial en 327 et 321 ms, analyse de 100 cartes en 87 et 99 ms respectivement. Les tests de mémoire se recoupent entre les suites.
- Firefox Playwright 1543 non qualifié. Les deux lancements ont échoué avant navigation avec « Could not find profile folder ». Aucune conclusion fonctionnelle sur Firefox.
- Google Chrome de 390 à 1 600 px, thèmes clair et sombre. Copie du lien de partage mobile, PNG et JSON Compare, historique séparé, deux Roiling Vortex contre deux Searing Blaze, restauration post-board à résultats identiques, Atraxa 99+1 et partenaires 98+2. Mulligan duel et pod de graine 347 reproduits octet pour octet. Aucun appel au compteur ni à Sentry observé.

## Périmètre et repli

Les composants, les schémas de comparaison et les tests des deux missions sont imbriqués. Un commit commun évite de reconstruire un état intermédiaire. Les rapports des deux étapes décrivent leurs instantanés respectifs. Les archives ASTRA, historiques de session et travaux indépendants sont exclus.

SHA-256 des sources `6efa066a6fbe0a5b5fb859706596e0ab1aae36b2bed0af524b75b43d134d2beb` et du build local `374b6e44817e79f2cc8bb1ccc0e3609ee2ecaf0d3a9adb2f1a6d7bbdaad6e9a3`. Même méthode que la [qualification Advanced](advanced/DECISION_EXPERIENCE_ADVANCED_QUALIFICATION.md).

Publication par un seul push sur main et intégration native. [Procédure de repli](../deployment/NATIVE-DEPLOYMENT.md) en cas d’incident critique, via Instant Rollback dans Vercel vers `dpl_DU3Zi5nWw7AKVrywc57Mh1RMyXKa` vérifié READY, SHA de base ci-dessus. Recontrôler l’éligibilité, les alias, le domaine www.manatuner.app, Analyzer, Compare et la confidentialité. Documenter la divergence éventuelle avec main. Aucune réécriture Git.

## Vérification après publication · annexe locale

**GO production le 13 décembre 2026.** [Rapport autonome](RELEASE_2_8_0_FINAL.html) · [Site public](https://www.manatuner.app/) · [Changelog](https://www.manatuner.app/changelog.json)

- Commit unique [2342ecdc7aefd58cca089e6fbd5886be757ab20b](https://github.com/gbordes77/manatuner/commit/2342ecdc7aefd58cca089e6fbd5886be757ab20b) sur main, intitulé « feat: release ManaTuner 2.8.0 with Decision Experience and tempo-aware analysis ». Un push et un déploiement natif. Aucun repli. Vercel a refusé la lecture de la liste des candidats au rollback (HTTP 403). La référence précédente est vérifiée, son éligibilité instantanée reste à confirmer dans le tableau de bord.
- [GitHub Actions 49116021049](https://github.com/gbordes77/manatuner/actions/runs/49116021049) terminé avec succès sous Node 22.23.5. Le journal confirme 1 014 tests Vitest, 7 scripts, 101 routes et 45 scénarios Chromium. Les 46 fichiers JS de dist/assets de l’artefact Linux et le flux sont identiques octet pour octet à ceux du build local, zéro .map dans l’artefact. Avertissement de migration du runtime de certaines actions GitHub, distinct de la version Node utilisée pour le projet.
- Vercel `dpl_2ZLBmfc5B5yxUJ6VSEiM7AvC1pHJ` READY sur ce SHA. Le journal confirme le passage de Node 26.x à 22.x, sans préciser la version corrective. Alias www.manatuner.app, manatuner.app et manatuner-pro.vercel.app. L’accueil, /analyzer et le flux répondent en HTTP 200. Le flux et les six modules contrôlés (entrée, Analyzer, CompareChange, CompareView, workers tempo et mulligan) concordent par SHA-256 avec le candidat.
- Chrome sur le domaine public, cinq contextes successifs, clair et sombre. Accueil mobile 390 px, import de liste, Health Score, version visible, ouverture et fermeture de Compare puis copie du lien. Dimir et Rakdos en estimation, Burn en exact, trois simulations tempo. Toutes les lignes exportées correspondent aux références. Restauration post-board identique et mulligan d’Atraxa rejoué en pod avec export inchangé. Aucun échec de ressource, erreur JavaScript ou appel au compteur ou à Sentry observé sur ces parcours. Les partenaires 98+2 et le mulligan duel ont été vérifiés localement.
