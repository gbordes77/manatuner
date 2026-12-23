# ManaTuner · Audit des six profils sur la 2.13.1

**4,08/5, contre 4,03 en 2.10.0 (+0,05). Aucune régression trouvée.** Six simulations, aucun participant humain.

Site public 2.13.1 (`7a3c08c`), 23 décembre 2026. Mêmes listes et parcours que l'[audit de la 2.10.0](PERSONA_AUDIT_2.10.0.md), rejoués aussi sur la 2.10.0 (`90c73d6`) construite en local.

> Je note mon propre travail et je connaissais les anciennes notes. Un écart de 0,05 est une tendance, pas une preuve.

| Profil   | Accessibilité | Pertinence | Profondeur | Utilisabilité | Confiance | Partage | 2.13.1   | 2.10.0 | Écart |
| -------- | ------------- | ---------- | ---------- | ------------- | --------- | ------- | -------- | ------ | ----- |
| Léo      | 5 (+1)        | 3          | 4          | 4             | 4         | 2       | **3,67** | 3,50   | +0,17 |
| Sarah    | 5             | 4          | 4          | 4             | 4         | 5       | **4,33** | 4,33   | 0     |
| Karim    | 5             | 4          | 4          | 4             | 5 (+1)    | 4       | **4,33** | 4,17   | +0,17 |
| Natsuki  | 5             | 3          | 4          | 4             | 4         | 4       | **4,00** | 4,00   | 0     |
| David    | 5             | 4          | 4          | 4             | 4         | 4       | **4,17** | 4,17   | 0     |
| Thibault | 5             | 4          | 3          | 4             | 4         | 4       | **4,00** | 4,00   | 0     |
| Moyenne  | 5,00          | 3,67       | 3,83       | 4,00          | 4,17      | 3,83    | **4,08** | 4,03   | +0,05 |

## Mesuré sur les deux versions

- Mono-Red, Dimir, Burn et mono-bleu : pourcentages identiques dans la liste.
- Rakdos : Sheoldred à 61 % partout (74 % dans la liste avant). Fable n'est plus compté comme rampe, avec la raison affichée.
- Atraxa : note de 67 à 72 %, Counterspell de 44 à 55 %. Partenaires : de 64 à 69 %. Les terrains sont lus dans leur texte.
- Lien partagé : s'ouvre sur le résultat, sans clic.
- Temps d'analyse : 0,9 s pour 60 cartes sur les deux versions, environ 2,4 s pour le deck à partenaires (1,9 à 2,4 s en 2.10.0), surtout l'attente de Scryfall.

## À corriger, dans l'ordre

**Points 1 à 4 corrigés dans la 2.13.2, le même jour.** Les notes ci-dessus restent celles de la 2.13.1.

1. **Cartes Spree.** Le coût imprimé est lu seul, alors qu'un supplément est obligatoire. Avec les terrains de Sarah, Phantom Interference affiche 84 % au tour 1 ; mon calcul donne 87 % à deux manas au tour 2 et 61 % à quatre manas au tour 4. Three Steps Ahead en contresort : 68 % au tour 3. 21 cartes légales en Standard. Défaut déjà présent en 2.10.0.
2. **Conseil de couleur en Commander.** `colorAdvice` juge chaque couleur seule. Atraxa : objectifs 26, 30, 26 et 28, soit 110 sources pour 43 terrains, contre 93 aujourd'hui. Correction du même jour : j'avais écrit que ces objectifs étaient impossibles à atteindre. C'est faux pour Atraxa, où 17 terrains donnent au plus une couleur et 17 sources manquent. C'est vrai pour le deck à partenaires (115 sources demandées, 90 données).
3. **Compare.** Après « Analyze variant », le premier chiffre est à 1 263 px sur un écran de 820 px de haut.
4. **Français non proposé** à un navigateur français, sur l'accueil et sur un lien partagé.
5. Petites choses, toutes antérieures : suggestions contraires pour Atraxa, 16 contrastes dans le glossaire des terrains, un lien trop petit dans la bibliothèque, réglages absents du lien partagé (Thrasios à 77 % chez Thibault avec les règles de pod, 71 % chez son ami).

## Contrôles

- Simulateur neuf, 60 000 mains, terrains seuls : 19 sorts sur quatre decks, écart moyen de 0,11 point, 0,34 au plus.
- Vitest 1 587 sur 1 587, Node 16 sur 16, types corrects.
- Parcours Chromium 164 sur 166. Les deux échecs (`result-first.spec.js`, 390 et 1 280 px) veulent trois sorts entiers au premier écran. L'exemple en montre deux, comme en 2.10.0. Le contrôle nocturne échoue pour cela.
- 206 adresses du sitemap en 200. 18 pages sous axe : 14 sans défaut. Aucun débordement de 360 à 1 366 px. WebKit : quatre pages sans erreur.
- Instabilité en 4G lente : 0 à 0,001 sur dix pages. Panne Scryfall annoncée en 0,4 à 12,7 s, liste gardée.
- `npm audit --omit=dev` : 0 faille. `i18n:check` : 2 091 phrases, aucune sans français.

## Limites

Non testés : téléphone réel, lecteur d'écran, Firefox (ne démarre pas sur ce Mac), position dans Google. Rampe recoupée sur un seul deck simple. Decks Commander non recalculés à part. Aucune réponse envoyée à la question de satisfaction.
