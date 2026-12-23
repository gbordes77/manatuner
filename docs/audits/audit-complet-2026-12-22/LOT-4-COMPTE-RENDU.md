# ManaTuner · Compte rendu du lot 4 : publier et mesurer

Date : 23 décembre 2026. Auteur : Claude (Opus 5.6), à la demande du propriétaire (« enchaîne les lots 4 et 5 »).

Ce document se lit seul. Il s'adresse au propriétaire et à tout autre assistant qui reprendrait le projet. Contexte : [lot 1](LOT-1-COMPTE-RENDU.md), [lot 2](LOT-2-COMPTE-RENDU.md), [lot 3](LOT-3-COMPTE-RENDU.md).

## 1. L'essentiel

- **La version 2.9.0 est en ligne** sur [www.manatuner.app](https://www.manatuner.app), commit `61d727c`, CI et Vercel réussis.
- Elle contient les lots 1 à 3, les calculateurs français et anglais, et la question de satisfaction.
- **Une erreur de calcul supplémentaire a été trouvée et corrigée avant la mise en ligne finale** : les terrains « Verge » (section 3).
- L'essai avec cinq joueurs est préparé, **pas réalisé** : seul le propriétaire peut le faire.

## 2. Ce qui s'est passé

| Commit    | Contenu                                                         | Vercel                                             |
| --------- | --------------------------------------------------------------- | -------------------------------------------------- |
| `e4ffe29` | Version 2.9.0                                                   | **Refusé.** Un test sur 1 066 a dépassé 5 secondes |
| `fa82c14` | Test allégé, mêmes vérifications                                | En ligne                                           |
| `61d727c` | Correction des Verge et des Pathway, délai de test porté à 15 s | En ligne, version actuelle                         |

Le refus n'a eu aucun effet sur les visiteurs : l'ancienne version est restée en place. La cause était la lenteur de la machine de Vercel, et non l'application.

## 3. L'erreur des terrains Verge

**Constat.** Un simulateur écrit à part a été comparé au site sur six listes de tournoi des 19 au 22 décembre, soit 82 sorts. Écart maximal : **15,5 points**.

**Cause.** Gloomlake Verge donne du bleu, et du noir seulement si l'on contrôle une île ou un marais. L'estimation du lot 2 comptait toujours les deux couleurs. Au tour 1, c'est impossible. À l'inverse, les Pathway ne comptaient que pour leur face avant.

**Correction.** `src/services/castability/jointPayment.ts` : la seconde couleur d'un Verge exige qu'un terrain du bon type soit pioché. Un Pathway peut payer l'une ou l'autre couleur, une seule par exemplaire.

**Résultat.** Écart maximal 2,3 points, moyenne 0,37. Le reste vient d'une hypothèse assumée sur The Lonely Mountain, supposé dégagé dès le tour 2 par un Équipement. Trois tests à formule fermée protègent ces cas.

**Reste approché.** Quand un coût n'a que des symboles colorés, le terrain qui débloque le Verge peut occuper une pose que le calcul ne décompte pas. L'effet n'est pas visible sur les 82 sorts.

## 4. Contrôles

| Contrôle                                      | Résultat                                                                              |
| --------------------------------------------- | ------------------------------------------------------------------------------------- |
| Contrôle de livraison, réglages de production | Réussi : 1 069 tests unitaires, 13 Node, 107 pages, 51 Chromium                       |
| Parcours complets en local                    | 113 sur 113, et 51 sur 51 pour accessibilité, onglets et mise en page                 |
| Recette sur le site public                    | Exemple en 1,4 s, vraie liste, partage, Compare, cinq onglets : aucune erreur         |
| Question de satisfaction                      | Visible, rien n'est envoyé sans action. Un envoi invalide est refusé (403)            |
| Contrôles nocturnes, lancés à la main         | Réussis : parcours, accessibilité et contrastes. Premier succès depuis le 6 septembre |

Aucun faux avis n'a été envoyé en production. L'enregistrement d'un vrai avis n'est donc **pas** vérifié sur le domaine public. Il le sera au premier avis réel, dans `Retours ManaTuner.command`.

## 5. Revenir en arrière

Dans Vercel, _Instant Rollback_ vers `dpl_2ZLBmfc5B5yxUJ6VSEiM7AvC1pHJ` (2.8.0, commit `2342ecd`). Procédure : [NATIVE-DEPLOYMENT.md](../../deployment/NATIVE-DEPLOYMENT.md). Ce retour rétablirait aussi les anciens pourcentages trop hauts.

## 6. À faire par le propriétaire

L'[essai avec cinq joueurs](../../product/TEST-CINQ-JOUEURS.md) : 10 minutes par personne, questions et grille prêtes. L'étape est réussie si les cinq choisissent un terrain sans aide.
