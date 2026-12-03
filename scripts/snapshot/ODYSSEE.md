# Odyssée : ajouter une scène

Le site lit `data/scenes.json` au build. Ce fichier est généré, jamais édité à la main. Une scène de plus ne demande aucune modification de code : au prochain build, elle apparaît dans le fil, et les scènes absentes du fichier restent invisibles.

Le fil complet compte 294 séances. Seules les scènes présentes dans `scenes.json` sont publiées.

## Ajouter une scène

1. Déposer le corps et les propriétés :
   - `sources/scenes/scene_NNN.md` : le texte tel quel (titre, accroche, intertitres, citation, portes latérales, question) ;
   - `sources/scenes/scene_NNN.meta.json` : numéro, titre, statut « Publiée », volume, titre de séance, noms des philosophes et des idées.
2. Copier `sources/editorial/_modele.json` vers `sources/editorial/scene_NNN.json`. Y indiquer l’époque, la région, l’ambiance, la palette et l’image. Tant qu’une valeur est déduite du texte, laisser `derive` à `true`.
3. Produire l’image, puis :

```bash
python3 -m venv .venv
.venv/bin/pip install -r scripts/snapshot/requirements-scenes.txt
npm run scenes
```

`npm run scenes` lance `scripts/snapshot/generate_scenes.py`. Le script relit les sources, contrôle, et réécrit `data/scenes.json` et `prompts_images.md`. S’il échoue, il n’écrase pas `scenes.json`.

Les images optimisées vont dans `public/scenes/scene-NNN/` (WebP, moins de 300 Ko). Les fichiers bruts de `images_sources/` ne sont pas versionnés.

### Images

Style : illustration peinte ou gravée, 16:9, aucun visage réaliste, aucun texte dans l’image. Le site affiche le texte alternatif, sans légende sous l’image.

- Trois plans (fond opaque, milieu et premier plan détourés) : `scripts/images/make_layers.py`. Le défilement les décale à des vitesses différentes.
- Image unique et carte de profondeur : le même script avec `--profondeur-approx`. Le site s’en sert pour un léger décalage au curseur.

### Contrôles

Le générateur et la CI refusent une scène si le schéma 1.2.0 n’est pas tenu, si un minutage ou une URL apparaît, si le contraste du texte sur le fond passe sous 4,5, si une image manque ou dépasse 300 Ko, ou si un identifiant de philosophe ou d’idée n’existe pas dans les fiches publiées. Une personne ou une idée non publiée reste un nom, sans lien.

## Ce que Phi-Saga peut remplacer

Le générateur écrit `scripts/snapshot/manques_pour_saga.md` (non versionné). Il y liste les philosophes et les idées encore sans fiche, et les champs encore déduits : époque, région, ambiance, palette, image. Quand Saga publie une fiche, ou remplace un champ déduit (`derive: false`), la génération suivante rend le nom cliquable ou met à jour la scène, sans autre changement de code.
