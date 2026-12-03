# Génération de l'instantané refondu (schemaVersion 1.1.0)

Instantané conforme aux schémas `data/philo.schema.json`, `idees.schema.json`, `citations.schema.json` et `liens.schema.json`. Les fichiers JSON publiés ne sont pas des fixtures (`"fixture": false`) et ne sont jamais édités à la main. La source de vérité reste les bases Philosophes, Idées, Positions, Citations et Liens d'influence (lecture seule).

Sortie : `/workspace/phi-chronos/snapshot-v2/data/`  
Généré le 1er décembre 2026 à 09:15 (Europe/Luxembourg, UTC+1).

## Régénérer

1. Relire les bases en lecture seule, filtre `Statut = Validé` :
   - Philosophes `collection://47e69b0a-2e46-4c9b-b1bb-515c727437b4`
   - Idées `collection://4297ac65-41cb-8134-92ce-000bd7f2de5a`
   - Positions `collection://4297ac65-41cb-812c-97d4-000bc9727e2f`
   - Citations `collection://4297ac65-41cb-817a-994a-000b0afef689`
   - Liens d'influence `collection://4287ac65-41cb-818a-b951-000b34609a96`
2. Déposer les dumps dans `raw/` (vues paginées ou export SQL). Le mode vue n'est pas soumis au quota « Query Data Source » SQL.
3. Valider :

```bash
cd /workspace/phi-chronos/snapshot-v2
# ou, dans le dépôt : scripts/snapshot/
python3 -m venv .venv && .venv/bin/pip install jsonschema
.venv/bin/python generate_philo_snapshot.py --out-dir data --raw-dir raw
```

Le script refuse d'écraser les JSON publiés en cas d'échec schéma ou si une URL d'espace de travail (hôte `notion.so` / `notion.com`) apparaît dans une valeur. Une copie `*.invalid.json` est alors écrite.

## Mapping des propriétés

### Philosophes (`data/philo.json`)

| Champ publié | Propriété / source |
| --- | --- |
| `id` | slug ASCII du nom (les slugs déjà publiés sont conservés) |
| `nom` / `nomNormalise` / `variantes` / `ecole` | Nom, Nom normalisé, Variantes de graphie, École / courant |
| `naissance` / `mort` | Année + Précision + Date (si l'année CE concorde). Années avant notre ère : entiers négatifs |
| `periode` | Période (SELECT). `null` si vide — jamais inventé |
| `regionPrincipale` / `paysPrincipal` | Région principale, Pays principal. `null` si vide |
| `residences` | Pays/villes de résidence, découpé sur « — » (ordre conservé). `null` si vide |
| `volumeCH` / `rangChronologique` | Volume Contre-Histoire, Rang chronologique |
| `presentation` / `contexte` / `projetPhilosophique` / `jugementOnfray` | Présentation, Contexte, Projet philosophique selon Onfray, Jugement d'Onfray |
| `positions` | Positions imbriquées (voir ci-dessous), seulement si philosophe et idée sont Validé |
| `citationIds` | Citations de la base Citations (Validé) |
| `refondu` | `true` pour les 10 fiches du pilote PS-4 |
| `resume` / `penseeSelonOnfray` / `jugements` / `citations` / `rolesParSeance` | Pour les fiches refondues : présentation, section « Idées et manière de les traiter », jugement. Pour les 33 déjà publiées non refondues : repris de l'instantané 1.0.0, **sans** URL d'espace de travail. Les autres Validé, sans résumé, ne sont pas publiées |
| `presenceCorpus` | Présence corpus, ou inférée des relations Fiches Contre-Histoire / Brève encyclopédie si vide |
| `nFichesLiees` | Nombre de fiches CH + encyclopédie liées (hors séance supprimée non cataloguée) |

Champs volontairement non exportés : Notes d'incertitude (bio externe), `incertitudes`, toute URL d'espace de travail, Portrait (droits non vérifiés).

### Positions (imbriquées dans le philosophe)

`id` = `pos-{slugPhilosophe}-{slugIdee}`. `ideeId`, `these` (Thèse), `maniere` / `manierePrecision`, `role`, `regardOnfray`, `valeur`, `ordre` (Ordre d'affichage), `repondA` (id de position, pas une URL), `citationIds`.

### Idées (`data/idees.json`)

`id` / `slug` / `nom`, `definition` (Définition selon Onfray), `domaines` (Domaine), `premiereApparition`, `evolution`, `parentId`, `voisinesIds` (Idées voisines ∪ Voisines de), `opposeesIds` (Idées opposées ∪ Opposées de), `positionIds`, `philosopheIds` (calculés depuis les positions Validé). Les rollups ne sont pas lus en SQL.

### Citations (`data/citations.json`)

`texte` = Texte verbatim, non corrigé. `contexte`, `locuteur`, `philosopheId`, `ideeIds`, `positionId`, `seance` = `{volume, numero, titre}` (sans URL). `minutageDebut` / `minutageFin` : horloge `mm:ss` ou `h:mm:ss`, ou `null` si la valeur est « à aligner ».

### Liens (`data/liens.json`)

Inchangés dans l'esprit du contrat 1.0.0. Un lien n'est exporté que s'il est Validé **et** que `De` et `Vers` le sont. Typologies jamais fusionnées. Pas d'URL d'espace de travail sur les séances. Minutage « à aligner » omis.

### Séances (catalogue dans `philo.json`)

Identifiants `ch-{ordre}` / `enc-{ordre}`. Métadonnées : inventaires du 30 novembre 2026 et exports live, complétés au besoin. Une séance encore liée depuis dix fiches mais **placée dans la corbeille** (« Questions des auditeurs 2 », CH 2312, vol. 23) n'est pas publiée.

## Règle de publication des fiches

Une fiche au statut Validé n'est publiée que si `refondu` est vrai **ou** si `resume` est une chaîne non vide (après trim). Aucune liste de noms n'est codée en dur. Les autres fiches Validé (corps non relu, résumé vide) sont listées uniquement dans `GENERATION_REPORT.md`, jamais dans les JSON publiés.

Conséquences :

- seules les positions, idées et citations dont le philosophe est publié sont exportées ;
- un lien n'est exporté que s'il est Validé **et** que `De` et `Vers` sont toutes deux des fiches publiées ;
- le catalogue `seances` ne retient que les séances citées dans les rôles, les citations (fiche ou base Citations) et les liens de ce sous-ensemble (pas l'ensemble des relations « Fiches » d'une entrée, souvent beaucoup plus large).

## Règles appliquées

- Un enregistrement n'est exporté que si `Statut = Validé`, et une fiche seulement si elle est exploitable (règle ci-dessus).
- Une position seulement si le philosophe (publié) et l'idée sont Validé.
- Un lien seulement si ses deux extrémités sont Validé **et publiées**.
- Aucune URL d'espace de travail, ni la chaîne « notion », dans les JSON publiés (contrôle automatique).
- Aucune note d'incertitude de méthode dans les champs affichables.
- Citations verbatim non corrigées (graphies ASR conservées).
- Années avant notre ère : entiers négatifs.

## Limites de cette génération

- 260 fiches sont au statut Validé dans la source ; le pilote n'en publie que les exploitables (34 : les 33 déjà pourvues d'un résumé + Sénèque, refondu). Les 226 autres, motif « corps non relu », figurent dans le rapport de génération seulement.
- Les 10 fiches refondues ont période, région, pays, résidences, présentation et positions. Sénèque n'a pas de `rolesParSeance` repris d'un instantané antérieur.
- Le quota SQL « Query Data Source » a été atteint lors de la lecture initiale ; cette régénération relit uniquement le dump `raw/`, sans nouvelle requête.
- Inventaires de séances datés du 30 novembre 2026 (Europe/Luxembourg). Une séance supprimée reste liée dans des fiches publiées (à signaler).
