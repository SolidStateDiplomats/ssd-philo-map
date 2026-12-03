# Données de l'instantané (schemaVersion 1.1.0)

Fichiers générés par `scripts/snapshot/generate_philo_snapshot.py` (ou le même script dans le dossier de travail). **Jamais édités à la main.** Seuls les enregistrements au statut Validé sont candidats. Une fiche n'est publiée que si elle est refondue ou si son résumé est non vide. Aucune URL d'espace de travail n'apparaît dans ces JSON.

| Fichier | Contenu |
| --- | --- |
| `philo.json` | 34 philosophes publiés (10 refondus, dont Sénèque, et 24 fiches déjà pourvues d'un résumé), plus le catalogue des séances citées par ce sous-ensemble. Les fiches refondues ont `refondu: true`, période, région, pays, résidences, présentation, contexte, projet, jugement, et des `positions` imbriquées. |
| `idees.json` | 30 idées Validé, avec définitions, domaines, parentes / voisines / opposées, et les identifiants des positions et philosophes concernés. |
| `citations.json` | 25 citations verbatim longues, rattachées par id au philosophe, aux idées et à la position, avec séance `{volume, numero, titre}` et minutage (`null` si « à aligner »). |
| `liens.json` | 34 liens d'influence Validé dont les deux extrémités sont publiées. Trois typologies distinctes : Onfray explicite (30), Onfray implicite (suggéré) (3), Historique externe (1). |
| `philo.schema.json`, `idees.schema.json`, `citations.schema.json`, `liens.schema.json` | Contrats JSON Schema (draft 2020-12). |

Le site public actuel lit encore le contrat 1.0.0 (un seul fichier `philo.json` avec `liens` à l'intérieur, et des URL d'espace de travail). Cette branche de données prépare le contrat 1.1.0 ; le front devra être adapté avant fusion dans `main`.

Identifiants stables : slugs ASCII (`democrite`, `atomisme`), positions `pos-{philosophe}-{idee}`, citations `cit-…`, liens `lien-{de}-{vers}-{ordre|historique|implicite}`, séances `ch-104` / `enc-306`. Années avant notre ère : entiers négatifs.
