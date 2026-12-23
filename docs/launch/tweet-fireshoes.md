> **Périmé depuis la 2.9.0.** Ces textes citent un calcul de mulligan retiré et des chiffres d'exemple non vérifiés. Utiliser le [kit 2.9.0](KIT-2.9.0.md).

# Tweet @fireshoes — Ready to Post

**Target date:** Mardi 21 avril 2026, 19h30 CET (13h30 EST)
**Goal:** 1 RT de @fireshoes → 500+ visiteurs qualifiés → premiers users ManaTuner
**Effort total:** 15 min mardi soir, tout est pre-ecrit ici.

---

## AVANT de poster (2 min de verif — dimanche soir ou lundi)

- [ ] **Calendrier MTG clear ?** Check https://magic.gg/events
  - Si Pro Tour / Regional Championship ce week-end 19-20 avril → **report a mardi 28 avril**
  - Raison : ton tweet se noie dans le live-tweeting de l'evenement
- [ ] **@fireshoes a-t-il poste un 5-0 lundi/mardi matin ?**
  - Check https://x.com/fireshoes
  - Si oui → tu tiens ton deck
  - Si non → fallback section en bas de ce doc

---

## MARDI 19h00 — Preparation (10 min)

### Etape 1 : Choisir le deck (2 min)

Criteres dans l'ordre :

1. **Format Standard ou Pioneer** (pas Modern — deja trop mature, moins de discussions deckbuilding)
2. **Poste par @fireshoes dans les dernieres 48h** (il a une raison emotionnelle de RT "son" deck)
3. **Manabase non-triviale** : au moins 2 couleurs, fetchlands ou ramp presents
4. **Entre 22 et 25 lands** (les builds tight sont les plus interessantes a analyser)

### Etape 2 : Analyser dans ManaTuner (3 min)

1. Copie la decklist depuis son tweet
2. Ouvre https://manatuner.app/analyzer
3. Paste la decklist
4. Attends la fin de l'analyse (~5 sec)
5. Va dans l'onglet **Castability** (pas Manabase, pas Blueprint)

### Etape 3 : Le screenshot parfait (3 min)

**Cherche UN de ces 3 moments visuels** :

**A. Un sort critique en rouge** (probabilite < 75% sur sa turn)

- C'est "la chose surprenante" que tu exposes
- Angle : "le build est tight, voici pourquoi ca marche quand meme"

**B. Une rangee avec gain enorme grace au ramp** (barre bleue "accelerated" >> barre grise "base")

- Expose la valeur du moteur K=3 d'acceleration
- Angle : "les tables de Karsten ne voient pas ca"

**C. Un sort a 3 symboles (ex: {B}{B}{B}, {W}{W}{W}) sur turn pile**

- Visuellement frappant
- Angle : "sortir Sheoldred T4 a 84%, c'est exactement le seuil Karsten"

**Regles screenshot :**

- Zoom navigateur a 110-125% pour la nettete
- Crop : juste la zone Castability, PAS la URL bar ni les menus
- Mode clair du site (meilleur contraste sur Twitter)
- Cadre : 3-5 rangees max (sinon illisible en mobile)

### Etape 4 : Remplir les placeholders dans la variante choisie (2 min)

Tu as 3 variantes ci-dessous. Choisis celle qui colle au screenshot que tu as pris.

---

## LES 3 VARIANTES (chacune < 280 chars)

### Variante A — "Surprising Finding" (angle : build tight defendu par la math)

> **Utiliser si :** Le screenshot montre un sort critique en rouge (< 75%) mais que le deck a 5-0 quand meme.

```
Ran @fireshoes' [DECK NAME] 5-0 through my manabase analyzer.

23 lands → [XX]% to cast [KEY SPELL] on curve on the draw. Karsten math says [YY] sources of [COLOR].

Works because of the fetch/shock suite absorbing variance.

Free, client-side, no login: manatuner.app/analyzer
```

**Exemple rempli :**

> Ran @fireshoes' Jeskai Control 5-0 through my manabase analyzer.
>
> 23 lands → 74% to cast Teferi on curve on the draw. Karsten math says 15 WW sources.
>
> Works because of the fetch/shock suite absorbing variance.
>
> Free, client-side, no login: manatuner.app/analyzer

---

### Variante B — "Defending the Tight Build" (angle : preuve chiffree)

> **Utiliser si :** Tu veux montrer plusieurs data points (3-4 sorts en colonne)

```
People keep saying 23 lands is too few for [ARCHETYPE].

Plugged @fireshoes' 5-0 list into my analyzer:
• T3 [SPELL]: [XX]%
• T4 [SPELL]: [YY]%
• Mulligan-to-6 still EV positive

The build holds. Math agrees.

manatuner.app/analyzer — no account, runs in-browser
```

**Exemple rempli :**

> People keep saying 23 lands is too few for Boros Energy.
>
> Plugged @fireshoes' 5-0 list into my analyzer:
> • T3 Guide of Souls: 89%
> • T4 Ajani: 76%
> • Mulligan-to-6 still EV positive
>
> The build holds. Math agrees.
>
> manatuner.app/analyzer — no account, runs in-browser

---

### Variante C — "Builder Collab" (angle : je te propose une amelioration)

> **Utiliser si :** Tu as trouve UN swap interessant (ex: remplacer une Plains par une Sacred Foundry qui gagne +5% T3)
> **Risque :** peut paraitre donneur de lecons — a utiliser seulement si @fireshoes est connu pour apprecier les data-driven takes.

```
Built a manabase analyzer that handles what Karsten's tables miss: fetchlands, dorks, K=3 acceleration scenarios.

Ran @fireshoes' [DECK] 5-0 from yesterday — swapping 1 [LAND A] for [LAND B] bumps T[N] [SPELL] castability +[X]%.

manatuner.app/analyzer
```

**Exemple rempli :**

> Built a manabase analyzer that handles what Karsten's tables miss: fetchlands, dorks, K=3 acceleration scenarios.
>
> Ran @fireshoes' Jeskai 5-0 from yesterday — swapping 1 Plains for Sacred Foundry bumps T3 Lightning Helix castability +6%.
>
> manatuner.app/analyzer

---

## 19h30 CET — POSTER

1. Colle le tweet final (copy + screenshot attache)
2. **Mentionne @fireshoes UNE seule fois** dans le tweet (pas dans les replies)
3. **NE tague PAS d'autres creators** dans le meme tweet (dilue la chance de RT)
4. Pas de hashtags (#MTG, #Magic) → signal spam sur X
5. Poste

### 19h40 — Boost algorithme (optionnel mais recommande)

Reply a ton propre tweet avec UN detail supplementaire :

> "For the curious: the analyzer also simulates mulligans via Bellman equation (backward induction on keep-7/6/5 thresholds). Full math explained at manatuner.app/mathematics"

Raison : 2e engagement sur ton propre thread = signal a l'algorithme Twitter = +25% reach.

---

## FALLBACK — Si @fireshoes n'a rien poste

Plan B dans l'ordre de priorite :

1. **LegenVD** — streams Arena, deck techs → https://x.com/legenvd
   - Variante C fonctionne bien avec lui (il aime la data)
2. **Pleasant Kenobi** — Modern/Legacy content → https://x.com/pleasantkenobi
   - Variante A fonctionne bien (ton analytique)
3. **Crim (@widdershins96)** — MTGO grinder
   - Variante B (data-heavy)
4. **Report d'une semaine** — mardi 28 avril
   - Si aucun creator n'a poste de 5-0 interessant cette semaine, pas grave. Ton tweet doit etre ancre a du contenu chaud ou il tombe a plat.

---

## METRIQUES A SURVEILLER (mardi soir + mercredi)

- [ ] Vues du tweet (objectif : 2000+ en 24h)
- [ ] Clics sur manatuner.app (installer Umami ou regarder les logs Vercel)
- [ ] Analyses completees sur le site (check localStorage pattern si analytics)
- [ ] Replies / DMs
- [ ] **LE graal** : 1 RT de @fireshoes OU quote-tweet d'un creator

Si tu atteins **100 visiteurs uniques + 20 analyses + 1 DM** → mission LAUNCH.md semaine 1 validee.

---

## RAPPEL IMPORTANT (LAUNCH.md)

> Si le tweet fait 50 vues et 0 RT, **ce n'est pas un echec**. C'est un test. Tu recommences semaine suivante avec un autre creator, un autre deck, une autre variante. Le jeu c'est la repetition, pas le one-shot viral.

**Ne refonds PAS le site si le tweet rate. Retente. Priorite 2-3 de LAUNCH.md en parallele (Discord + DMs).**
