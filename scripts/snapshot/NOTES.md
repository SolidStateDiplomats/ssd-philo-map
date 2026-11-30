# Génération de `philo.json`

Instantané conforme au contrat `schemaVersion` 1.0.0 (`data/philo.schema.json` et `src/lib/types.ts` de la branche `cursor/philo-corpus-onfray-ed49`). Le fichier n’est pas une fixture (`"fixture": false`). Notion reste la source de vérité ; ce JSON est un artefact de build, jamais édité à la main.

Sortie : `/workspace/phi-chronos/snapshot/philo.json`  
Généré le 1er décembre 2026 à 00:30 (Europe/Luxembourg, UTC+1).

## Régénérer

1. Relire Notion en **lecture seule** (ne rien modifier) :
   - Philosophes `collection://47e69b0a-2e46-4c9b-b1bb-515c727437b4`, filtre `Statut = Validé`
   - Liens d’influence `collection://4287ac65-41cb-818a-b951-000b34609a96`, filtre `Statut = Validé`
   - Métadonnées des séances Contre-Histoire et Brève encyclopédie (url, titre, ordre, volume, saison/année ou année, durée)
   - Corps des fiches Validé (sections Résumé, Pensée selon Onfray, Jugements, Citations, Rôle par séance, Incertitudes)
2. Déposer le dump dans `raw/` (voir les JSON et `raw/pages/*.md` déjà présents).
3. Pour les séances Contre-Histoire d’ordre ≥ 1906, si le catalogue live est incomplet, compléter avec `raw/seances_ch_inventory_vol19_26.json` (export du 30 nov. 2026, 22:50 Europe/Luxembourg, mêmes URL Notion).
4. Valider :

```bash
cd /workspace/phi-chronos/snapshot
python3 -m venv .venv && .venv/bin/pip install jsonschema
.venv/bin/python generate_philo_snapshot.py
```

Le script écrit `philo.json` et `GENERATION_REPORT.md`. Il refuse d’écraser `philo.json` en cas d’échec schéma ou d’intégrité (copie `philo.invalid.json`). Un autre agent committe le fichier dans le dépôt ; ce dossier n’est pas le repo.

## Règles appliquées

- Un philosophe n’est exporté que si `Statut = Validé`.
- Un lien n’est exporté que s’il est Validé **et** que `De` et `Vers` le sont. Aucun lien n’a été exclu à cette génération (34/34).
- Libellés Notion conservés (statut, typologie, confiance, précision, rôle, sources).
- `Source du fait` : la valeur Notion « autre (à préciser) » serait mappée vers `autre`, avec le libellé brut dans `sourcePrecision` (non rencontrée ici).
- Identifiants : slug ASCII (`democrite`, `la-mettrie`, `paul-de-tarse`, `epicure`, …). Liens : `lien-{de}-{vers}-{ordre|historique}`.
- Séances : `ch-{ordre}` / `enc-{ordre}`. `anneeEnregistrement` = début de `Saison/Année` (CH) ou `Année` (Encyclopédie). Le champ Notion `Durée` n’a pas d’équivalent dans le contrat : il n’est pas exporté.
- `naissance.annee` / `mort.annee` : entiers historiques, négatifs avant J.-C. (pas l’année astronomique ISO).
- Citations : verbatim, non reformulées, non allongées. Minutage `à aligner` : champ `minutage` omis, note conservée.
- Section Notion « Selon les œuvres écrites » : hors contrat, ignorée.
- `portrait` : aucune fiche Validé n’a de fichier ; le contrat exige `droits` si l’objet est présent, donc le champ est omis.

## Provenance des séances vol. 19–26

Le catalogue SQL live des séances Contre-Histoire s’est arrêté à l’ordre 1905 (200 lignes). Les 33 séances d’ordre ≥ 1906 réellement citées ou liées ont leurs titre, ordre et URL confirmés par les mentions des fiches (lues ce jour dans Notion). Volume, saison et année viennent de l’inventaire local `inventory_conferences.json` (même base, export 30 nov. 2026 22:50). This workspace reached its Query Data Source usage limit, which everyone in the workspace and every connected app share. It resets in about 41 minutes. Une pagination par vue sauvegardée était possible, mais les lignes de la vue sont trop volumineuses (relations) pour un export compact.

## Écarts contrat / Notion (à signaler à Phi-Saga)

- **Présence corpus** vide pour 15 fiches pourtant reliées à des séances (Camus, Aristote, Augustin, Fourier, Darwin, Helvétius, Bentham, Lucrèce, Foucault, Paul de Tarse, Proudhon, Sade, Beauvoir, Voltaire, Reich). Inférée ici des relations `Fiches Contre-Histoire` / `Fiches Brève encyclopédie`.
- **Augustin** : `Précision naissance/mort = jour`, mais les propriétés Date sont vides (Notion gère mal les dates du IVe–Ve s.). Seules les années 354 / 430 sont exportées ; le jour (13 nov. 354, 28 août 430 d’après les notes bio) n’est pas inventé dans `date`.
- Dates avant J.-C. : uniquement dans `Année naissance` / `Année mort` (négatives). Les propriétés Date restent vides, comme prévu.
- **La Mettrie** : naissance 1709, précision année, pas de `Date de naissance` (désaccord de jour Wikidata).
- **Paul de Tarse** : années 5 et 66, précision année, pas de Date.
- **Démocrite** : année de mort = −370 (précision année), distincte de l’ancienne fixture (−360).
- **Portraits** : propriété vide sur les 33 fiches Validé.
- **Minutage** : deux liens Validé portent « à aligner » (Descartes → Spinoza, Heidegger → Descartes). Plusieurs citations des vol. 19–26 aussi.
- **Gilles Deleuze** : la section « Rôle par séance » ne donne que des volumes (14, 20, 25), pas de numéros. Les rôles exportés sont déduits des citations de la fiche.
- Le contrat n’a pas de champ pour la durée des séances, ni pour la section « Selon les œuvres écrites ».

## Filtre de publication côté site

Cet instantané ne contient **que** des fiches et liens Validé. Le site peut l’afficher sans bandeau « aperçu », dès que le fichier est commité et déployé.
