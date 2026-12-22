# LEONE · Passerelle de la résidence (PC portable Debian)

Un vieux PC portable sous **Debian 12 ou 13**, posé dans un coin de la résidence, capot fermé et branché sur secteur, fait le lien entre le réseau de la résidence et le site LEONE :

| Service | Ce qu'il fait |
|---|---|
| **`leone-regie`** | La régie du cinéma (version Linux de `regie.ps1`). Elle pilote le projecteur JMGO (`192.168.1.52`) par ADB : avant-séance, lancement du film, télécommande du site, allumage et veille. |
| **`leone-hub`** | Le hub de l'imprimante Canon (`192.168.1.115`). Il envoie au site l'état de l'imprimante (encre, papier, bourrage, hors ligne) et sert la page de scan sur le port **8080**. |

Les deux services démarrent tout seuls à l'allumage et redémarrent tout seuls en cas de plantage. Ils tournent sous un utilisateur dédié `leone`, jamais en root.

## 1. Installer (10 minutes, une seule fois)

Sur le portable, connecte-toi en **root** : en SSH, ou avec `su -` dans un terminal. Lance ensuite ces trois commandes :

```bash
apt-get install -y git
```

```bash
git clone --depth 1 https://github.com/JK-ASFC/portfolio.git /opt/leone/src
```

```bash
bash /opt/leone/src/tools/passerelle/install.sh --wifi
```

Avec `--wifi`, le script te demande le mot de passe du Wi-Fi **« Leone R+1 »**. Rien ne s'affiche quand tu le tapes, c'est normal.

Le script peut être relancé sans risque, autant de fois que tu veux. Voici ce qu'il fait :
- il installe `adb`, Python et les **pilotes Wi-Fi / Bluetooth** (composant `non-free-firmware` de Debian) ;
- **capot fermé = rien ne se passe**, et la veille et l'hibernation sont désactivées ;
- il coupe l'économie d'énergie du Wi-Fi, pour qu'il ne décroche pas la nuit ;
- il active les **mises à jour de sécurité automatiques**. Si une mise à jour du noyau l'exige, le portable redémarre tout seul à 4 h 30 ;
- il enregistre le Wi-Fi « Leone R+1 » : le portable s'y connecte tout seul dès qu'il le capte, et reste sur le réseau actuel en attendant ;
- il crée l'utilisateur `leone`, les dossiers `/opt/leone` (programmes) et `/var/lib/leone` (données), et les deux services.

## 2. Les clés (une seule fois, depuis le site)

| Clé | Où la créer | Commande sur le portable |
|---|---|---|
| Régie du cinéma | Organiser → Cinéma → « 🔑 Générer une clé de régie », puis « ⬇️ regie.config.json » | `leone cle-regie /chemin/vers/regie.config.json` (ou `leone cle-regie` tout court pour coller la clé) |
| Hub de l'imprimante | Organiser → 🖨️ Imprimante → « 🔑 Créer la clé du hub » (affichée une seule fois) | `leone cle-hub` |

Les clés restent sur le portable, dans des fichiers lisibles seulement par root et `leone`. Elles ne vont **jamais** sur GitHub.

Pour envoyer le fichier `regie.config.json` depuis ton PC Windows vers le portable :

```bash
scp regie.config.json root@ADRESSE-DU-PORTABLE:/root/
```

Puis, sur le portable :

```bash
leone cle-regie /root/regie.config.json
```

## 3. Les commandes utiles

| Commande | À quoi ça sert |
|---|---|
| `leone etat` | Services, adresse IP, clés présentes, derniers messages |
| `leone verifier` | Teste le site, la clé de régie, le projecteur, l'imprimante et la page de scan |
| `leone regie` | Menu de la régie : tester, lancer le film, **associer le projecteur**, allumer, veille, YouTube sans pub |
| `leone journal` / `leone journal hub` | Messages en direct (Ctrl+C pour quitter) |
| `leone inventaire` | Matériel, batterie, Wi-Fi (puce, pilote, firmware, réseaux visibles), Bluetooth (scan 15 s) |
| `leone wifi` | (Ré)enregistre le Wi-Fi « Leone R+1 » |
| `leone securiser-ssh` | Connexion root par clé SSH seulement |
| `leone mettre-a-jour` | Récupère la dernière version du site sur GitHub et réinstalle |

## 4. Sécurité du portable (à faire tout de suite)

1. **Change le mot de passe root** : tape `passwd` sur le portable. Choisis au moins 12 caractères.
2. **Crée une clé SSH** sur ton PC (une seule fois) :

   ```bash
   ssh-keygen -t ed25519
   ```

3. **Copie-la sur le portable.** Sous Windows, dans PowerShell :

   ```powershell
   type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh root@ADRESSE-DU-PORTABLE "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"
   ```

4. **Vérifie** que `ssh root@ADRESSE-DU-PORTABLE` entre sans demander de mot de passe.
5. Sur le portable, lance `leone securiser-ssh`. Root ne pourra plus se connecter avec un mot de passe, seulement avec la clé.

## 5. Le jour du déménagement à la résidence

1. **Adresse fixe dans la box.** Dans l'interface de la box, section DHCP / « baux statiques » :
   - réserve **`192.168.1.50`** pour le portable (son adresse matérielle Wi-Fi est affichée par `leone inventaire`, ligne `wl…`) ;
   - vérifie aussi que le projecteur a bien `192.168.1.52` et l'imprimante `192.168.1.115`.
   Redémarre ensuite le portable.
2. `leone etat` → l'adresse doit être `192.168.1.50`, et les deux services « en marche ».
3. **Projecteur** : `leone regie` puis :
   - **4** (associer, si le projecteur est en « Débogage sans fil ») ;
   - puis **1** (vérifier). Accepte « Autoriser le débogage » sur l'écran du projecteur et coche « Toujours autoriser ».
4. `leone verifier` → tout doit être vert : site, clé, projecteur, imprimante, page de scan.
5. Sur le site, **Organiser → Régie** : l'état « régie connectée » s'affiche. Essaie un bouton de la télécommande.
6. Sur le site, **Organiser → 🖨️ Imprimante** : mets « Adresse de la page de scan » = `http://192.168.1.50:8080`.
7. **Arrête la régie Windows** si elle tourne encore sur un autre PC : deux régies en même temps se disputeraient les commandes.
8. Test final : **Menu 2 (Tester)** dans `leone regie` (avant-séance de 90 s puis le film).

## 6. Le BIOS (à faire à la main)

Pour que le portable se rallume tout seul après une coupure de courant, cherche dans le BIOS une option du type :
- « Power On AC », « AC Power Recovery », « Restore on AC Power Loss » ou « Wake on AC » → **Activé / On**.

Pour entrer dans le BIOS, appuie sur F2, F10, F12 ou Suppr au démarrage, selon la marque.

Beaucoup de portables n'ont pas cette option. Dans ce cas, la batterie sert d'onduleur pendant les petites coupures. Après une longue coupure, il faut rallumer le portable à la main.

Sur certains portables, on peut aussi **limiter la charge à 80 %**, ce qui ménage la batterie branchée en permanence. `leone inventaire` indique si c'est possible.

## 6 bis. Ce que fait la passerelle en plus (hub 1.1)

- **📶 Réseau** : toutes les 5 minutes, elle vérifie la box, Internet, les DNS et le Wi-Fi, et l'envoie au site (Vivre ensemble → Wi-Fi & Internet, et alerte sur la TV en cas de panne). Test à la main : `leone reseau`.
- **🖍️ Encre** : l'historique des niveaux sert à la prévision « encre à commander » sur la page Imprimante (rien à faire).
- **🎵 Musique de la salle commune** : copie des MP3 / OGG / FLAC dans `/var/lib/leone/musique` (clé USB ou `scp`), puis pilote depuis le site (Vivre ensemble → Musique, organisateurs connectés). Le son sort par la carte son du portable (prise jack ou HDMI vers l'enceinte). `leone musique` rappelle le dossier.
- **💾 Sauvegarde** : chaque nuit (après 3 h), le contenu du site (événements, infos, mode d'emploi, inventaire, réglages, séances, sondages, recettes des résidents) est enregistré dans `/var/lib/leone/sauvegardes`, 30 jours gardés. Jamais de prénoms des réponses, d'abonnements ni de clés. À la main : `leone sauvegarde`. Pour une copie hors du portable, recopie ce dossier sur une clé USB de temps en temps.
- Après mise à jour (`leone mettre-a-jour`), le paquet **mpv** est installé et l'utilisateur `leone` peut utiliser la carte son.

## 7. Idées d'automatisations (facultatives)

À ajouter seulement si elles te servent. Rien n'est installé d'office.
- **Nom réseau** : le paquet `avahi-daemon` rend le portable joignable sous le nom `nom-du-portable.local`, sans retenir l'adresse IP.
- **Surveillance** : une alerte sur le site si la régie ou le hub ne donne plus signe de vie depuis 15 min. Le site voit déjà la dernière connexion de la régie (`last_seen`).
- **Sauvegarde** : copie chaque nuit de `/var/lib/leone` et `/opt/leone/hub/config.json` sur une clé USB.
- **Allumage du projecteur programmé**, indépendant des séances (par exemple écran « Prochaine séance » le soir).

## Bon à savoir

- **Configuration de la régie** : `/var/lib/leone/regie/regie.config.json`. C'est le même format que pour Windows ; `projectorIp`, `adbPort`, `packages` et `pressPlay` se règlent pareil. Voir `tools/cinema-regie/LISEZMOI.md`.
- **Configuration du hub** : `/opt/leone/hub/config.json`. Pour « Recevoir par mail », remplis la partie `smtp` : voir `printer/hub/README.md`.
- Après une modification à la main : `systemctl restart leone-regie` (ou `leone-hub`).
- Les scans ne sont jamais écrits sur le disque. La régie garde seulement sa mémoire des séances lancées (`regie.state.json`).
