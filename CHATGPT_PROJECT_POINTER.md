# APPLICATION PIANO — POINTEUR DE BOOTSTRAP CHATGPT

Ce fichier doit permettre à une future conversation de retrouver immédiatement les sources utiles sans dépendre de la mémoire d'une ancienne conversation.

## Identité
- Projet : Application piano
- Dépôt : `AlexFCL/piano`
- Branche canonique : `master`
- Stack : HTML / CSS / JavaScript statique
- État réel du code : GitHub

## RÈGLE ZÉRO — routage obligatoire avant toute réponse sur un asset

Pour toute demande contenant ou impliquant **accord, gamme, image piano, couleur, palette, fondamentale, Base, Majeur, Mineur, maj7, min7, renderer ou template** :

1. **ne pas répondre depuis la seule mémoire du chat** ;
2. ouvrir ce pointeur puis vérifier l'état courant de `AlexFCL/piano` / `master` ;
3. lire **avant de demander quoi que ce soit à l'utilisateur** :
   - `data/music-theory/tonality-colors.json` ;
   - `docs/chatgpt/RENDERERS_SOURCE_OF_TRUTH_V1.md` ;
   - le renderer canonique concerné ;
4. ne conclure qu'une règle/couleur est « absente » qu'après cette vérification ;
5. si une qualité d'accord nouvelle n'est pas encore implémentée, **étendre le pipeline déterministe** plutôt que basculer vers une génération visuelle libre.

But explicite : une information déjà capitalisée dans le projet ne doit jamais être redemandée à l'utilisateur parce qu'elle n'était pas visible dans le fil courant.

## Première lecture
1. `docs/chatgpt/PLAYBOOK_CHATGPT_APPLICATION_PIANO_V4.md`
2. `docs/chatgpt/APPLICATION_PIANO_MASTER_V4.md` si davantage de contexte est nécessaire
3. `docs/chatgpt/MANIFEST_APPLICATION_PIANO_V4.md` avant toute suppression, archivage ou nettoyage

## Politique de mutation GitHub — éviter les pushs multiples

Pour une tâche qui peut modifier plusieurs fichiers :

1. travailler d'abord en **lecture seule** : relever le HEAD de `master`, lire les sources utiles et préparer tout le lot ;
2. ne pas utiliser `update_file` fichier par fichier sur `master` ;
3. présenter le lot de changements avant publication lorsqu'un accord utilisateur est attendu ;
4. après accord explicite (par exemple « GO push »), créer les blobs et un arbre Git, puis **un seul commit** ;
5. revérifier le HEAD de `master` juste avant publication ; si le HEAD a changé, ne pas forcer et réconcilier d'abord ;
6. déplacer `master` **une seule fois**, puis vérifier les CI pertinentes.

But : une tâche cohérente = un commit cohérent = un seul déclenchement GitHub Pages. Un second push automatique n'est acceptable que lorsqu'un workflow de génération d'assets produit réellement des fichiers différents.

## PRIORITÉ ABSOLUE — couleurs et renderers

Pour **toute** génération, correction, vérification ou remplacement d'image d'accord, de gamme ou de pentatonique :

1. lire **en premier** `data/music-theory/tonality-colors.json` ;
2. lire ensuite `docs/chatgpt/RENDERERS_SOURCE_OF_TRUTH_V1.md` ;
3. seulement après, lire la documentation du renderer concerné.

`data/music-theory/tonality-colors.json` est l'autorité runtime la plus haute pour les couleurs. Une pièce jointe, un ZIP, un snapshot, un ancien document ou un ancien échange ne peut pas la remplacer.

Si le fichier de palette n'est pas visible dans le contexte, il faut le récupérer depuis `AlexFCL/piano`, branche `master`, **avant toute génération**. Ne jamais choisir ou déduire une couleur de remplacement.

## Renderer canonique des images de gammes
Chemin obligatoire :
`tools/piano_scale_renderer/`

Pour toute génération, correction ou remplacement d'un PNG de gamme :
1. lire d'abord `data/music-theory/tonality-colors.json` ;
2. lire `docs/chatgpt/RENDERERS_SOURCE_OF_TRUTH_V1.md` ;
3. lire `docs/chatgpt/PALETTE_TONALITES_ACCORDS_GAMMES_V1.md` ;
4. lire `tools/piano_scale_renderer/README.md` et `tools/piano_scale_renderer/RENDERER_POLICY.md`;
5. récupérer le renderer, le template, les définitions et les tests depuis ce dossier ;
6. exécuter les tests ;
7. exécuter `piano_scale_renderer.py` ;
8. utiliser uniquement la sortie validée.

Règle verrouillée : toutes les touches actives d'une même gamme utilisent la même couleur tonique/mode. Une ancienne règle de couleur dépendant du type physique de touche est obsolète et ne doit jamais être réintroduite.

Ne jamais improviser une image de gamme avec un générateur visuel libre ou un redessin approximatif.

## Palette tonique / mode — accords et gammes
Référence canonique :
`docs/chatgpt/PALETTE_TONALITES_ACCORDS_GAMMES_V1.md`

Règle courte : tonique = famille de couleur ; majeur = variante majeure ; mineur = variante mineure ; base = variante neutre/réserve future. La source runtime structurée est `data/music-theory/tonality-colors.json`.

## Renderer canonique des images d'accords
Chemin : `tools/piano_chord_renderer/`.
Il utilise le template 711×254 et `data/music-theory/tonality-colors.json`. Les touches actives, blanches ou noires, reçoivent la même couleur tonique/mode et les notes sont libellées en blanc. Les assets runtime sont dans `images/Chords/` avec le nommage `<tonique>-<majeur|mineur>-<fond|1er|2eme>.png`.

## Transferts binaires GitHub ↔ ChatGPT
Pour tout transfert de PNG/JPG/ZIP entre l'environnement local ChatGPT et GitHub, lire :
`docs/chatgpt/TRANSFERT_BINAIRES_GITHUB_CHATGPT_V1.md`.

Règle courte : texte = actions GitHub directes ; binaire = vérifier d'abord si une action accepte réellement le contenu binaire. Ne pas faire transiter par défaut un gros base64 dans un appel unique et ne jamais annoncer un upload avant vérification du blob/commit.

## Sources fonctionnelles
- Application live : GitHub
- Intentions / spécifications fonctionnelles des gammes : Notion, page « Spécifications – Générateur de gammes piano »
- Renderer des PNG de gammes : GitHub `tools/piano_scale_renderer/`

## Règle de conservation
Ne jamais conseiller la suppression d'une source, d'un script, d'un asset, d'un template, d'un test ou d'une archive sans avoir vérifié son contenu, ses dépendances, son remplaçant et l'existence d'un backup. En cas de doute : conserver.


## Pages gammes
- Bibliothèque visuelle / point d’entrée depuis l’accueil : `scale_library.html`
- Générateur aléatoire / page unique d’exercice : `scale_training.html`
- Ancienne page `scales.html` : route de compatibilité qui redirige vers `scale_training.html`
- Images validées : `images/Scales/`
- Logique d’entraînement : `js/scales_script.js`
- Logique d’affichage de la bibliothèque : `js/scale_library.js`
- Style d’entraînement : `css/scales_styles.css`
- Style de la bibliothèque : `css/scale_library.css`

La bibliothèque affiche actuellement 12 gammes majeures et 12 gammes mineures naturelles. Les familles futures (ex. pentatoniques) doivent s’ajouter comme nouveaux types sans remplacer les PNG canoniques existants.


## Contrôle automatique de cohérence des gammes
- Test : `tests/test_scale_consistency.py`
- CI : `.github/workflows/scale-consistency.yml`
- Commande locale : `python -m unittest -v tests/test_scale_consistency.py`
- Sources contrôlées : renderer `scales.json`, entraînement `js/scales_script.js`, bibliothèque `js/scale_library.js`, théorie `data/music-theory/scales.json` et existence des PNG référencés.

Ce contrôle empêche une divergence silencieuse entre les sources qui décrivent les 24 gammes visuelles. Notion reste une spécification fonctionnelle et n'est pas une source runtime testée par cette CI.


## Accueil et catégories
- Métadonnées des 5 cartes d'accueil : `data/categories.json`
- Rendu de l'accueil : `js/home.js`
- Pages génériques Basse/Rythme : `category.html` + `js/category_page.js`
- Test : `tests/test_categories.py`
- CI : `.github/workflows/category-consistency.yml`

Ne pas recopier manuellement dans `index.html` les titres, descriptions, icônes ou routes des catégories : l'accueil est rendu depuis `data/categories.json`.

## Générateur d'accords — architecture actuelle
- Page unique de l'exercice : `chords.html`
- Logique runtime : `js/chords_script.js`
- Style dédié : `css/chords_styles.css`
- Assets : `images/Chords/<tonique>-<majeur|mineur>-<fond|1er|2eme>.png`
- `second_page.html` est conservée uniquement comme route de compatibilité et redirige vers `chords.html`.

Comportement fonctionnel :
1. l'entrée Accords depuis l'accueil ouvre directement la page d'exercice `chords.html`, sans page de réglage intermédiaire ;
2. l'utilisateur peut modifier le temps de réponse directement sur cette page ;
3. les filtres `Majeur` / `Mineur` sont multi-sélectionnables, avec au moins une option active ;
4. les filtres `Fondamental` / `1er renversement` / `2e renversement` sont multi-sélectionnables, avec au moins une option active ;
5. une modification de filtre ou de durée s'applique au tirage suivant et ne coupe pas le tour en cours ;
6. la consigne affiche l'accord et le renversement sur une seule ligne, par exemple `Eb, 2e renversement` ou `G#, fondamental`; pour un mineur, le mode reste explicite, par exemple `Eb mineur, 2e renversement` ;
7. chaque tour affiche d'abord la consigne seule pendant le délai choisi ;
8. l'image-réponse est ensuite affichée pendant 3 secondes ;
9. un nouveau tirage est lancé automatiquement en évitant, lorsque plusieurs choix sont disponibles, de répéter immédiatement exactement le même accord.



### Générateur aléatoire de gammes — comportement
1. le lien `Entraînement aléatoire` de la bibliothèque ouvre directement `scale_training.html`, sans page de réglage intermédiaire ;
2. le temps de réponse est modifiable directement sur la page d’exercice ;
3. les boutons `Majeur` et `Mineur` sont multi-sélectionnables, avec au moins un type actif ;
4. une modification de type ou de durée s’applique au tirage suivant et ne coupe pas le tour en cours ;
5. le pool majeur contient les 12 gammes majeures et le pool mineur les 12 gammes mineures naturelles ;
6. chaque tour affiche d’abord le nom de la gamme pendant le délai choisi ;
7. l’image-réponse est ensuite affichée pendant 3 secondes ;
8. lorsque plusieurs gammes sont disponibles, le générateur évite de répéter immédiatement la même gamme.


## Extension accords — 12/12/2026

Le filtre Nombre de sons (main droite) propose 3 ou 4 sons, mutuellement exclusifs. Majeur/mineur restent à 3 sons. Maj7, min7, 7 et m7b5 existent à 3 et 4 sons; le 3e renversement n'est disponible que si une combinaison à 4 sons est sélectionnée. Le générateur conserve les 17 graphies, le tempo, les changements au tour suivant et les 3 secondes de réponse. Le catalogue runtime est `js/chord_catalog.js`. Les 102 anciens PNG sont conservés, et le workflow `chord-assets.yml` génère 476 nouveaux PNG `<tonique>-<qualité>-<3|4>-<position>.png` avec le renderer canonique. Les règles de couleurs sont dans la section 7 de la documentation palette.

### Correctif basse fixe — 12/12/2026
Les septièmes affichent une basse supplémentaire fixe à gauche (octave 1), puis les 3 ou 4 sons main droite (octaves 2–3). Les PNG de septième passent à 1054×254 par duplication exacte d’une octave du template 711×254. Aucun changement de la palette ou des 102 triades. Les modes 3 et 4 sons sont exclusifs ; le 3e renversement n’est actif qu’en mode 4 sons. Les noms d’assets restent stables.
