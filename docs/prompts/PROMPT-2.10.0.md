# Mission ManaTuner 2.10.0 · un seul chiffre par sort, partout

Tu travailles dans `/Volumes/DataDisk/_Projects/Project Mana base V2` (React 18, TypeScript, Vite, MUI, Vitest, Playwright). Production : https://www.manatuner.app en 2.9.1, commit `97385f6`. Réponds-moi en français, simplement. Code, commentaires et commits en anglais.

## Objectif

Un joueur doit voir **le même chiffre pour le même sort** sur tous les écrans, avoir un chiffre pour presque toutes ses cartes, et ne jamais recevoir un conseil absurde. On corrige et on retire. On n'ajoute aucun écran.

## Déroulement · d'une seule traite

1. Les cinq lots, à la suite.
2. La validation technique complète.
3. Une nouvelle analyse des six profils, comparée à celle du 23 décembre.
4. Si rien de grave ne ressort : commit, push sur GitHub, mise en ligne par Vercel et contrôle du site public.
5. Le compte rendu final.

**Ne t'arrête pas entre les étapes et ne me pose aucune question.** Je ne serai pas devant l'écran. Devant un choix, prends l'option la plus simple qui respecte ce document, note-la dans le compte rendu et continue. Si un point secondaire te bloque vraiment, laisse-le de côté proprement, dis-le et passe au suivant.

Tiens à jour `docs/product/LOT-2.10.0-COMPTE-RENDU.md` après chaque lot : si la conversation est coupée ou résumée, tu reprends de là.

Le périmètre est déjà décidé. Ne refais pas d'audit avant de coder et ne rouvre pas les choix ci-dessous, sauf si le code les contredit. Dans ce cas, applique la plus petite correction et explique-la.

## À lire d'abord

1. `AGENTS.md` (prioritaire sur `CLAUDE.md`), puis le haut de `HANDOFF.md`.
2. `docs/product/PERSONA_AUDIT_2026-12-23.md` : les constats d'où vient cette mission.
3. `docs/engineering/DELIVERY-CONTRACT.md` avant toute livraison.

Les listes des six profils sont dans `docs/product/PERSONA_AUDIT_2026-12-13.md`. Les numéros de ligne cités ici datent de `a218cc9` : vérifie-les.

## Règles à respecter

- Travaille seul sur `main`, sans sous-agent ni branche. Pas de reset destructif ni de force-push.
- **Commits, push sur `main` et mise en ligne sont autorisés pour cette mission**, aux conditions de l'étape « Mise en ligne ». Un push sur `main` met le site en ligne : ne pousse rien avant cette étape. Un commit local par lot est bienvenu.
- Le dépôt GitHub est public. N'utilise jamais `git add .` ni `git add -A` : environ 2 500 anciens fichiers non suivis et `.claude/worktrees/` doivent rester dehors. Ajoute les fichiers un par un.
- Ne jamais inventer une probabilité. Distinguer zéro, indisponible et sans objet.
- Calculs dans le navigateur. Préserver les liens `#d=`, les sauvegardes et les exports. Sentry et le compteur restent désactivés.
- Bureau, téléphone, clair, sombre et accessibilité doivent continuer à fonctionner.
- Un test qui casse se comprend avant de se modifier. Change-le seulement si le comportement attendu a changé ici.

## Lot 1 · Compare utilise le même calcul que la liste

**Pourquoi.** Dans la liste Dimir de Sarah, Cut Down au tour 1 vaut 65 % dans Castability et 88 % dans Compare. Dans celle de Karim, Thoughtseize vaut 92 % et 96 %. L'image à partager porte le mauvais chiffre. L'ancien calcul refuse aussi beaucoup de decks : sur quatre listes de tournoi testées hors ligne, il chiffre 10 sorts sur 41, contre 39 avec le calcul de la liste.

**Où.** `src/utils/decision.ts` (`estimate`, `poolPercent`, `poolModel`), `src/components/analyzer/DecisionPanel.tsx`, `CompareView.tsx`, `CompareChange.tsx`, `TempoPanel.tsx`, `src/utils/compareControls.ts`.

**À faire.**

1. Remplacer `pool-v1` par `joint-lands-v1`. Le bon modèle à suivre est `src/services/payableSpells.ts` : `landPaymentGroups(cards, isCreature)`, `parsePhysicalCost`, `computeBaseCastabilityAtTurn`, puis `p2`. Partager une seule fonction entre `payableSpells`, la liste et Compare si c'est simple. Ne pas recopier le calcul.
2. Garder le contrat de Compare : bibliothèque active, terrains seuls, au premier joueur, X=2, sans rampe ni mulligan. L'écrire clairement. Quand la rampe est active, Compare doit correspondre au « lands only » de la liste, pas au chiffre principal.
3. Garder les refus honnêtes : carte non identifiée, coût non pris en charge, effectifs incohérents. Retirer les refus que le nouveau calcul rend inutiles (Cavern of Souls, Starting Town, plus de deux couleurs, hybride).
4. Ouvrir Compare sur l'estimation. « Exact » reste un second choix : il ne couvrait aucun des 20 vrais decks testés.
5. Retirer le tableau « Castability Comparison » du bas de `CompareView`. Il répète les sorts avec le calcul exact et affiche surtout « Unavailable ». La liste de `DecisionPanel` suffit. Garder le Health Score et les statistiques.
6. Fichiers JSON : exporter `joint-lands-v1`. Un ancien fichier `pool-v1` doit encore s'ouvrir, être recalculé et le signaler. Précédent à suivre : `readableModels` dans `src/utils/castabilityRecipe.ts`.
7. `TempoPanel` reçoit le rapport `pool` comme base (lignes, blocage, paramètres). Vérifier qu'il fonctionne toujours et que son export reste valide.
8. Mettre à jour `MathematicsPage.tsx`, qui décrit encore `pool-v1`.

**Accepté si.** Un test compare liste et Compare sur les listes de Sarah et Karim et trouve la même valeur, à l'arrondi près. Compare, texte copié, image et JSON portent le même chiffre. `poolPercent` disparaît s'il ne sert plus.

## Lot 2 · Un chiffre pour les cartes à deux moitiés

**Pourquoi.** Scryfall renvoie `{2}{R} // {1}{R}` pour Bonecrusher Giant. Notre lecteur de coûts le refuse, donc la carte n'a aucun chiffre et sort de la note. Ces cartes sont présentes dans **8 des 16 listes de tournoi** vérifiées.

**Où.** `src/services/deckAnalyzer.ts`, vers la ligne 565 : `scryfallData.mana_cost || frontFace?.mana_cost`.

**À faire.**

1. Si le coût contient `//`, prendre le coût et les couleurs de la première face.
2. Pour la disposition `split` (Rooms comprises), Scryfall additionne les deux moitiés : Unholy Annex sort à 8 au lieu de 3. Prendre la valeur de mana de la première face. Pour `adventure` et `prepare`, celle de Scryfall est déjà la bonne.
3. Signaler discrètement que seule la première moitié est calculée.
4. Ne pas changer les cartes recto verso, les Pathways ni les cartes sans coût comme Ancestral Vision (`tests/math-audit/front-face-metadata.test.ts`).

**Accepté si.** Bonecrusher Giant est à `{2}{R}`, tour 3 ; Unholy Annex à `{2}{B}`, tour 3 ; courbe, liste, note, cibles Karsten et Compare s'accordent.

## Lot 3 · Les sorts qu'on ne paie pas plein tarif

**Pourquoi.** Tolarian Terror s'affiche à 8 % en tête du deck de David, alors qu'il coûte presque toujours moins cher. Rift Bolt est premier chez Natsuki. L'écran met donc en avant un faux problème et fait baisser la note.

**À faire.** Reconnaître deux familles à partir du texte de la carte elle-même, pendant l'analyse :

| Famille        | Reconnaissance                                                                              | Effet                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Coût réduit    | « This spell costs … less to cast », Delve, Affinity, Convoke, Improvise                    | Mention « Real cost is lower », placé après les sorts normaux, **exclu du Health Score**    |
| Autre paiement | Suspend, Spectacle, Evoke, Warp, « rather than pay this spell's mana cost » (Force of Will) | Mention « Can be cast another way », placé après les sorts normaux, **compté dans la note** |

- Le pourcentage au coût imprimé reste visible. Ne pas estimer la réduction.
- Ne pas inclure Kicker, Harmonize, Plot, Waterbend ni Web-slinging : ce ne sont pas des signes fiables que le coût imprimé est rarement payé.
- Une carte qui donne Convoke ou Affinity **à d'autres** ne doit pas être marquée. Ne pas se fier aux seuls `keywords` de Scryfall.
- Indiquer dans « How this is calculated » combien d'exemplaires sont exclus de la note, et lesquels. Si tout est exclu, la note est indisponible, pas à zéro.
- Les commandants restent en tête de liste.
- Reprendre la même mention dans Compare.

Les lots 2 et 3 changent la note : passer `HEALTH_MODEL` à `payable-spells-v2` dans `src/utils/healthScore.ts`, pour que les anciennes notes sauvegardées soient signalées et non comparées. **Ne pas modifier les seuils 80/70/60.**

**Accepté si.** Tests sur Tolarian Terror, The Great Henge, Rift Bolt, Force of Will, un sort normal et une carte qui donne Convoke aux autres.

## Lot 4 · Commander sans conseil interdit

**Pourquoi.** Avec Thrasios et Tymna, un Lightning Bolt mis par erreur fait dire « Red needs the most help ». Le contrôle d'identité existe, mais il est manuel et tout en bas. De plus, Farseek, Nature's Lore et Three Visits ne comptent pas comme rampe, alors qu'ils sont dans **notre propre exemple Atraxa**.

**À faire.**

1. Pendant l'analyse, appliquer `checkCommanderIdentity` aux cartes déjà chargées. **Aucun appel réseau de plus.** Les terrains de base viennent de nos données locales et peuvent rester « inconnus » : cela n'empêche pas de signaler les conflits certains.
2. Dans `computeColorDeltas` (`karstenDeltas.ts`), ignorer les couleurs hors identité quand elle est certaine. Cette fonction alimente le verdict, le badge et l'onglet Manabase : corriger là, une seule fois. Identité inconnue : comportement actuel.
3. Dans le verdict, une ligne : « Outside your commander's colors: Lightning Bolt ». Garder le contrôle manuel complet en bas.
4. Dans le verdict, une ligne courte : « Commander · 98 library cards · 2 commanders », dès qu'un commandant est marqué et pas seulement pour l'exemple. Laisser les réglages détaillés en bas. Ne pas repousser les sorts hors du premier écran.
5. Dans `analyzeOracleForMana` (`manaProducerService.ts`), reconnaître « Search your library for a [type de base] card … onto the battlefield ». Couleurs limitées aux types nommés : Farseek WUBR, Nature's Lore et Three Visits G. Respecter l'entrée engagée ou non. Exclure les recherches vers la main ou par un autre joueur. Augmenter la version du cache des producteurs si d'anciens résultats peuvent masquer la correction. Adapter `RampCoverage`.

**Accepté si.** Le cas du Bolt ne conseille plus le rouge et nomme la carte. L'exemple Atraxa compte les trois sorts. Un deck sans commandant ne change pas.

## Lot 5 · Retirer ce qui embrouille

1. **Supprimer le sous-onglet « Spells & Tempo »** de `AnalysisTab.tsx`. Il répète la liste avec le calcul exact, donc il est vide ou presque sur les vrais decks, et il affiche des « 95.17264993594625% ». Garder Probabilities et Recommendations, ouvrir sur Probabilities. Supprimer `EnhancedSpellAnalysis.tsx` s'il n'a plus d'usage, avec ses tests, et corriger `GuidePage.tsx`. Ne pas toucher aux données exactes : Compare et les exports s'en servent.
2. Ne plus afficher « Consider adding more lands » quand la note est « Excellent » (`deckAnalyzer.ts`, vers 777).
3. Retirer « listed first » de la méthode dans `CastabilityTab.tsx` : la liste est triée par coût des ratés.
4. En mode exact, nommer la colonne « Exact », pas « Realistic ».

## Écarté volontairement

Ne pas le faire, même si c'est tentant :

- **Mettre le deck dans la barre d'adresse.** Il finirait dans l'historique du navigateur. Le bouton Share est maintenant dans le verdict.
- **API, données de tournoi, suggestions de decks, prix.** Autre produit, avec un serveur.
- **Saisir à la main le coût réel de chaque sort.** À revoir seulement si de vrais joueurs le demandent après le lot 3.
- **Changer les seuils du Health Score.** Deux decks vainqueurs sur quatre sortent « Fragile », mais l'échantillon est trop petit. Mesure la note avant et après sur les decks d'exemple et les listes des profils, et mets le tableau dans le compte rendu.
- **Améliorer le mode exact, refaire le design, traduire l'interface.**
- **Saut de contenu au chargement et message quand Scryfall refuse.** Réels, mais pour une autre livraison.

## Méthode

- Un lot à la fois, dans l'ordre. Écrire d'abord un test qui échoue pour chaque défaut.
- Pour les probabilités, vérifier contre `tests/math-audit/oracle.ts` et le dossier `tests/math-audit/`. Ces repères ne doivent pas bouger : Counterspell avec 20 Island sur 60, 82,42 % en premier et 87,75 % en second.
- Tests touchés à coup sûr : `src/utils/__tests__/decision.test.ts`, `compareControls.test.ts`, `src/services/__tests__/tempoOracle.test.ts`, `tests/math-audit/legacy-summary-label.test.tsx`, et dans `tests/e2e/` : `core-flows/decision-compare.spec.js`, `compare-change.spec.js`, `persona-followup.spec.js`, `analyzer-happy-path.spec.js`, `decision-entry.spec.js`, `p1-9-edh-verify.spec.js`, `delivery/functional-lot-02.spec.js`, `delivery/remediation-final.spec.js`.
- Lancer les suites lourdes l'une après l'autre : en parallèle, elles échouent par manque de temps.

## Validation technique

1. Passer la version à 2.10.0 partout où 2.9.1 apparaît comme version courante, et mettre à jour `CHANGELOG.md` et `public/changelog.json`. Y dire franchement que des chiffres de Compare baissent et pourquoi.
2. Lancer `VERCEL_ENV=production BLOB_READ_WRITE_TOKEN=dummy npm run build:vercel`, puis `npm run test:core-flows`, `npm run test:tabs`, `npm run test:responsive` et `npm run test:accessibility`.
3. Si un test échoue, le relancer seul. S'il échoue encore, c'est un vrai défaut : le corriger. Un échec qui disparaît seul est à signaler, pas à cacher.
4. Regarder soi-même le résultat dans un navigateur : ordinateur et téléphone, clair et sombre.

## Nouvelle analyse des six profils

À faire sur la version 2.10.0 construite en local, **avant** la mise en ligne.

- Mêmes six profils (`docs/personas/mtg-player-personas.md`), mêmes listes, mêmes parcours, mêmes tailles d'écran et mêmes six critères que `docs/product/PERSONA_AUDIT_2026-12-23.md`. Un navigateur vierge par profil. Rejouer vraiment les parcours.
- Noter d'abord ce qui a été observé, puis seulement comparer aux anciennes notes.
- Écrire `docs/product/PERSONA_AUDIT_2.10.0.md`, lisible seul : tableau des notes avec l'écart, puis pour chaque profil ce qui s'est amélioré, ce qui s'est dégradé et ce qui reste.
- Reprendre chaque frein du 23 décembre et dire : réglé, en partie, pas réglé, ou écarté exprès.
- Repères du 23 décembre : moyenne 3,92 ; Léo 3,50 ; Sarah 4,17 ; Karim 4,00 ; Natsuki 4,00 ; David 4,17 ; Thibault 3,67. Confiance 3,50, seul critère en baisse.
- Présenter les avis comme **simulés**, et rappeler que tu notes ton propre travail. Ne gonfle pas les notes : une note qui ne bouge pas est un résultat valable.

Un petit défaut trouvé ici se corrige tout de suite, puis les tests concernés sont relancés. Une nouvelle idée se note pour plus tard.

## Mise en ligne

### Ce qui est grave et bloque la mise en ligne

- `build:vercel` échoue, ou un test échoue encore quand on le relance seul.
- Un même sort a deux chiffres différents selon l'écran, à conditions égales.
- Une probabilité est fausse face à l'oracle ou à un calcul à la main.
- Une page plante, ou l'analyse ne marche plus pour un des six profils.
- Un lien `#d=`, une sauvegarde ou un ancien fichier exporté ne s'ouvre plus.
- Des données du joueur partent ailleurs qu'avant.
- Un profil ne peut plus faire une chose qu'il pouvait faire en 2.9.1, hors retraits prévus ici.
- Un problème d'accessibilité sérieux ou critique apparaît.

Le reste n'est pas grave : le noter et continuer. Une note simulée qui baisse ne bloque pas à elle seule, il faut un fait derrière.

**Si un point grave ressort**, le corriger, refaire la validation et rejouer les profils touchés. S'il résiste, **ne rien pousser** : garder les commits en local et m'expliquer le blocage.

### Si rien de grave ne ressort, sans me demander

1. Vérifier que `origin/main` est toujours sur `97385f6`. S'il a avancé, ne rien écraser : intégrer proprement, puis refaire la validation.
2. Relire `git diff --stat origin/main..HEAD` et chercher des secrets, des données privées ou des fichiers temporaires.
3. Pousser sur `main` **tout le travail fait depuis le 22 décembre et pas encore en ligne** : le commit local `a218cc9` (analyse des personas du 23 décembre), les cinq lots, la nouvelle analyse, le compte rendu, `HANDOFF.md` et ce prompt. J'accepte que ces documents deviennent publics.
4. Suivre la CI GitHub et le déploiement Vercel jusqu'au bout. La construction refait tous les tests, elle prend quelques minutes. Si Vercel refuse, l'ancienne version reste en ligne : lire le journal, corriger, repousser.
5. Contrôler https://www.manatuner.app dans un navigateur vierge : version 2.10.0, liste et Compare d'accord sur les decks de Sarah et Karim, exemple Atraxa, un lien `#d=`, ordinateur et téléphone, aucune erreur. N'envoyer aucune fausse réponse à la question de satisfaction.
6. Si le site public est cassé et que la correction n'est pas immédiate, annuler avec `git revert` et pousser, puis vérifier le retour à la normale. Jamais de force-push.

Ne rien publier sur les réseaux. Vérifier en revanche si les chiffres et images de `docs/launch/KIT-2.9.0.md` sont encore justes, et signaler les écarts.

## Compte rendu final

- Finir `docs/product/LOT-2.10.0-COMPTE-RENDU.md`, compréhensible par GPT sans cette conversation : quoi, pourquoi, comment, preuves, limites, choix pris seul, suite.
- Mettre `HANDOFF.md` à jour en quelques lignes, avec le commit en ligne et comment revenir en arrière. Ces fichiers partent avec le push de l'étape 3. Ce qui n'est connu qu'après, comme le résultat du contrôle public, va dans ta réponse, sans nouveau déploiement pour si peu.
- Dans ta réponse, en français simple et court : est-ce en ligne ou non, ce qui a changé pour un joueur, les notes des six profils avant et après, ce qui n'a pas marché, ce qu'il me reste à faire, et l'adresse à ouvrir.
