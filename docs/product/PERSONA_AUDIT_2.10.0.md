# ManaTuner · Audit des six profils sur la 2.10.0

**4,03/5, contre 3,92 en 2.9.1 (+0,11).** La confiance remonte de 3,50 à 4,00. Six simulations, aucun participant humain. [Version illustrée](PERSONA_AUDIT_2.10.0.html).

Version 2.10.0 construite en local le 23 décembre 2026, avant sa mise en ligne le même jour. Mêmes listes, parcours, tailles d'écran et critères que l'[audit de la 2.9.1](PERSONA_AUDIT_2026-12-23.md). Ce document se lit seul.

> **À lire avant les notes.** Les avis et les citations sont simulés par moi. Je note mon propre travail et je connaissais les notes précédentes. Un écart de 0,1 est une tendance, pas une preuve.

| Profil   | Accessibilité | Pertinence | Profondeur | Utilisabilité | Confiance | Partage | 2.10.0   | 2.9.1 | Écart |
| -------- | ------------- | ---------- | ---------- | ------------- | --------- | ------- | -------- | ----- | ----- |
| Léo      | 4             | 3          | 4          | 4             | 4         | 2       | **3,50** | 3,50  | 0     |
| Sarah    | 5             | 4          | 4          | 4             | 4 (+1)    | 5       | **4,33** | 4,17  | +0,17 |
| Karim    | 5             | 4          | 4          | 4             | 4 (+1)    | 4       | **4,17** | 4,00  | +0,17 |
| Natsuki  | 5             | 3          | 4          | 4             | 4         | 4       | **4,00** | 4,00  | 0     |
| David    | 5             | 4          | 4          | 4             | 4         | 4       | **4,17** | 4,17  | 0     |
| Thibault | 5             | 4          | 3          | 4 (+1)        | 4 (+1)    | 4       | **4,00** | 3,67  | +0,33 |
| Moyenne  | 4,83          | 3,67       | 3,83       | 4,00          | 4,00      | 3,83    | **4,03** | 3,92  | +0,11 |

**Conclusion.** Rien de bloquant. Un sort a le même chiffre dans la liste, Compare, le texte copié, l'image et le fichier. Trois notes ne bougent pas : les défauts signalés sont corrigés, mais ce qui limite ces profils (pas de deck à copier, pas d'API) est hors du périmètre.

## Léo, Le Curieux · 3,50/5 (=)

Mono-Red, téléphone 390 × 844.

> « Excellent, et il me dit plus d'ajouter des terrains juste en dessous. Nemesis à 64 %, c'est ma carte qui coince. » (réaction simulée)

- **Observé.** Résultat en 0,8 s, trois sorts entiers au premier écran. Analysis s'ouvre sur un graphique. Aucun nombre à rallonge dans les onglets visités.
- **Amélioré.** Plus de « 95.17264993594625% ». Plus de conseil contraire à la note. À 21 Mountain, Compare donne 63,8 → 68,0 % pour Nemesis sans changer de mode.
- **Dégradé.** Rien d'observé.
- **Reste.** L'adresse copiée ouvre toujours une page vide. L'avertissement existe, mais en bas de page. « Karsten target » n'est pas expliqué sur place. La fenêtre Compare mesure 3 700 pixels de haut.

La note ne bouge pas : il ne trouve pas de deck à jouer et ne clique pas sur Share.

## Sarah, Le Régulier · 4,33/5 (+0,17)

Dimir Standard, portable, tablette, téléphone.

> « Cut Down : 65 % ici, 65 % là-bas, 65 % sur l'image. OK, je peux poster. » (réaction simulée)

- **Observé.** Cut Down vaut 65,4 % dans la liste, Compare, le texte copié, l'image et le JSON. +1 Island : Curiosity 58,5 → 63,3 %. Sauvegarde, reprise sur tablette et lien rouvert sur téléphone fonctionnent.
- **Amélioré.** Compare s'ouvre sur 10 sorts chiffrés, au lieu de dix « Unavailable ».
- **Dégradé.** Ses anciennes images portent des chiffres plus hauts. Le journal des versions l'explique, l'image elle-même non.
- **Reste.** Le format proposé d'office est « Modern / Pioneer » pour un deck Standard. Après « Analyze variant », il faut descendre pour voir le résultat.

## Karim, Le Tacticien · 4,17/5 (+0,17)

Rakdos Pioneer, 75 cartes, 1536 × 920.

> « Mes onze sorts ont un chiffre, Bonecrusher compris. Thoughtseize : 92 partout. Le T4 de Sheoldred, c'est 74 avec la rampe et 61 sans, il le dit. » (réaction simulée)

- **Observé.** 11 sorts sur 11 chiffrés dans Compare, contre 9. Unholy Annex est au tour 3. −1 Swamp, +1 Mountain : Thoughtseize 91,7 → 90,1 %. CSV et JSON portent les coûts de la première moitié.
- **Amélioré.** Plus de contradiction entre écrans à conditions égales. Le doublon « 8 CMC » a disparu.
- **Dégradé.** Rien d'observé. Sa note passe de 84 à 83 %, car huit cartes de plus sont comptées.
- **Reste.** Fable compte comme rampe dans la liste. Sheoldred y vaut donc 74 %, avec « lands only 61% » en dessous, et 61,3 % dans Compare. C'est exact et écrit, mais il faut le lire. J'ai ajouté une phrase dans Compare pendant cet audit. Pas de données de tournoi.

## Natsuki, Le Grinder · 4,00/5 (=)

Burn Modern, 1440 × 900.

> « Rift Bolt est en bas avec une mention. Bien. Toujours pas d'API. » (réaction simulée)

- **Observé.** Eidolon : 82,4 → 79,6 %, soit −2,9 points, comme avant. Recette exportée puis relue. Un fichier au format 2.9.1 s'ouvre toujours.
- **Amélioré.** Rift Bolt et Skewer ne sont plus en tête. Ils portent « Can be cast another way » et comptent encore dans la note.
- **Dégradé.** Compare s'ouvre sur l'estimation, alors que son deck était chiffré en exact. Les valeurs sont identiques et « Exact 10/10 » est à un clic.
- **Reste.** Pas d'API ni de données de ligue. Elle ne peut pas saisir le coût réellement payé.

## David, L'Architecte · 4,17/5 (=)

Mono-bleu Legacy, 1600 × 970.

> « Counterspell en tête, à 82 %. C'est la bonne question pour ce deck. Huit cartes hors de la note, et il dit lesquelles. » (réaction simulée)

- **Observé.** Counterspell : 82,42 % en premier dans l'export, 82 puis 88 % à l'écran. Le calcul à la main donne 82,42 et 87,75 %. Mulligan garde sa graine et sa marge de ±0,98 point.
- **Amélioré.** Tolarian Terror et Cryptic Serpent sont en fin de liste avec « Real cost is lower ». La colonne du mode exact s'appelle « Exact ». « listed first » a disparu.
- **Dégradé.** La note passe de 75 à 92 %. Elle est mieux fondée, mais elle ne dit rien des huit cartes écartées. Le verdict juxtapose aussi « Excellent » et « Blue needs the most help : 20 sources for a Karsten target of 21 ».
- **Reste.** La réduction n'est pas estimée.

La note ne bouge pas : ses trois remarques sont traitées, mais il resterait prudent avant de citer ce 92 %.

## Thibault, Le Capitaine de Table · 4,00/5 (+0,33)

Atraxa puis Thrasios et Tymna, 1440 × 930 et tablette.

> « Il a vu mon Bolt interdit tout seul, et il ne me parle plus de rouge. Et Farseek compte, enfin. » (réaction simulée)

- **Observé.** Avec le Bolt : « Outside your commander's colors: Lightning Bolt », puis un conseil sur le bleu. Quatre couleurs dans l'onglet Manabase, pas de rouge. Le contrôle manuel confirme. Atraxa : 66 % avec la rampe (62 % avant), 48 % avec les terrains seuls, 74 % aux règles de pod.
- **Amélioré.** « Commander · 98 library cards · 2 commanders » est dans le verdict. Farseek, Nature's Lore et Three Visits comptent. Compare chiffre 55 sorts sur 56 pour Atraxa, contre aucun.
- **Dégradé.** Le verdict gagne une ligne, deux en cas de conflit. Sur téléphone, le premier sort reste entièrement visible.
- **Reste.** Ses decks sont toujours « Fragile » : la note ignore la rampe. Aucun gain par carte ni par euro. L'interrupteur s'appelle « Count rocks & dorks », alors qu'il compte aussi les recherches de terrain.

## Les freins du 23 décembre

| Frein                                                 | Profil   | État                                                                   |
| ----------------------------------------------------- | -------- | ---------------------------------------------------------------------- |
| Deux chiffres pour le même sort                       | Sarah    | Réglé                                                                  |
| Thoughtseize à 92 et 96 %                             | Karim    | Réglé                                                                  |
| Compare s'ouvre sur « Exact 0/10 »                    | Sarah    | Réglé                                                                  |
| Cartes à deux moitiés sans chiffre, « 8 CMC »         | Karim    | Réglé                                                                  |
| Tolarian Terror et Serpent en tête, note faussée      | David    | Réglé par exclusion. La réduction n'est pas estimée                    |
| Rift Bolt et Skewer en tête                           | Natsuki  | Réglé. Saisir le coût réel : écarté exprès                             |
| « Red needs the most help » hors identité             | Thibault | Réglé                                                                  |
| Rappel Commander en bas de page                       | Thibault | Réglé                                                                  |
| Farseek et voisins hors de la rampe                   | Thibault | Réglé                                                                  |
| « 95.17264993594625% » et écran de texte              | Léo      | Réglé                                                                  |
| « Excellent » avec « adding more lands »              | Léo      | Réglé                                                                  |
| Colonne « Realistic » en mode exact, « listed first » | David    | Réglé                                                                  |
| Adresse brute sans le deck                            | Léo      | Écarté exprès : le deck finirait dans l'historique du navigateur       |
| « Karsten target » non expliqué sur place             | Léo      | Pas réglé                                                              |
| Deck Standard réglé sur « Modern / Pioneer »          | Sarah    | Pas réglé                                                              |
| Decks Commander toujours « Fragile »                  | Thibault | Écarté exprès : seuils inchangés. La ligne Commander donne le contexte |
| Pas d'API, de ligue ni de draft                       | Natsuki  | Écarté exprès                                                          |

**Mise à jour, 2.10.1 (même jour).** Les deux points « Pas réglé » sont traités, sans nouvelle notation. Un « ? » explique « Karsten target » sur place. Le site choisit « Standard » quand tous les sorts y sont légaux. La liste de Sarah ne l'est plus : Cut Down, Go for the Throat et Faerie Mastermind ont quitté le format. « Modern / Pioneer » est donc juste pour elle.

## Idées notées pour plus tard

- Faire défiler Compare jusqu'au résultat après « Analyze variant ».
- Renommer « Count rocks & dorks » en « Count ramp ».

## Méthode et limites

- Un navigateur Chromium vierge par profil, données Scryfall réelles, version construite pour la production.
- Aucune erreur de page. Seul envoi observé : les noms de cartes vers Scryfall, comme avant.
- Les observations ont été relevées avant de comparer aux anciennes notes, mais je connaissais celles-ci.
- Aucune réponse n'a été envoyée à la question de satisfaction.
- Non testé : téléphone réel, lecteur d'écran, Firefox.
