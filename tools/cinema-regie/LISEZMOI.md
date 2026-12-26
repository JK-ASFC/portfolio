# LEONE · Régie du cinéma

> **Linux (passerelle de la résidence)** : `regie_linux.py` fait exactement la même chose, avec le même `regie.config.json`. Installation et commandes : voir `tools/passerelle/LISEZMOI.md`. Options : `--check`, `--test [--session ID]`, `--film`, `--pair`, `--wake`, `--sleep`, `--adblock`, `--menu`. **Une seule régie à la fois** (Windows *ou* Linux).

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

## 2. Le PC (5 minutes)

1. Crée un dossier, par exemple **`Regie LEONE`** sur le Bureau.
2. Sur le site, ouvre **Organiser → Cinéma**, partie « Régie du projecteur » :
   - télécharge **`regie.ps1`** et **`lancer-regie.bat`** dans ce dossier ;
   - clique **« Générer une clé de régie »**, puis **« ⬇️ regie.config.json »**, et range ce fichier dans le même dossier.

   Tu dois avoir 3 fichiers dans le dossier.
3. Double-clique sur **`lancer-regie.bat`**. Un menu s'ouvre :

```
  1.  Verifier  (projecteur, applis, site)
  2.  Tester    (avant-seance 90 s puis le film)
  3.  Demarrer la regie automatique
  4.  Lancer la regie au demarrage de Windows
  5.  Associer le projecteur (debogage sans fil, 1re fois)
  6.  Allumer le projecteur
  7.  Mettre le projecteur en veille
  8.  Installer / mettre a jour YouTube sans pub
  9.  Quitter
```

- Si Windows affiche « Windows a protégé votre ordinateur », clique **Informations complémentaires**, puis **Exécuter quand même**.
- Au premier lancement, la régie télécharge toute seule l'outil Android (adb) chez Google.

> **Débogage sans fil (Android 11 et plus) :** dans le menu, choisis **5 (Associer le projecteur)** une seule fois.
> 1. Sur le projecteur, ouvre Options pour les développeurs → Débogage sans fil → **« Associer l'appareil avec un code d'association »**.
> 2. Recopie l'adresse:port et le code à 6 chiffres que le projecteur affiche.
>
> Ensuite, la régie retrouve toute seule le port de connexion, même s'il change après un redémarrage. La version Linux bascule alors le projecteur sur le port fixe **5555**.

## 3. Vérifier puis tester avec Cars

1. **Menu 1 (Vérifier).** La première fois, le projecteur affiche **« Autoriser le débogage ? »** : coche **« Toujours autoriser »** et valide avec la télécommande. Relance ensuite le menu 1 : tout doit être en vert.
2. **Menu 2 (Tester).** Ce que tu dois voir :
   1. le projecteur ouvre l'avant-séance pendant 90 secondes ;
   2. « Merci d'éteindre vos téléphones », puis « Bonne séance » ;
   3. Cars s'ouvre dans Disney+ et démarre : la régie appuie sur OK 12 s après l'ouverture. Si c'est trop tôt ou trop tard, change `playKeyDelaySec` dans `regie.config.json`.

## 4. Fonctionnement automatique

- **Menu 3** : la régie tourne. Laisse la fenêtre ouverte.
- **Menu 4** : la régie démarrera toute seule à chaque allumage du PC.

## 5. La télécommande du site (Organiser → Régie)

⚠️ **Les boutons du site ne marchent que quand la régie tourne en mode automatique (menu 3).** Les menus 1 et 2 ne lisent pas la télécommande.

Dans Organiser → Régie, tu trouves :
- **l'état en direct** : régie connectée, projecteur allumé ou en veille, appli à l'écran, volume, prochaine séance ;
- **la télécommande** : flèches, OK, retour, accueil, menu, lecture/pause, avance, retour rapide, stop. On peut aussi piloter avec le clavier de l'ordinateur ;
- **le son** : curseur de volume, + et −, **couper le son** et le remettre (réglage direct du volume) ;
- **les applis** : Disney+, Netflix, Prime Video, YouTube, écran LEONE ;
- **la séance** : avant-séance, test 90 s, lancer le film, écran « Prochaine séance » ;
- **ouvrir un lien YouTube ou une page** sur le projecteur ;
- **le journal** : chaque commande passe par « envoyée », puis « reçue », puis ✓ avec le résultat. La réponse arrive en 2 à 3 secondes.

## Limites à connaître

- **Écran de veille :** si le projecteur est complètement éteint (veille profonde), ADB ne répond pas. Laisse-le en veille légère, ou réveille-le avec la télécommande « 💡 Allumer ».
- **Liens des films :**
  - Disney+ et Prime Video ouvrent la **fiche** du film : la régie appuie ensuite sur OK pour lancer la lecture.
  - Netflix (`https://www.netflix.com/watch/…`) et YouTube démarrent directement.
- **Mises à jour des applis :** une mise à jour de Disney+ ou une fenêtre « Qui regarde ? » peut demander un appui de plus. La télécommande du site et `playKeyDelaySec` permettent d'ajuster.
- **Sécurité :** la clé de régie permet seulement de recevoir les commandes de la télécommande. Garde `regie.config.json` sur le PC : il n'est jamais publié.

## 6. Séries et marathons

Dans Organiser → Cinéma → Nouvelle séance, choisis le **type** de la séance.

**📺 Série** : indique la saison ou les épisodes, puis donne **un lien par épisode**. La régie lance chaque épisode à son heure. Avec un seul lien, la plateforme enchaîne elle-même les épisodes suivants.

**🍿 Marathon** : donne **un lien par film**. Le bouton « 💍 Modèle : Le Seigneur des anneaux » pré-remplit les 3 films avec leur durée.

Entre deux films, la régie ouvre **l'entracte** sur le projecteur :
1. pubs et bandes-annonces, avec un compte à rebours ;
2. « Bonne séance », avec le titre du film suivant ;
3. puis elle lance le film suivant.

Si vous avez fait une pause ou si un film finit plus tôt que prévu, utilise **« ⏭ Partie suivante »** dans Organiser → Régie. La partie suivante démarre tout de suite, et toutes les suivantes se décalent d'autant.

## 7. Le son

La régie lit le volume du projecteur de trois façons différentes, selon ce que le système accepte. Après chaque réglage, elle **vérifie** le résultat ; si le réglage direct n'a pas pris, elle corrige avec les touches volume de la télécommande. **Menu 1 (Vérifier)** affiche la méthode qui fonctionne sur ton projecteur. Si la ligne « son » est jaune, envoie-la au développeur du site.

## 8. Allumer le projecteur à distance

- **Veille légère** (le projecteur reste connecté au Wi-Fi) : 💡 Allumer le réveille tout de suite.
- **Veille profonde** : la régie envoie un **réveil réseau (Wake-on-LAN)**. Il lui faut l'adresse matérielle du projecteur : elle l'apprend toute seule la première fois que le projecteur est allumé (menu 1). Sur le projecteur, active si possible « Wake on LAN », « Allumer via le réseau » ou « Veille réseau », dans Paramètres → Système / Alimentation.

**Depuis ton PC portable :**
- **Depuis n'importe où** : site → Organiser → Régie → **💡 Allumer**. La régie doit tourner sur un PC de la résidence.
- **Sur le même réseau que le projecteur** : mets **`allumer-projecteur.bat`** dans le dossier de la régie, avec `regie.ps1` et `regie.config.json`. Ensuite, clic droit → Envoyer vers → Bureau (créer un raccourci). Un double-clic allume le projecteur.
- Dans le menu de `lancer-regie.bat` : **6 = allumer**, **7 = mettre en veille**.

## 9. Régie intelligente

- **Elle voit la lecture** : toutes les 4 secondes, elle lit l'état de lecture d'Android (lecture, pause ou arrêt). Le site l'affiche dans Organiser → Régie.
- **Enchaînement à la fin réelle** : dans un marathon ou une série, la partie suivante (ou l'entracte) démarre quand la précédente est **vraiment terminée**. Une pause décale donc tout automatiquement. Si l'appli enchaîne elle-même l'épisode suivant, la régie le comprend.
- **Écran de fin** « Merci d'être venus », avec la prochaine séance, puis **veille automatique** au bout de 3 minutes. La veille est annulée si une autre séance commence bientôt. Réglages dans `regie.config.json` : `"autoSleep": false` pour la désactiver, `"endScreenMinutes": 3` pour la durée de l'écran.
- **Relances automatiques** si le film ne démarre pas :
  1. après 75 s, appui sur OK ;
  2. après 2 min 30, nouveau lancement ;
  3. après 4 min, **alerte** affichée en rouge dans la régie.
- **Capture d'écran** : bouton « 📸 Prendre une capture » dans la régie. Netflix, Disney+ et Prime bloquent la capture pendant un film : l'image est alors noire, mais ce n'est pas une panne.


## 10. Rappel 1 h avant la séance

Chaque minute, la régie demande au site d'envoyer le rappel « Ta séance commence dans 1 h » aux résidents qui ont cliqué sur « Je viens » et activé les notifications (Appli & notifications). Chaque séance n'est rappelée qu'une seule fois.

Pour que ça marche, il faut **redéployer la fonction `notify`** une fois, avec la nouvelle version du fichier `supabase/functions/notify/index.ts`. Les clés de notification (VAPID) sont les mêmes que pour les annonces. Si la fonction n'est pas déployée, la régie l'indique une fois dans son journal, puis continue sans rappels.

Elle termine aussi les **votes de film** arrivés à échéance : le film gagnant devient une séance, même si personne n'ouvre le site.

## 11. YouTube sans pub

Les bloqueurs de pub « réseau » (Pi-hole, AdGuard DNS, réglage DNS de la box) **ne marchent pas sur YouTube** : les pubs arrivent par les mêmes serveurs que les vidéos. La régie installe donc sur le projecteur **SmartTube**, une appli YouTube libre pour Android TV ([github.com/yuliskov/SmartTube](https://github.com/yuliskov/SmartTube)) :

- **aucune pub** avant ni pendant les vidéos ;
- **SponsorBlock** : saute aussi les passages sponsorisés (« cette vidéo est sponsorisée par… »), les intros et les rappels « abonnez-vous » ;
- connexion possible à un compte YouTube (abonnements, historique), facultative.

**Installation (une fois) :** double-clique sur `lancer-regie.bat` et tape **8** (« Installer / mettre à jour YouTube sans pub »). La régie télécharge la dernière version **stable officielle** depuis GitHub (vérifie son empreinte quand GitHub la publie) et l'installe par ADB, en 1 à 2 minutes. Ensuite :

- les vidéos YouTube des séances et le bouton « Ouvrir une vidéo » de la télécommande du site s'ouvrent dans SmartTube ; s'il refuse un lien, la régie bascule sur l'appli YouTube officielle ;
- la régie le **met à jour toute seule** : au démarrage, puis la nuit (jamais pendant un film). YouTube change souvent : une appli à jour, c'est ce qui garde les pubs bloquées ;
- **1 → Vérifier** indique si SmartTube est installé et sa version.

Pour revenir à l'appli officielle : `"adBlock": false` dans `regie.config.json`.

> SmartTube n'est pas une appli Google. Bloquer les pubs va contre les conditions d'utilisation de YouTube ; l'option officielle sans pub est **YouTube Premium**.
