# Rook

Jeu d'échecs dans le navigateur, sans installation ni compte.

- Six adversaires joués par Stockfish, d'environ 400 à plus de 3000 Elo, ou deux joueurs sur le même écran.
- Avis sur chaque coup en direct, bilan de partie, relecture, classement Elo.
- Quatre jeux de pièces, six plateaux, thèmes clair et sombre.

Les parties et le classement restent dans le navigateur : effacer ses données les supprime.

## Lancer en local

```bash
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000>. Test des règles du jeu : `node test.mjs`.

## Licences

`stockfish.js` contient Stockfish 19 (version lite, non modifiée), sous GNU GPL version 3 : voir `stockfish-licence.txt`.
Sources : [stockfish.js](https://github.com/nmrugg/stockfish.js) et [Stockfish](https://github.com/official-stockfish/Stockfish).
