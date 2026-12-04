# Prompts d'images (générés depuis data/scenes.json)

Style commun : illustration peinte ou gravée stylisée, aucun visage réaliste de personnage réel, aucun texte, aucune signature, 16:9. Chaque scène a son propre registre.

## scene-001 — Archéologie de la philosophie antique

Ambiance : Chantier de fouilles au crépuscule : cendres, poussière, rouleaux carbonisés et jarres exhumées ; la braise du Vésuve à l'horizon, une lampe qui éclaire ce que le temps a voulu taire.

Statut : genere

Prompt directeur : Illustration stylisée peinte ou gravée, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9. Gravure lavée sépia, suie et braise orange : le Vésuve et ses cendres, les ruines d'Herculanum, les jarres de Nag Hammadi et les rouleaux carbonisés d'un chantier de fouilles.

- large : `scenes/scene-001/large.webp` — 
- plan fond : `scenes/scene-001/fond.webp` (transparent : False) — Ciel de cendres gris au crépuscule sur la baie de Naples, le Vésuve en silhouette avec un mince panache de fumée et une lueur de braise orange à l'horizon, rivage en ruines très lointain, flocons de cendre. Gravure lavée sépia, suie, gris fumée et orange braise. Illustration stylisée peinte ou gravée, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9.
- plan milieu : `scenes/scene-001/milieu.webp` (transparent : True) — Ruines d'une villa romaine d'Herculanum : colonne brisée, colonnade à arcades à demi enterrée, pan de mur effondré, gravure sépia et suie, liseré orange braise, dans la moitié basse du cadre, sur un aplat uni magenta pur (#FF00FF), sans dégradé ni sol ni ciel, tout le vide reste magenta ; détourage par clé chromatique (scripts/images/make_layers.py). Illustration stylisée peinte ou gravée, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9.
- plan premierPlan : `scenes/scene-001/premier-plan.webp` (transparent : True) — Au bord inférieur : grandes jarres d'argile de Nag Hammadi, rouleaux de papyrus carbonisés, pinceau d'archéologue et petite lanterne à lueur orange, silhouettes de suie à reflets sépia, sur un aplat uni magenta pur (#FF00FF), sans dégradé ni sol ni ciel, tout le vide reste magenta ; détourage par clé chromatique (scripts/images/make_layers.py). Illustration stylisée peinte ou gravée, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9.

## scene-002 — Leucippe et la joie authentique

Ambiance : Plein été grec, mer Égée éclatante, pierre blanche ; sous un portique, un rai de lumière dorée où dansent des grains de poussière, les atomes avant la lettre.

Statut : genere

Prompt directeur : Illustration stylisée peinte ou gravée, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9. Gouache plate lumineuse : mer Égée turquoise, ville blanche de Milet, portique de pierre traversé d'un rai de lumière doré chargé de poussière, rameau d'olivier, amphore et tablette de cire.

- large : `scenes/scene-002/large.webp` — 
- plan fond : `scenes/scene-002/fond.webp` (transparent : False) — Mer Égée lumineuse turquoise et bleu profond, ciel d'été avec nuages blancs, ville de pierre blanche sur un promontoire lointain, brume dorée à l'horizon. Gouache plate stylisée, azur, ivoire et or. Illustration stylisée peinte ou gravée, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9.
- plan milieu : `scenes/scene-002/milieu.webp` (transparent : True) — Portique grec ouvert d'un atelier de Milet : quatre colonnes doriques simples, architrave de pierre, banc bas ; un unique rai de lumière dorée tombe en biais du haut gauche, chargé de minuscules grains de poussière en suspension ; gouache plate ivoire, ocre et bleu, sur un aplat uni magenta pur (#FF00FF), sans dégradé ni sol ni ciel, tout le vide reste magenta ; détourage par clé chromatique (scripts/images/make_layers.py). Illustration stylisée peinte ou gravée, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9.
- plan premierPlan : `scenes/scene-002/premier-plan.webp` (transparent : True) — Premier plan : rameau d'olivier feuillu entrant par le coin haut gauche, amphore d'argile et tablette de cire avec stylet dans le coin bas droit, silhouettes bleu marine et sarcelle à reflets or, sur un aplat uni magenta pur (#FF00FF), sans dégradé ni sol ni ciel, tout le vide reste magenta ; détourage par clé chromatique (scripts/images/make_layers.py). Illustration stylisée peinte ou gravée, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9.

## scene-003 — Portrait de Démocrite

Ambiance : Heure dorée sur une colline de Thrace : un jardin et sa cabane de pierre, ruches et jarres de miel, stèles dans l'herbe, un voyageur qui marche vers la mer ; ton de linogravure, chaleureux et malicieux.

Statut : genere

Prompt directeur : Illustration stylisée peinte ou gravée, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9. Linogravure à l'encre noire et aplats miel, terre cuite et vert olive sur papier crème : colline de Thrace à l'heure dorée, cabane de pierre, ruches, jarres de miel, cyprès, stèles, voyageur de dos marchant vers la mer.

- large : `scenes/scene-003/large.webp` — 
- profondeur : `scenes/scene-003/profondeur.webp` (approximation par dégradé vertical et luminance (à remplacer par une carte de profondeur calculée))

## scene-004 — Démocrite et le corps eudémoniste

Ambiance : Abdère, en Thrace, à la fin du Ve siècle avant notre ère : une pièce simple ouverte sur un jardin, des herbes aromatiques, du pain, un bol de miel, l’air chargé d’odeurs. Une lumière chaude et claire, presque joyeuse, fait jouer des particules en suspension comme un damier mouvant. Au loin, une agora que l’on ne rejoint pas ; aucun visage de personne réelle, aucun anachronisme.

Statut : genere

Prompt directeur : Illustration stylisée peinte, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9. Huile vive : lumière chaude et claire d’Abdère, jardin d’herbes aromatiques, particules dorées en damier mouvant, agora lointaine ; seuil de pierre d’une pièce simple ; bol de miel, pain et sphère incandescente. Pourpre, or, vermillon, miel, vert de jardin.

- large : `scenes/scene-004/large.webp` — 
- plan fond : `scenes/scene-004/fond.webp` (transparent : False) — Ciel d’un après-midi de Thrace, lumière chaude et claire presque joyeuse, or et safran, verdure d’un jardin d’herbes aromatiques, au loin une agora de pierre que l’on ne rejoint pas, des particules dorées en suspension dans l’air comme un damier mouvant. Peinture à l’huile stylisée, pourpre des ombres, or incandescent, miel, vert de jardin. Illustration stylisée peinte, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9.
- plan milieu : `scenes/scene-004/milieu.webp` (transparent : True) — Pièce simple antique ouverte sur un jardin : un seuil de pierre, un linteau, des herbes aromatiques au-delà, l’air traversé de particules lumineuses en damier mouvant or et pourpre, dans la moitié basse et le centre du cadre, sur un aplat uni magenta pur (#FF00FF), sans dégradé ni sol ni ciel, tout le vide reste magenta ; détourage par clé chromatique (scripts/images/make_layers.py). Illustration stylisée peinte, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9.
- plan premierPlan : `scenes/scene-004/premier-plan.webp` (transparent : True) — Au bord inférieur : un bol de miel ambré, un pain rond, des tiges d’herbes aromatiques, une sphère lisse incandescente comme un atome de feu, reflets or et vermillon, sur un aplat uni magenta pur (#FF00FF), sans dégradé ni sol ni ciel, tout le vide reste magenta ; détourage par clé chromatique (scripts/images/make_layers.py). Illustration stylisée peinte, aucun visage réaliste de personnage réel, aucun texte, aucune lettre, aucune signature, format 16:9.

## scene-005 — Réparation faite aux sophistes

Ambiance : Athènes, dans la seconde moitié du Ve siècle avant notre ère : une agora en plein soleil, des portiques de pierre claire, une foule mêlée d’artisans, de marins et de jeunes gens assemblés autour d’un orateur itinérant en manteau de voyage. Au loin, sur une hauteur, les murs fermés d’un jardin d’école restent dans l’ombre ; au premier plan, une bourse de cuir, des tablettes de cire et un bâton de marche posés sur une marche de pierre. Lumière franche de midi, poussière dorée ; aucun visage de personne réelle, aucun anachronisme.

Statut : genere

Prompt directeur : Illustration stylisée peinte, aucun visage réaliste de personnage réel (silhouettes, dos), aucun texte, aucune lettre, aucune signature, format 16:9. Lumière franche de midi sur l’agora d’Athènes : portiques de pierre claire, poussière dorée, turquoise et émeraude ; foule de dos autour d’un orateur itinérant ; au loin, murs d’un jardin d’école dans l’ombre ; bourse de cuir, tablettes de cire et bâton de marche sur une marche de pierre.

- large : `scenes/scene-005/large.webp` — 
- plan fond : `scenes/scene-005/fond.webp` (transparent : False) — Ciel de plein midi sur l’agora d’Athènes, portiques de pierre claire, poussière dorée en suspension, turquoise et émeraude, au loin les murs d’un jardin d’école restés dans l’ombre. Illustration stylisée peinte, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9.
- plan milieu : `scenes/scene-005/milieu.webp` (transparent : True) — Foule en silhouettes de dos autour d’un orateur itinérant en manteau de voyage, portiques légers de pierre claire, sur un aplat uni magenta pur (#FF00FF), sans dégradé ni sol ni ciel, tout le vide reste magenta ; détourage par clé chromatique (scripts/images/make_layers.py). Illustration stylisée peinte, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9.
- plan premierPlan : `scenes/scene-005/premier-plan.webp` (transparent : True) — Au bord inférieur : une bourse de cuir, des tablettes de cire et un bâton de marche posés sur une marche de pierre, sur un aplat uni magenta pur (#FF00FF), sans dégradé ni sol ni ciel, tout le vide reste magenta ; détourage par clé chromatique (scripts/images/make_layers.py). Illustration stylisée peinte, aucun visage réaliste de personnage réel (silhouettes, dos, ombres), aucun texte, aucune lettre, aucune signature, format 16:9.
