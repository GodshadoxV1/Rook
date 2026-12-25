Rook en application : le même jeu que le site. À la première ouverture sur un ordinateur, le Stockfish complet se télécharge depuis le site (79 Mo, une seule fois) ; le léger joue en attendant, et les réglages permettent d’y revenir. Ensuite, seuls la partie en ligne et les appareils reliés demandent une connexion.

| Ordinateur | Fichier | Affichage |
|---|---|---|
| Mac Apple ou Intel, macOS 13.1 ou plus | `Rook-rust-mac.dmg` (Rust, 9 Mo) | moteur web de macOS |
| Ancien Mac Intel, macOS 12 | `Rook-ancien-mac.dmg` (Rust, 110 Mo) | Chromium 150 fourni |
| Windows 10 ou 11, 64 bits | `Rook-rust-windows.exe` (Rust, 3 Mo) | moteur web de Windows |
| Android 8 ou plus | `Rook-android.apk` (3 Mo) | moteur web d’Android |
| iPhone et iPad, iOS 15 ou plus | `Rook-iphone.ipa` (3 Mo, non signé) | moteur web d’iOS |

Les téléphones gardent le Stockfish léger : le complet prendrait trop de mémoire. L’IPA s’installe avec AltStore ou Sideloadly, qui le signent avec un compte Apple.
Une mise à jour de l’APK doit être signée avec la même clé que la précédente (`app/mobile/android/paquet.sh`). Cette clé n’est pas dans le dépôt.

macOS 12 garde un Safari trop ancien pour la page et pour Stockfish : sa version (`app/rust-ancien`) apporte son propre navigateur, le dernier Chromium qui s’y ouvre. Elle reprend les comptes de l’ancienne version Java, qu’elle remplace. macOS 11 et moins : aucun programme, le site dans un navigateur récent.

## Première ouverture

Les programmes ne sont pas signés par un compte développeur payant : le système demande une confirmation, une seule fois.

- **macOS 15 et plus** : ouvrir Rook, fermer le message, puis Réglages Système, Confidentialité et sécurité, « Ouvrir quand même ».
- **macOS 14 et moins** : clic droit sur Rook, « Ouvrir », puis « Ouvrir ».
- **Windows** : « Informations complémentaires », puis « Exécuter quand même ».

La partie, le classement et les réglages restent sur l’ordinateur. Pour retrouver le compte du site, ou l’inverse : page Profil, « Relier un appareil ».
