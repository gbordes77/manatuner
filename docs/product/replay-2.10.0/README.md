# Rejouer les contrôles de la 2.10.0

Scripts Playwright utilisés le 23 décembre 2026. Ils utilisent de vraies données Scryfall et les listes de `tests/fixtures/persona-decks.json`. Ils ne répondent jamais à la question de satisfaction. Les captures vont dans un dossier temporaire affiché à la fin, ou dans `OUT`.

| Script             | Ce qu'il fait                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| `six-personas.mjs` | Rejoue les parcours des six profils. Ajouter un prénom pour un seul (`leo`, `sarah`, `karim`…)     |
| `public-site.mjs`  | Contrôle www.manatuner.app : liste et Compare d'accord, Atraxa, Bolt interdit, lien `#d=`, erreurs |

Les parcours visent une version construite en local, à servir d'abord :

```bash
CANDIDATE_PORT=5186 node scripts/serve-candidate.mjs
```

```bash
node docs/product/replay-2.10.0/six-personas.mjs leo
```

```bash
node docs/product/replay-2.10.0/public-site.mjs
```

Les notes ne sortent pas de ces scripts : ils relèvent des faits, l'avis est écrit ensuite.
