# Kit de diffusion · ManaTuner 2.9.0

Préparé le 23 décembre 2026 pour appliquer [LAUNCH.md](../../LAUNCH.md). Remplace les brouillons d'avril ([tweet-fireshoes.md](tweet-fireshoes.md)), qui promettent un calcul de mulligan retiré depuis.

> **À revoir avant de publier (2.10.0).** Les images 1 et 2 montrent un bloc retiré depuis la 2.9.1. Le lien MTGO ne mène plus à la liste. Les chiffres des posts 3 et 4 restent justes ; ceux des posts 1 et 2 sont à recalculer.

**Rien n'a été posté.** Publier en ton nom reste ton geste. Tout le reste est prêt : textes, chiffres et images.

## Objectif

100 visiteurs et 20 analyses en une semaine. Aucune mesure d'audience n'est active. Deux signaux restent disponibles sans rien ajouter : les réponses à la question de satisfaction (`Retours ManaTuner.command`) et les réactions sous les posts.

## Calendrier conseillé

| Quand      | Quoi                                                       | Où                             |
| ---------- | ---------------------------------------------------------- | ------------------------------ |
| Avant tout | [Essai avec cinq joueurs](../product/TEST-CINQ-JOUEURS.md) | En personne                    |
| Semaine 1  | Post 1, l'échange gratuit                                  | X, puis un Discord en français |
| Semaine 2  | Post 2, le quatre-mana                                     | X                              |
| Semaine 3  | Post 3, Commander                                          | Discord Commander              |
| Semaine 4  | Post 4, « mon outil se trompait »                          | X                              |

Un post par semaine. Répondre à chaque commentaire le jour même vaut mieux que poster plus. Éviter la période du 24 décembre au 2 janvier pour le premier post : la date est un conseil, pas une mesure.

## Post 1 · L'échange gratuit

Image : `kit-2.9.0/post-1.png`

```
2nd place in a Standard Challenge with 13 red sources.

Swap 1 Swamp for the 4th Blood Crypt:
• Torch the Tower on T1: 78% → 81%
• Biotech Specialist on T2: 77% → 79%
• Black two-drops: still 88%

Lands only, no mulligans. Worth the life?
manatuner.app/analyzer
```

Version Discord :

> Je regardais le Jund 2e du Standard Challenge du 19 décembre : 13 sources rouges pour 4 Torch the Tower et 4 Biotech Specialist. En passant 1 Swamp en 4e Blood Crypt, Torch au tour 1 passe de 78 à 81 %, Specialist au tour 2 de 77 à 79 %, et les deux-drops noirs restent à 88 %. Terrains seuls, sans mulligan. Vous paieriez les 2 PV ?

Source : [liste publiée par MTGO](https://www.mtgo.com/decklist/standard-challenge-16-2026-12-1912862647).

## Post 2 · Le quatre-mana

Image : `kit-2.9.0/post-2.png`

```
Boros Dwarves, 3rd in a Standard Challenge: 23 lands, 4 Thorin.

Odds your lands cast Thorin on turn 4, on the play:
23 lands: 57%
24 lands: 61%
25 lands: 66%

Is he a turn-4 play, or a turn-5 play you're happy to draw?
manatuner.app/analyzer
```

Source : la même page MTGO. Les versions à 24 et 25 terrains remplacent un puis deux Skateboard par des Mountain. Le calcul suppose un Équipement en jeu dès le tour 2 pour dégager The Lonely Mountain. Sans lui, compter environ 55 % à 23 terrains.

## Post 3 · Commander

Image : `kit-2.9.0/post-3.png`

> Petite stat pour vos decks à 99 cartes. Avoir 4 terrains au tour 4, en piochant dès le tour 1 comme dans un pod : 56 % avec 34 terrains, 62 % avec 36, 68 % avec 38, 73 % avec 40. Sans compter la rampe ni les mulligans. Vous jouez combien de terrains ? Le calculateur, en français : manatuner.app/fr/terrains-commander

## Post 4 · « Mon outil se trompait »

```
I found a mistake in my own mana calculator, so I fixed it in public.

It only looked at your hardest color, as if the others came for free.

Esper Charm on turn 3 with 8 Plains, 8 Islands, 8 Swamps: it said 65%. The real number is 39%.

Now every land pays once.
manatuner.app/analyzer
```

C'est le post le plus personnel, et le plus crédible auprès des joueurs exigeants.

## Message privé à un créateur

```
Hi! I built a free tool that shows which spells a mana base struggles to cast, no account needed. Here is your latest list in it: [lien Share]. If the numbers look off to you, I'd love to know why.
```

Coller sa vraie liste et vérifier que le verdict n'annonce rien d'incalculable avant d'envoyer.

## Règles

- Vérifier le verdict de la liste avant de la montrer. Certains decks vainqueurs sont notés « Fragile » parce qu'ils jouent des cartes chères ([audit du 23 décembre](../audits/audit-complet-2026-12-23/index.html)). Les listes des posts 1 et 2 sont notées « Excellent ».
- Refaire l'analyse sur le site avant de poster : les chiffres doivent être ceux du jour.
- Toujours écrire « lands only, no mulligans ».
- Ne jamais écrire « exact », « aucun concurrent », ni promettre des victoires.
- Ne pas citer le pseudo d'un joueur sans raison. L'événement et le classement suffisent.

## Suivi à remplir

| Date | Post | Lieu | Vues | Réponses utiles | Avis reçus | Ce que j'ai appris |
| ---- | ---- | ---- | ---- | --------------- | ---------- | ------------------ |
|      |      |      |      |                 |            |                    |

## D'où viennent les chiffres

Posts 1 et 2 : listes du [Standard Challenge du 19 décembre 2026](https://www.mtgo.com/decklist/standard-challenge-16-2026-12-1912862647), analysées avec ManaTuner 2.9.0, terrains seuls, premier joueur, sans mulligan. Les chiffres du post 1 ont été recoupés par un simulateur indépendant. Post 3 : loi hypergéométrique, 99 cartes, 11 cartes vues. Post 4 : [audit du 22 décembre](../audits/audit-complet-2026-12-22/LOT-2-COMPTE-RENDU.md).
