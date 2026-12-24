Rook en application : le même jeu que le site. À la première ouverture sur un ordinateur, le Stockfish complet se télécharge depuis le site (79 Mo, une seule fois) ; le léger joue en attendant, et les réglages permettent d’y revenir. Ensuite, seuls la partie en ligne et les appareils reliés demandent une connexion.

| Ordinateur | Fichier | Affichage |
|---|---|---|
| Mac Apple ou Intel, macOS 13.1 ou plus | `Rook-rust-mac.dmg` (Rust, 9 Mo) | moteur web de macOS |
| Mac Apple, macOS 13.1 ou plus | `Rook-java-mac.dmg` (Java, 180 Mo) | Chromium fourni |
| Ancien Mac Intel, à partir de macOS 10.13 | `Rook-java-ancien-mac.dmg` (Java, 150 Mo) | Chromium 116 fourni |
| Windows 10 ou 11, 64 bits | `Rook-rust-windows.exe` (Rust, 3 Mo) | moteur web de Windows |
| Windows 10 ou 11, 64 bits | `Rook-java-windows.exe` (Java, 210 Mo) | Chromium fourni |
| Android 8 ou plus | `Rook-android.apk` (3 Mo) | moteur web d’Android |
| iPhone et iPad, iOS 15 ou plus | `Rook-iphone.ipa` (3 Mo, non signé) | moteur web d’iOS |

Les téléphones gardent le Stockfish léger : le complet prendrait trop de mémoire. L’IPA s’installe avec AltStore ou Sideloadly, qui le signent avec un compte Apple.
Une mise à jour de l’APK doit être signée avec la même clé que la précédente (`app/mobile/android/paquet.sh`). Cette clé n’est pas dans le dépôt.

En cas de doute, prendre la version Rust. La version Java affiche exactement la même image partout.
Les deux peuvent être installées côte à côte : elles s’appellent Rook et Rook Java.

## Première ouverture

Les programmes ne sont pas signés par un compte développeur payant : le système demande une confirmation, une seule fois.

- **macOS 15 et plus** : ouvrir Rook, fermer le message, puis Réglages Système, Confidentialité et sécurité, « Ouvrir quand même ».
- **macOS 14 et moins** : clic droit sur Rook, « Ouvrir », puis « Ouvrir ».
- **Windows** : « Informations complémentaires », puis « Exécuter quand même ».

La version Java prépare son moteur à la première ouverture : quelques secondes, et environ 600 Mo une fois installée.
La partie, le classement et les réglages restent sur l’ordinateur. Pour retrouver le compte du site, ou l’inverse : page Profil, « Relier un appareil ».
