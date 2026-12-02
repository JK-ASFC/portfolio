# LEONE · Régie du cinéma

La régie est un petit programme Windows qui pilote le projecteur **JMGO N1S Ultra 4K** grâce au mode développeur (ADB). Il doit tourner sur un PC (ou un mini-PC) branché **sur le même réseau** que le projecteur.

| Quand | Ce que fait la régie |
|---|---|
| Début du film − avant-séance (15 min par défaut) | Allume le projecteur et ouvre l'avant-séance LEONE : pubs maison, bandes-annonces, « Merci d'éteindre vos téléphones », puis « Bonne séance » avec le logo LEONE. |
| Heure du film | Ouvre le film dans l'appli (Disney+, Netflix, Prime Video ou YouTube) et appuie sur OK si besoin pour lancer la lecture. |
| À tout moment | Exécute les boutons de la télécommande du site (Organiser → Cinéma). |

## 1. Le projecteur (une seule fois)

1. **Adresse fixe.** Dans l'interface de ta box, réserve l'adresse `192.168.1.52` au projecteur (bail DHCP fixe), pour qu'elle ne change pas.
2. **Débogage ADB.** Dans Paramètres → Préférences de l'appareil → À propos, appuie 7 fois sur « Build » ou « Version » pour activer les options pour les développeurs. Puis, dans Options pour les développeurs :
   - active le **Débogage USB** ;
   - active le **Débogage réseau / ADB sans fil** s'il existe.
3. **Navigateur de l'avant-séance.** Installe **Fully Kiosk Browser** (package `de.ozerov.fully`). Dans ses réglages :
   - active « Autoplay Videos », pour que les bandes-annonces démarrent toutes seules avec le son ;
   - active le plein écran.

   Un autre navigateur marche aussi : il suffit d'indiquer son package dans `browserPackage`.
4. Vérifie que **Disney+, Netflix, Prime Video et YouTube** sont installés et connectés à tes comptes.

## 2. Le PC

1. Télécharge **SDK Platform-Tools for Windows** (site officiel Android Developers) et dézippe le dossier `platform-tools` **dans ce dossier**, à côté de `regie.ps1`.
2. Sur le site : **Organiser → Cinéma → « Générer une clé de régie »**. Copie le bloc affiché dans un fichier **`regie.config.json`** placé dans ce dossier. Le fichier `regie.config.example.json` montre tous les réglages possibles.
3. Double-clic sur **`lancer-regie.bat`** avec l'option `-Check`, ou dans un terminal : `lancer-regie.bat -Check`.
   - La première fois, **accepte « Autoriser le débogage »** sur l'écran du projecteur et coche « Toujours autoriser ».
   - Si une appli est signalée absente, la vérification affiche le nom exact trouvé sur le projecteur. Mets-le dans `packages`.

> **Android 11 et plus, avec « Débogage sans fil » :** le projecteur affiche une adresse et un code d'association. Fais une fois `platform-tools\adb pair 192.168.1.52:PORT`, saisis le code, puis mets le port de connexion affiché dans `adbPort`.

## 3. Tester avec Cars sur Disney+

```
lancer-regie.bat -Test
```

Ce que tu dois voir :
1. Le projecteur s'allume sur l'avant-séance raccourcie à 90 secondes.
2. La fin de l'avant-séance : « Merci d'éteindre vos téléphones », puis « Bonne séance » et les rideaux.
3. La fiche Cars s'ouvre dans Disney+ et la lecture démarre : la régie appuie sur OK 12 s après l'ouverture.

Si Disney+ met plus ou moins de temps à s'ouvrir, règle `playKeyDelaySec`.

D'autres commandes utiles :
- `lancer-regie.bat -Film` lance tout de suite le film de la prochaine séance.
- La télécommande du site (Organiser → Cinéma) propose aussi « ⚡ Test rapide ».

## 4. Fonctionnement automatique

Lance **`lancer-regie.bat`** sans option et laisse la fenêtre ouverte. Pour qu'elle démarre avec Windows :
1. Fais `Win + R`, tape `shell:startup`, puis Entrée.
2. Dans le dossier qui s'ouvre, colle un raccourci vers `lancer-regie.bat`.

Dans Organiser → Cinéma, le site affiche **« Régie connectée »** tant que la régie tourne.

## Limites à connaître

- **Écran de veille :** si le projecteur est complètement éteint (veille profonde), ADB ne répond pas. Laisse-le en veille légère, ou réveille-le avec la télécommande « 💡 Allumer ».
- **Liens des films :**
  - Disney+ et Prime Video ouvrent la **fiche** du film : la régie appuie ensuite sur OK pour lancer la lecture.
  - Netflix (`https://www.netflix.com/watch/…`) et YouTube démarrent directement.
- **Mises à jour des applis :** une mise à jour de Disney+ ou une fenêtre « Qui regarde ? » peut demander un appui de plus. La télécommande du site et `playKeyDelaySec` permettent d'ajuster.
- **Sécurité :** la clé de régie permet seulement de recevoir les commandes de la télécommande. Garde `regie.config.json` sur le PC : il n'est jamais publié.
