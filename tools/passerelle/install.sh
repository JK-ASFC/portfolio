#!/usr/bin/env bash
# =====================================================================
#  LEONE · Passerelle de la résidence (Debian 12 / 13)
#  ---------------------------------------------------------------------
#  Transforme un PC portable Debian en passerelle entre le réseau de la
#  résidence et le site LEONE :
#    • régie du cinéma (projecteur JMGO par ADB)   → service leone-regie
#    • hub de l'imprimante (état + page de scan)   → service leone-hub
#    • portable toujours allumé (capot fermé, pas de veille),
#      mises à jour de sécurité automatiques, Wi-Fi « Leone R+1 ».
#
#  Utilisation (en root) :
#    bash install.sh                 installe ou met à jour tout (sans rien casser)
#    bash install.sh --wifi          + enregistre le Wi-Fi « Leone R+1 » (mot de passe demandé)
#    bash install.sh --inventaire    affiche seulement l'inventaire du portable
#
#  Le script peut être relancé autant de fois que l'on veut (idempotent).
#  Il n'écrit JAMAIS de secret dans le dépôt : les clés et le mot de passe
#  Wi-Fi restent sur le portable, dans des fichiers lisibles par root/leone seulement.
# =====================================================================
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"     # racine du dépôt
PREFIX=/opt/leone
DATA=/var/lib/leone
SSID_DEFAUT="Leone R+1"
PROJECTEUR=192.168.1.52
IMPRIMANTE=192.168.1.115

vert() { printf '\033[32m%s\033[0m\n' "$*"; }
jaune() { printf '\033[33m%s\033[0m\n' "$*"; }
rouge() { printf '\033[31m%s\033[0m\n' "$*"; }
titre() { printf '\n\033[1;36m== %s ==\033[0m\n' "$*"; }

[ "$(id -u)" -eq 0 ] || { rouge "À lancer en root (su - puis bash install.sh)."; exit 1; }

FAIRE_WIFI=0; SEULEMENT_INVENTAIRE=0
for a in "$@"; do
  case "$a" in
    --wifi) FAIRE_WIFI=1 ;;
    --inventaire) SEULEMENT_INVENTAIRE=1 ;;
    -h|--help) sed -n '2,22p' "$0"; exit 0 ;;
    *) rouge "Option inconnue : $a"; exit 1 ;;
  esac
done

# ------------------------------------------------------------------ 1. inventaire
if [ "$SEULEMENT_INVENTAIRE" -eq 1 ]; then
  exec bash "$SRC/tools/passerelle/leone" inventaire
fi

# ------------------------------------------------------------------ 2. paquets
titre "Paquets Debian"
. /etc/os-release
# dépôts « non-free-firmware » (pilotes Wi-Fi / Bluetooth propriétaires)
if [ -f /etc/apt/sources.list.d/debian.sources ]; then
  if ! grep -q "non-free-firmware" /etc/apt/sources.list.d/debian.sources; then
    sed -i -E '/^Components:/ s/$/ non-free-firmware/' /etc/apt/sources.list.d/debian.sources
    jaune "Composant non-free-firmware ajouté à debian.sources"
  fi
elif [ -f /etc/apt/sources.list ]; then
  if grep -qE '^deb .*debian' /etc/apt/sources.list && ! grep -q "non-free-firmware" /etc/apt/sources.list; then
    sed -i -E '/^deb .*debian/ s/$/ non-free-firmware/' /etc/apt/sources.list
    jaune "Composant non-free-firmware ajouté à sources.list"
  fi
fi
# le CD d'installation reste parfois dans les sources et bloque apt
sed -i -E 's/^(deb cdrom:)/# \1/' /etc/apt/sources.list 2>/dev/null || true

export DEBIAN_FRONTEND=noninteractive
apt-get update -q
PAQUETS=(python3 python3-pil adb mpv alsa-utils git curl ca-certificates network-manager wpasupplicant iw rfkill bluez
         pciutils usbutils unattended-upgrades apt-listchanges needrestart openssh-server
         firmware-misc-nonfree firmware-iwlwifi firmware-realtek firmware-atheros firmware-brcm80211)
DISPO=()
for p in "${PAQUETS[@]}"; do
  if apt-cache show "$p" >/dev/null 2>&1; then DISPO+=("$p"); else jaune "  (paquet $p introuvable : ignoré)"; fi
done
apt-get install -y -q --no-install-recommends "${DISPO[@]}"
vert "Paquets installés ✓"

# ------------------------------------------------------------------ 3. toujours allumé
titre "Portable toujours allumé"
mkdir -p /etc/systemd/logind.conf.d
cat > /etc/systemd/logind.conf.d/50-leone-passerelle.conf <<'EOF'
# LEONE : le portable reste allumé capot fermé et ne se met jamais en veille tout seul
[Login]
HandleLidSwitch=ignore
HandleLidSwitchExternalPower=ignore
HandleLidSwitchDocked=ignore
HandleSuspendKey=ignore
HandleHibernateKey=ignore
IdleAction=ignore
EOF
systemctl mask --quiet sleep.target suspend.target hibernate.target hybrid-sleep.target suspend-then-hibernate.target
systemctl kill -s HUP systemd-logind 2>/dev/null || true   # relit la configuration sans fermer les sessions
vert "Capot fermé = rien ne se passe ; veille et hibernation désactivées ✓"

# Wi-Fi sans économie d'énergie (sinon il décroche la nuit)
mkdir -p /etc/NetworkManager/conf.d
cat > /etc/NetworkManager/conf.d/50-leone-wifi.conf <<'EOF'
[connection]
wifi.powersave = 2
EOF

# ------------------------------------------------------------------ 4. mises à jour de sécurité
titre "Mises à jour de sécurité automatiques"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF
cat > /etc/apt/apt.conf.d/52leone-unattended <<'EOF'
// LEONE : redémarrage automatique à 4 h 30 seulement si une mise à jour l'exige (noyau…)
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:30";
Unattended-Upgrade::Remove-Unused-Kernel-Packages "true";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
EOF
systemctl enable --now --quiet apt-daily.timer apt-daily-upgrade.timer
vert "unattended-upgrades actif (sécurité Debian chaque jour, redémarrage éventuel à 4 h 30) ✓"

# ------------------------------------------------------------------ 5. réseau
titre "Réseau"
systemctl enable --now --quiet NetworkManager
# Une interface décrite dans /etc/network/interfaces n'est pas gérée par NetworkManager.
if grep -qE '^\s*(auto|allow-hotplug|iface)\s+wl' /etc/network/interfaces 2>/dev/null; then
  jaune "Le Wi-Fi est configuré dans /etc/network/interfaces (ifupdown) : NetworkManager ne le gère pas."
  jaune "  → je n'y touche pas maintenant pour ne pas couper la connexion SSH."
  jaune "  → au moment du passage à la résidence : leone wifi-nm  (bascule le Wi-Fi vers NetworkManager)."
fi
if [ "$FAIRE_WIFI" -eq 1 ]; then
  bash "$SRC/tools/passerelle/leone" wifi "$SSID_DEFAUT"
else
  if grep -qxF "$SSID_DEFAUT" <<<"$(nmcli -t -f NAME connection show 2>/dev/null)"; then
    vert "Profil Wi-Fi « $SSID_DEFAUT » déjà enregistré ✓"
  else
    jaune "Wi-Fi « $SSID_DEFAUT » pas encore enregistré : lance  leone wifi  (le mot de passe sera demandé)."
  fi
fi

# ------------------------------------------------------------------ 6. utilisateur et fichiers
titre "Utilisateur leone et programmes"
if ! id leone >/dev/null 2>&1; then
  useradd --system --home-dir "$DATA" --create-home --shell /usr/sbin/nologin --comment "LEONE passerelle" leone
  vert "Utilisateur système « leone » créé"
fi
install -d -o leone -g leone -m 0750 "$DATA" "$DATA/regie" "$DATA/sauvegardes"
install -d -o leone -g leone -m 0775 "$DATA/musique"   # 🎵 mets ici les MP3 de la salle commune
usermod -aG audio leone 2>/dev/null || true
install -d -o root -g root -m 0755 "$PREFIX" "$PREFIX/regie" "$PREFIX/bin"
install -d -o root -g leone -m 0750 "$PREFIX/hub"

install -o root -g root -m 0755 "$SRC/tools/cinema-regie/regie_linux.py" "$PREFIX/regie/regie_linux.py"
install -o root -g root -m 0755 "$SRC/tools/cinema-regie/playlist_hub.py" "$PREFIX/regie/playlist_hub.py"
install -o root -g root -m 0644 "$SRC/tools/cinema-regie/regie.config.example.json" "$PREFIX/regie/regie.config.example.json"
install -o root -g root -m 0755 "$SRC/printer/hub/leone_printer_hub.py" "$PREFIX/hub/leone_printer_hub.py"
install -o root -g root -m 0644 "$SRC/printer/hub/config.example.json" "$PREFIX/hub/config.example.json"
install -o root -g root -m 0755 "$SRC/tools/passerelle/leone" /usr/local/bin/leone
echo "$SRC" > "$PREFIX/source"

# valeurs publiques du site (adresse Supabase + clé « anon », publique par nature)
SUPA_URL="$(grep -oE 'supabaseUrl:\s*"[^"]*"' "$SRC/js/config.js" | sed -E 's/.*"([^"]*)"/\1/')"
SUPA_ANON="$(grep -oE 'supabaseAnonKey:\s*"[^"]*"' "$SRC/js/config.js" | sed -E 's/.*"([^"]*)"/\1/')"
export SUPA_URL SUPA_ANON PROJECTEUR IMPRIMANTE

# configuration de la régie : créée une fois, jamais écrasée (la clé de régie s'importe avec  leone cle-regie)
RCFG="$DATA/regie/regie.config.json"
if [ ! -f "$RCFG" ]; then
  python3 - "$PREFIX/regie/regie.config.example.json" "$RCFG" <<'PY'
import json, os, sys
c = json.load(open(sys.argv[1], encoding="utf-8"))
c.update(projectorIp=os.environ["PROJECTEUR"], supabaseUrl=os.environ["SUPA_URL"], anonKey=os.environ["SUPA_ANON"], regieKey="")
json.dump(c, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=2)
PY
  jaune "Configuration de la régie créée : il manque la clé de régie (leone cle-regie)."
fi
chown leone:leone "$RCFG"; chmod 0600 "$RCFG"

# configuration du hub : créée une fois, jamais écrasée (la clé du hub s'ajoute avec  leone cle-hub)
HCFG="$PREFIX/hub/config.json"
if [ ! -f "$HCFG" ]; then
  python3 - "$PREFIX/hub/config.example.json" "$HCFG" <<'PY'
import json, os, sys
c = json.load(open(sys.argv[1], encoding="utf-8"))
c.update(printer_ip=os.environ["IMPRIMANTE"], supabase_url=os.environ["SUPA_URL"], anon_key=os.environ["SUPA_ANON"], hub_token="")
c["smtp"] = {"host": "", "port": 465, "starttls": False, "user": "", "password": "", "from": ""}
json.dump(c, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=2)
PY
  jaune "Configuration du hub créée : il manque la clé du hub (leone cle-hub)."
fi
chown root:leone "$HCFG"; chmod 0640 "$HCFG"
vert "Programmes dans $PREFIX, données dans $DATA ✓"

# ------------------------------------------------------------------ 7. services systemd
titre "Services"
cat > /etc/systemd/system/leone-regie.service <<EOF
[Unit]
Description=LEONE - régie du cinéma (projecteur JMGO par ADB)
After=network-online.target
Wants=network-online.target

[Service]
User=leone
Group=leone
WorkingDirectory=$DATA/regie
Environment=HOME=$DATA
Environment=LEONE_REGIE_CONFIG=$DATA/regie/regie.config.json
Environment=PYTHONIOENCODING=utf-8
ExecStart=/usr/bin/python3 -u $PREFIX/regie/regie_linux.py
Restart=always
RestartSec=10
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=$DATA

[Install]
WantedBy=multi-user.target
EOF
cat > /etc/systemd/system/leone-hub.service <<EOF
[Unit]
Description=LEONE - hub de l'imprimante (état + page de scan :8080)
After=network-online.target
Wants=network-online.target

[Service]
User=leone
Group=leone
WorkingDirectory=$PREFIX/hub
Environment=PYTHONIOENCODING=utf-8
ExecStart=/usr/bin/python3 -u $PREFIX/hub/leone_printer_hub.py $PREFIX/hub/config.json
Restart=always
RestartSec=10
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=yes
# 💾 sauvegardes quotidiennes du contenu du site ; 🎵 musique de la salle commune (carte son)
ReadWritePaths=$DATA/sauvegardes
SupplementaryGroups=audio

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --quiet NetworkManager-wait-online.service 2>/dev/null || true
systemctl enable --quiet leone-regie.service leone-hub.service
systemctl restart leone-regie.service leone-hub.service
sleep 3
for s in leone-regie leone-hub; do
  if systemctl is-active --quiet "$s"; then vert "$s : en marche ✓"; else rouge "$s : arrêté (voir : journalctl -u $s -n 30)"; fi
done

titre "Terminé"
cat <<EOF
Prochaines étapes (voir tools/passerelle/LISEZMOI.md) :
  leone etat          état des services et du réseau
  leone cle-regie     importer regie.config.json téléchargé sur le site (Organiser → Cinéma)
  leone cle-hub       coller la clé du hub (Organiser → 🖨️ Imprimante)
  leone wifi          enregistrer le Wi-Fi « $SSID_DEFAUT »
  leone verifier      tester la régie (site + projecteur) et le hub
  leone securiser-ssh connexion root par clé SSH seulement
EOF
