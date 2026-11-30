# `data/philo.json`

Instantané **généré**. Personne ne l’édite à la main.

Notion (bases Philosophes, Liens d’influence, séances de la Contre-histoire et de la Brève encyclopédie) est la source de vérité. Un bot lit Notion en lecture seule et **écrit ce fichier dans le dépôt**. Le site est statique : au build, il ne lit que `data/philo.json`. Il n’y a pas de jeton Notion, ni d’appel à l’API.

**Régénération.** On ne réécrit pas `data/philo.json` à la main. Le script est `scripts/snapshot/generate_philo_snapshot.py` ; les étapes, les écarts de contrat et la provenance des séances sont dans `scripts/snapshot/NOTES.md`. Le fichier commité a `"fixture": false`.

`data/philo.fixture.json` est l’ancienne copie d’exemple (`"fixture": true`, statuts « À revoir »). Les tests et `npm run dev:fixture` s’en servent. Elle n’est pas publiée par `npm run build`. Quand `fixture` est faux, le bandeau « Données d’exemple » ne s’affiche pas.

## Fichiers du contrat

| Fichier | Rôle |
|---|---|
| `data/philo.schema.json` | JSON Schema (draft 2020-12), `schemaVersion` `1.0.0` |
| `src/lib/types.ts` | Types TypeScript du même contrat |
| `scripts/validate-philo.ts` | Contrôle schéma + intégrité de l’instantané et de la fixture, lancé avant `npm run build` |
| `scripts/snapshot/generate_philo_snapshot.py` | Régénère l’instantané depuis un dump Notion en lecture seule |
| `scripts/snapshot/NOTES.md` | Mode d’emploi de cette régénération |
| `data/philo.fixture.json` | Ancienne fixture d’exemple, pour les tests et `npm run dev:fixture` |

`generatedFrom` dit d’où vient la génération. `generatedAt` est l’horodatage ISO 8601. Les deux sont obligatoires.

## Règle de publication

Le site ne publie qu’un philosophe au statut **Validé**.

Un lien n’est publié que si **son** statut est Validé **et** que les deux extrémités le sont.

`PREVIEW_ALL=1` montre tout le fichier, avec la bannière « Aperçu : données non validées ». La fixture est montrée en entier par défaut (sinon le site pilote serait vide : tout y est encore « À revoir »). `PREVIEW_ALL=0` applique la règle même à la fixture.

Les libellés sont ceux des sélecteurs Notion, pas les identifiants techniques de l’artefact d’exemple (`a_revoir`, `onfray_explicite`, …).

## Années

`naissance.annee` et `mort.annee` sont des entiers historiques. **Négatif = avant J.-C.** (−460 = 460 av. J.-C.). Ce n’est pas l’année astronomique ISO, où l’an 1 av. J.-C. vaut 0.

`date` (AAAA-MM-JJ) est facultative. `precision` : `jour`, `mois`, `année`, `décennie`, `siècle`, `incertaine`. La frise dessine une barre tant que la précision n’est pas `jour`.

## Philosophe

Champs obligatoires : `id`, `nom`, `nomNormalise`, `variantes`, `ecole`, `statut`, `confiance`, `roleCorpus`, `presenceCorpus`, `resume`, `penseeSelonOnfray`, `jugements`, `citations`, `rolesParSeance`, `incertitudes`.

`ecole` est le classement du projet, pas une étiquette historique unique. `presenceCorpus` vaut `Contre-Histoire` et / ou `Brève encyclopédie`.

Identifiants externes, facultatifs : `wikidataQid` (`Q…`), `wikidataUrl`, `wikipediaUrl`, `source` (`Wikidata`, `Wikipédia`, `Wikidata+Wikipédia`), `dateConsultation`, `lieuNaissance`, `lieuMort`, `notesIncertitude` (bio externe seulement), `notionUrl`, `nFichesLiees`.

`portrait` : `url` (chemin local `/…` ou `https://`), `droits` (`domaine public`, `licence libre`, `illustration IA`, `droits inconnus`), `source`.

Citations : `texte`, `seance` (titre), et si on les a `ordre`, `notionUrl`, `minutage` `{debut, fin}`, `secondes` `{debut, fin}`, `typologie`, `seanceId`, `corpus`, `formeAsr`, `note`.

Rôle par séance : `seanceId`, `titre`, `corpus`, `role` (`sujet principal` ou `cité`).

## Lien

Obligatoires : `id`, `de`, `vers` (identifiants de philosophes, pas les noms), `typologie`, `sousType`, `confiance`, `statut`, `sourceDuFait`.

`de` → `vers` est le sens de la flèche (A influence B, B procède de A, ou B est le contre-modèle, selon le sous-type).

Typologies, toujours distinctes à l’écran :

| Valeur | Trait |
|---|---|
| `Onfray explicite` | plein |
| `Onfray implicite (suggéré)` | tireté |
| `Historique externe` | pointillés gris |

Deux liens A → B de typologies différentes coexistent. On ne les fusionne pas.

Un lien Onfray exige une `citation` et une séance (`seanceContreHistoire` ou `seanceEncyclopedie`). Un lien historique externe exige un `commentaire` et une `sourceDuFait` autre que `fiche Onfray`.

Sous-types : `disciple`, `lecteur`, `procède de`, `enracinement`, `reprise de concept`, `juxtaposition chronologique`, `anecdote de rencontre`, `polémique`, `contre-modèle`, `annotation`, `tradition revendiquée`, `autre`. Une valeur nouvelle passe par `autre` et le libellé brut dans `commentaire`, jusqu’à une nouvelle `schemaVersion`.

## Séances

`id`, `titre`, `corpus`, et si on les a `ordre`, `volume`, `notionUrl`, `anneeEnregistrement`.

## Correspondance avec l’artefact d’exemple

L’exemple en snake_case n’est pas le contrat. Le bot émet les noms de ce tableau.

| Exemple | Contrat |
|---|---|
| `meta.generated_at` | `generatedAt` |
| `philosophes[].nom_normalise` | `nomNormalise` |
| `variantes_graphie` | `variantes` |
| `ecole_courant` | `ecole` |
| `dates.naissance` + année affichée | `naissance.annee` (entier) |
| `precision: decennie` | `precision: "décennie"` |
| `lieu_naissance` | `lieuNaissance` |
| `identifiants.wikidata_id` | `wikidataQid` |
| `wikipedia_fr` | `wikipediaUrl` |
| `statut: a_revoir` | `statut: "À revoir"` |
| `statut: valide` | `statut: "Validé"` |
| `confiance_personnage` | `confiance` |
| `role_corpus: sujet_principal` | `roleCorpus: "sujet principal"` |
| `resume_selon_fiches` | `resume` |
| `liens_influence` | `liens` |
| `de` / `vers` (noms) | `de` / `vers` (id) |
| `typologie: onfray_explicite` | `"Onfray explicite"` |
| `onfray_implicite_suggere` | `"Onfray implicite (suggéré)"` |
| `sous_type` | `sousType` |
| `source_du_fait: fiche_onfray` | `"fiche Onfray"` |

## Portraits de la fixture

Fichiers locaux, domaine public, pas d’appel à un CDN au build ni à l’exécution :

- Démocrite : gravure anonyme, Wikimedia Commons `Democritus2.jpg`
- Épicure : buste antique, photographie Marie-Lan Nguyen (2011), `Epikouros BM 1843.jpg`
- La Mettrie : Achille Ouvré (1872–1951), `Julien Offray de La Mettrie.jpg`
- Nietzsche : Friedrich Hermann Hartmann, vers 1875, `Nietzsche187a.jpg`

L’arête historique Démocrite → Épicure reprend la propriété Wikidata P737 (« influencé par ») de Q43216 vers Q41980, consultée le 30 novembre 2026. Elle est encore « À revoir » et ne remplace pas le lien suggéré par Onfray.
