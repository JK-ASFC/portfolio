# 🖨️ Hub de l'imprimante LEONE (Canon PIXMA TS4150i)

Petit programme à faire tourner **en permanence** sur un appareil branché au Wi-Fi **Leone R+1**
(Raspberry Pi, vieux PC portable, mini-PC de la salle TV…). Il :

1. envoie au site l'**état de l'imprimante** toutes les 5 minutes (encre, papier, bourrage, hors ligne, version) :
   la page 🖨️ Imprimante l'affiche et les problèmes partent en **notification** ;
2. offre une **page de scan** dans le navigateur : `http://<adresse-du-hub>:8080`
   (scanner plusieurs pages, télécharger en PDF / JPEG, recevoir le PDF par mail).

Aucune bibliothèque à installer : **Python 3.8 ou plus** suffit.
Les scans restent seulement en mémoire 30 minutes, jamais sur le disque, jamais sur le site.

## Installation (10 minutes)

1. Copie le dossier `printer/hub/` sur l'appareil.
2. Copie `config.example.json` en **`config.json`** et remplis-le :
   - `anon_key` : la clé publique `supabaseAnonKey` de `js/config.js` ;
   - `hub_token` : sur le site, **Organiser → 🖨️ Imprimante → 🔑 Créer la clé du hub** (elle n'est affichée qu'une fois) ;
   - `smtp` (facultatif, pour « Recevoir par mail ») : l'adresse générique des scans. Avec Gmail, crée un
     **mot de passe d'application** (Compte Google → Sécurité → Validation en 2 étapes → Mots de passe des applications).
   - ⚠️ `config.json` contient des secrets : ne le mets **jamais** sur GitHub.
3. Teste : `python3 leone_printer_hub.py --check` → doit afficher l'état et les niveaux d'encre.
4. Lance : `python3 leone_printer_hub.py` → la page de scan est sur `http://<adresse-du-hub>:8080`.
5. Donne une **adresse fixe** au hub dans la box (comme l'imprimante), puis indique-la sur le site
   (Organiser → 🖨️ Imprimante → « Adresse de la page de scan », ex. `http://192.168.1.50:8080`).

## Démarrage automatique

**Passerelle LEONE (PC portable Debian)** : `tools/passerelle/install.sh` fait tout (dossier `/opt/leone/hub`, utilisateur `leone`, service `leone-hub`), puis `leone cle-hub` pour coller la clé.

**Raspberry Pi / Linux** — fichier `/etc/systemd/system/leone-hub.service` :

```ini
[Unit]
Description=Hub imprimante LEONE
After=network-online.target
Wants=network-online.target

[Service]
WorkingDirectory=/home/pi/hub
ExecStart=/usr/bin/python3 /home/pi/hub/leone_printer_hub.py
Restart=always
User=pi

[Install]
WantedBy=multi-user.target
```

puis `sudo systemctl enable --now leone-hub`.

**Windows** — Planificateur de tâches → Créer une tâche → Déclencheur « Au démarrage » →
Action : `pythonw.exe` avec l'argument `C:\chemin\hub\leone_printer_hub.py` → cocher « Exécuter même si l'utilisateur n'est pas connecté ».

## Bon à savoir

- Le scan utilise le protocole **eSCL / AirScan** de l'imprimante (vitre A4, 150 / 300 / 600 dpi).
- L'imprimante a aussi sa propre page web (Remote UI) : `http://192.168.1.115` (niveaux d'encre, réglages, mise à jour du firmware).
- Le hub ne garde aucun historique de qui a scanné quoi.
