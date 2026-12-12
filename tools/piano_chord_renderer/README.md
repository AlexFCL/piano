# Renderer déterministe — accords piano

Ce dossier produit les images d'accords à partir du template 711×254 du projet, sans redessin libre.

## Sources de vérité

Ordre obligatoire :
1. palette runtime : `../../data/music-theory/tonality-colors.json` ;
2. politique commune : `../../docs/chatgpt/RENDERERS_SOURCE_OF_TRUTH_V1.md` ;
3. explication fonctionnelle : `../../docs/chatgpt/PALETTE_TONALITES_ACCORDS_GAMMES_V1.md` ;
4. géométrie : `official_template.png` ;
5. logique de l'application : 17 graphies × (2 triades × 3 positions + 4 familles de septième × (3 + 4 positions)) = 578 combinaisons.

## Palette

La couleur dépend exclusivement de la tonique et du mode résolus depuis le JSON canonique. La couleur ne dépend jamais du type physique de touche. Pour les septièmes, appliquer les règles mnémotechniques de la section 7 de la documentation palette.

Aucune valeur active ne doit être recopiée dans ce README ou définie en dur dans le renderer.

## Labels

Chaque touche active reçoit le nom théorique de la note en blanc. Les enharmonies et altérations théoriques sont conservées : Eb, Bb, F##, etc.

## Tests

```bash
python -m unittest -v test_renderer.py
```

La suite couvre les 578 combinaisons, la palette documentée, les trois positions de C majeur et plusieurs orthographes enharmoniques.

Les nouveaux fichiers suivent `<tonique>-<maj7|min7|7|m7b5>-<3|4>-<fond|1er|2eme|3eme>.png`. Le troisième renversement n'existe qu'à quatre sons.

## Basse fixe et modes exclusifs — 12/12/2026

Les 476 septièmes ont une basse indépendante à gauche, dans la première octave. Les 3 ou 4 notes de main droite sont dans les octaves 2–3 ; seule leur rotation change. Le PNG de 1054×254 est composé du template 711×254 verrouillé et d’une copie exacte d’une octave. Les 102 triades conservent le format et le rendu d’origine. Les tests contrôlent la basse fixe, la séparation physique des mains, le nombre de touches, les couleurs et les rotations pour les 476 variantes.
