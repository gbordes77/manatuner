# SESSION_START — ManaTuner (lire en premier)

> **Document historique (août 2026).** État à jour : [HANDOFF.md](HANDOFF.md) et [fil des 22 et 23 décembre](docs/history/2026-12-22-23-de-2.8.0-a-2.10.0.md).

> **Date :** 2026-08-02  
> **Prod :** https://www.manatuner.app · ship tech **`10845c7`** (T01–T15+QW/AM) · Dependabot **off** `0ae8295`  
> **Engine stamp UI :** v2.7.9 (package non bumpé pour hygiène)  
> **Docs index :** [`docs/README.md`](docs/README.md) · **État :** [`docs/product/STATUS.md`](docs/product/STATUS.md)  
> **Audit journal :** [`AUDIT_EVOLUTIONS.md`](AUDIT_EVOLUTIONS.md) §7  
> **Prioriser le reste audit (expert) :** [`docs/session/PROMPT_AUDIT_RESTE_PRIORISATION.md`](docs/session/PROMPT_AUDIT_RESTE_PRIORISATION.md)

## Ordre de lecture

1. **Ce fichier**
2. [`docs/session/HANDOFF_NEXT.md`](docs/session/HANDOFF_NEXT.md)
3. [`LAUNCH.md`](LAUNCH.md) — **priorité business (utilisateurs)**
4. [`docs/product/STATUS.md`](docs/product/STATUS.md)
5. [`AUDIT_EVOLUTIONS.md`](AUDIT_EVOLUTIONS.md) §7 — tech FAIT ; reste = produit/AM
6. [`SECURITY.md`](SECURITY.md)

## Règles owner

1. Local d’abord → `http://localhost:3000`
2. Privacy client-side ; share = hash `#d=`
3. Prioriser ce qui amène des utilisateurs (`LAUNCH.md`)
4. **Ne pas rouvrir sans owner :** Moxfield URL, backend, **Sentry DSN**, analytics decklist. Le français est ouvert depuis le 2026-12-23 : site bilingue, règles dans `CLAUDE.md` et `docs/i18n/GLOSSAIRE.md`
5. Dependabot **désactivé** — bumps manuels seulement
6. Tech audit T01–T15 **shippé** — ne pas re-faire

## Stack & commandes

```bash
cd "/Volumes/DataDisk/_Projects/Project Mana base V2"
npm run dev          # port 3000
npm run test:unit    # 440 pass / 2 skip
npm run build:vercel # tous les contrôles, sans publier
```

Publier ManaTuner : pousser sur `main`, puis suivre GitHub Actions. Jamais de `vercel --prod`. Méthode : `docs/deployment/NATIVE-DEPLOYMENT.md`

Routes : `/` · `/analyzer` · `/my-analyses` · `/library` · `/guide` · `/mathematics` · `/land-glossary` · `/about` · `/privacy` · les mêmes en français sous `/fr`

## Invariants

- `etbTapped` **boolean** · `toCloneableDeckCards` · hypergeom SSOT · Karsten N/60 · EDH T4–T8 · P1≥P2 · Fisher-Yates
- Multi-color reco : WUBRG spell identity only
- Sentry : SDK installé ; **init off** sans `VITE_SENTRY_DSN`
- Share : **hash** `#d=` (legacy `?d=` rewrite → hash)
- Privacy Reset : wipe localStorage + IDB Scryfall
- land SSOT · Scryfall via `http.ts` · SW killer `public/sw.js` **conservé**
