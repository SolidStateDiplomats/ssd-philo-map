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

Le site lit au build `data/philo.json`, `data/idees.json`, `data/citations.json` et `data/liens.json` (contrat 1.1.0). Aucun appel réseau vers la source des fiches.

Le contrat est `data/philo.schema.json` et `src/lib/types.ts`, expliqué dans [`data/README.md`](data/README.md). Champs de tête obligatoires : `generatedFrom`, `generatedAt`, `schemaVersion` (`1.0.0`).

**Les JSON sont générés, jamais édités à la main.** Le script `scripts/snapshot/generate_philo_snapshot.py` les reconstruit depuis un dump en lecture seule ; le mode d’emploi est `scripts/snapshot/NOTES.md`. L’instantané commité a `"fixture": false`. `data/philo.fixture.json` est l’ancienne fixture 1.0.0, seulement pour les tests et `npm run dev:fixture`.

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

## Odyssée

L’accueil est la porte du voyage : la première scène, ou la reprise de la scène en cours. Le fil reste sur `/odyssee` et `/odyssee/[id]`. Frise, carte, idées et influences s’ouvrent depuis la navigation et les portes latérales. Le mode d’emploi est [`scripts/snapshot/ODYSSEE.md`](scripts/snapshot/ODYSSEE.md). Ajouter une scène : déposer les sources, puis `npm run scenes`. Le site se reconstruit depuis `data/scenes.json`. Les images sont dans `public/scenes/<id>/`.

## CI

`.github/workflows/ci.yml` enchaîne validation du JSON, contrôle des scènes (schéma, absence d’URL et de minutage, contrastes, images sous 300 Ko, identifiants publiés), tests, lint, typecheck et build.
