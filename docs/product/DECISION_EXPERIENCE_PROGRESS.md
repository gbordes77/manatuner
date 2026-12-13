# Suivi du 13 décembre

Plan stabilisé, main 079b749, modifications documentaires antérieures à conserver. Contrats physical-v1 et pool-v1 séparés. En cours • Compare et carte, parcours et score, recette interactive, expertise. Reste à intégrer, vérifier la livraison, rejouer les six profils et documenter. Risques • disponibilité Scryfall, budgets et ambiguïté des modèles.

## Intégration

Les quatre lots ont une implémentation locale. Premier essai Dimir sur Vite et Chrome réussi, 10/10 estimations, 0 exact. Oracle par énumération et tests ciblés de recette verts. La première suite a révélé une vérification trop large sur un instantané ne contenant que le commandant et une fixture sans isLand. Correction appliquée, 6/6 tests ciblés. Installation propre séparée /private/tmp/mtde22. Audit npm bloqué par la revue automatique de l’envoi au registre. Reste à contrôler le dernier build, les navigateurs et le réaudit.

## État final · GO technique local

Les quatre lots ont été intégrés et contrôlés. Les étapes ci-dessus décrivent l’historique. Autorisation npm reçue, audit effectué, 17 alertes de niveau modéré sur l’outillage et zéro hors développement. Contrat local complet réussi après installation propre. Firefox échoue au démarrage. Aucun déploiement ni modification de configuration distante.

- [Conception](DECISION_EXPERIENCE_MASTER_PLAN.md) et [réalisation](DECISION_EXPERIENCE_IMPLEMENTATION.md)
- [Qualification et empreintes](DECISION_EXPERIENCE_QUALIFICATION.md) et [oracles](decision-evidence/oracle.py)
- [Réaudit et protocole humain](DECISION_EXPERIENCE_PERSONAS_FINAL.md) et [rapport HTML](DECISION_EXPERIENCE_FINAL.html)

Le navigateur utilise http://127.0.0.1:4197/ (serveur strict du dossier /private/tmp/mtde22/final). Pour redémarrer si le dossier existe, utiliser PRERENDER_DIST=/private/tmp/mtde22/final CANDIDATE_PORT=4197 node scripts/serve-candidate.mjs. Après nettoyage des fichiers temporaires, reconstruire avec npm run build:vercel sous Node 22.23.5 puis utiliser le serveur sur dist.

Attendre la validation visuelle et l’autorisation explicite avant toute opération Git ou publication. Délimiter les fichiers du candidat sans intégrer en bloc les archives préexistantes. Vérifier la référence de repli, le SHA retenu, la CI, la majeure Node et les alias Vercel après une publication autorisée. Contrôles fonctionnels supplémentaires possibles sous Firefox sur un poste compatible. Aucune collecte ni prise de contact.
