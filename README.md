# Rook

Jeu d'échecs dans le navigateur, sans installation ni compte.

- Six adversaires joués par Stockfish, d'environ 400 à plus de 3000 Elo, ou deux joueurs sur le même écran.
- Avis sur chaque coup en direct, bilan de partie, relecture, classement Elo.
- Huit jeux de pièces, dont trois de style anime, dix plateaux, thèmes clair et sombre.

Les parties et le classement restent dans le navigateur : effacer ses données les supprime.

## Application

| Ordinateur | Rust | Java |
|---|---|---|
| Mac Apple ou Intel, macOS 13.1 ou plus | [Rook-rust-mac.dmg](https://github.com/GodshadoxV1/rook/releases/latest/download/Rook-rust-mac.dmg) | [Rook-java-mac.dmg](https://github.com/GodshadoxV1/rook/releases/latest/download/Rook-java-mac.dmg) (Apple seulement) |
| Ancien Mac Intel, à partir de macOS 10.13 | | [Rook-java-ancien-mac.dmg](https://github.com/GodshadoxV1/rook/releases/latest/download/Rook-java-ancien-mac.dmg) |
| Windows 10 ou 11, 64 bits | [Rook-rust-windows.exe](https://github.com/GodshadoxV1/rook/releases/latest/download/Rook-rust-windows.exe) | [Rook-java-windows.exe](https://github.com/GodshadoxV1/rook/releases/latest/download/Rook-java-windows.exe) |

Les programmes ne sont pas signés : la première ouverture demande une confirmation, décrite dans [app/LISEZMOI.md](app/LISEZMOI.md).

Construire soi-même : `npx @tauri-apps/cli build` dans `app/rust`, ou `mvn package` dans `app/java`. Le détail par système est dans [.github/workflows/apps.yml](.github/workflows/apps.yml).

## Lancer en local

```bash
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000>. Test des règles du jeu : `node test.mjs`.

## Licences

`stockfish.js` contient Stockfish 19 (version lite, non modifiée), sous GNU GPL version 3 : voir `stockfish-licence.txt`.
Sources : [stockfish.js](https://github.com/nmrugg/stockfish.js) et [Stockfish](https://github.com/official-stockfish/Stockfish).

`inter.woff2` est la police Inter, sous SIL Open Font License 1.1 : voir `inter-licence.txt`.
Les pièces et les plateaux sont des dessins originaux. Les jeux de style anime ne reprennent aucun personnage existant.
