# Corpus Onfray

Site statique des philosophes abordés par Michel Onfray dans la *Contre-histoire de la philosophie* et la *Brève encyclopédie du monde*. Trois vues : accueil et recherche, frise, graphe d’influences, plus une fiche par philosophe.

Le récit affiché est **la lecture d’Onfray**, pas une histoire neutre. Les dates et les QID viennent de Wikidata et de Wikipédia. Les cours ne sont pas republiés : citations courtes seulement, avec séance et minutage. Les incertitudes sont signalées.

## Lancer en local

```bash
npm install
npm run dev
```

`npm run dev:fixture` charge `data/philo.fixture.json` (données d’exemple, bandeau « Données d’exemple ») au lieu de l’instantané. Le build par défaut, sans `PREVIEW_ALL`, lit `data/philo.json`.

Build de production : `npm run build`. Contrôles : `npm run validate`, `npm test`, `npm run lint`, `npm run typecheck`.

## Fichier de données

Le site ne lit que [`data/philo.json`](data/philo.json) au build. Pas de jeton Notion, pas d’appel réseau vers Notion.

Le contrat est `data/philo.schema.json` et `src/lib/types.ts`, expliqué dans [`data/README.md`](data/README.md). Champs de tête obligatoires : `generatedFrom`, `generatedAt`, `schemaVersion` (`1.0.0`).

**Le fichier est généré, jamais édité à la main.** Notion reste la source de vérité. Le script `scripts/snapshot/generate_philo_snapshot.py` le reconstruit depuis un dump en lecture seule ; le mode d’emploi est `scripts/snapshot/NOTES.md`. L’instantané commité a `"fixture": false` : pas de bandeau « Données d’exemple ». L’ancienne copie d’exemple est `data/philo.fixture.json`, réservée aux tests et à `npm run dev:fixture`.

Le site montre **la lecture d’Onfray**, telle qu’elle ressort des cours. Ce n’est pas une histoire neutre de la philosophie. Les dates et les identifiants viennent de Wikidata et de Wikipédia. Aucun portrait n’est renseigné : les fiches affichent un médaillon d’initiales, pas une image.

## Onfray et l’histoire

| Ce qu’on montre | D’où ça vient |
|---|---|
| Résumé, pensée, jugements, citations, rôles | Fiches de cours |
| Naissance, mort, lieux, QID, Wikipédia | Wikidata / Wikipédia, datés |
| Lien « Onfray explicite » (trait plein) | Onfray énonce un lien dirigé |
| Lien « Onfray implicite (suggéré) » (trait tireté) | Juxtaposition, germe, possibilité, contre-modèle |
| Lien « Historique externe » (pointillés gris) | Fait hors cours, source séparée |

Deux liens A → B peuvent coexister. On ne les fusionne pas. Une année dite en cours n’entre pas dans l’en-tête : `annee` est l’année historique (négative avant J.-C.).

## Transcription

Citations courtes, verbatim des fiches. Graphies ASR signalées (`L'Amétrie`, `Le Cype`). Pas de lecteur audio : seule l’horloge du cours est affichée. La recherche ignore accents et apostrophes, et parcourt les variantes.

## Confiance

`haute`, `moyenne`, `basse`, séparément pour le personnage et pour le lien. Un lien implicite plafonne en général à moyenne.

## Validation

Publication : philosophe **Validé**. Lien publié seulement si le lien **et** les deux extrémités sont **Validé**.

`PREVIEW_ALL=1` affiche aussi les entrées non validées, avec la bannière « Aperçu : données non validées ». L’instantané actuel n’en contient pas. `PREVIEW_ALL=0` force le filtre, y compris sur la fixture.

## Déploiement

Lier le dépôt à Vercel. Le framework Next.js est détecté : aucune configuration à ajouter. `PREVIEW_ALL` est facultative. Les polices (Cormorant Garamond, Source Sans 3) sont dans les paquets npm, pas chargées depuis un CDN au build.

## CI

`.github/workflows/ci.yml` enchaîne validation du JSON, tests, lint, typecheck et build.
