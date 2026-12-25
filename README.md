# Rook

Jeu d'échecs dans le navigateur/application, sans inscription : le compte reste sur l'appareil et passe de l'un à l'autre avec un code à scanner. Les appareils reliés gardent ensuite le même Elo en direct.

## Navigateur

https://godshadoxv1.github.io/Rook/

## Application

**[Installer Rook](https://godshadoxv1.github.io/Rook/installer/)** : Windows 10 ou 11, Mac à partir de macOS 13.1, anciens Mac Intel sous macOS 12. La page donne la marche à suivre.

## Mods

Sur ordinateur, l’onglet **Mods** ajoute, contre un bot ou à deux sur le même écran :

- **Bilan absurde** : après la partie, une étiquette pour les coups marquants. Les seuils sont dans `LIMITS`, dans `index.html`.
- **Commentateur moqueur** : la coach se moque de chaque coup.
- **Qui perd gagne** : le premier qui n’a plus de pièces, ou plus de coup, gagne. Prendre est obligatoire, et un pion peut devenir roi.
- **Roulette** : tous les cinq tours, une règle tirée au hasard remplace la précédente.
- **Coups illégaux** : un coup interdit par joueur et par partie, et cinq secondes pour appeler la police. Les réglages du bot sont dans `CROOK`.
- **Chaos** : les étiquettes du Bilan absurde tombent pendant la partie et ont un effet (joker, case en feu, prison, coup tiré au sort). « Annuler » coûte un joker.
- **Brouillard**, **Rangées mélangées** : d’autres règles.
- **Mes mods** : « Écrire un mod » ouvre un exemple commenté qui marche, « Ouvrir un fichier » prend un `.js` ou un `.css`.

- Un mod qui touche au jeu met l’Elo et la partie en ligne de côté. La partie habituelle attend qu’il soit coupé.
- Stockfish ne connaît que les règles habituelles : avec d’autres, les bots jouent avec le moteur simple de la page.
- Un mod a accès à toute la page, compte compris : n’ouvrir que ceux de personnes de confiance.
- Un mod qui empêche Rook de s’ouvrir est coupé tout seul.

## Licences

`stockfish.js` contient Stockfish 19 (version lite, non modifiée), sous GNU GPL version 3 : voir `stockfish-licence.txt`.
Sources : [stockfish.js](https://github.com/nmrugg/stockfish.js) et [Stockfish](https://github.com/official-stockfish/Stockfish).

`inter.woff2` est la police Inter, sous SIL Open Font License 1.1 : voir `inter-licence.txt`.
Le dossier `moteur` contient la version complète de Stockfish 19, compressée et coupée en deux, sous la même licence.
Les pièces et les portraits viennent de plusieurs auteurs, sous licences libres : voir `dessins-licences.txt`. Les plateaux sont des dessins originaux.
