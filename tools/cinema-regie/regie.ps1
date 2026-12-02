<#
  LEONE — Régie du cinéma (Windows, PowerShell 5.1 ou plus)
  ----------------------------------------------------------
  Tourne sur un PC du même réseau que le projecteur (JMGO N1S Ultra 4K, mode développeur activé)
  et le pilote par ADB :
    • à « début du film − avant-séance » : ouvre l'avant-séance LEONE (pubs + bandes-annonces + « Bonne séance ») ;
    • à l'heure du film : lance le film sur la plateforme (Disney+, Netflix, Prime Video, YouTube) ;
    • exécute les boutons de la télécommande du site (Organiser → Cinéma).

  Utilisation (dans ce dossier) :
    lancer-regie.bat            → régie automatique (laisser la fenêtre ouverte)
    lancer-regie.bat -Check     → vérifie ADB, le projecteur, les applis installées et le site
    lancer-regie.bat -Test      → test complet : avant-séance de 90 s puis lancement du film de la prochaine séance
    lancer-regie.bat -Test -Session <id>   → test sur une séance précise
    lancer-regie.bat -Film      → lance tout de suite le film de la prochaine séance
    lancer-regie.bat -Pair      → associe le PC au projecteur (« Débogage sans fil », Android 11+)
#>
param([switch]$Check, [switch]$Test, [switch]$Film, [switch]$Pair, [string]$Session = "")

$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}

$Here = Split-Path -Parent $MyInvocation.MyCommand.Path
$ConfigPath = Join-Path $Here "regie.config.json"
$StatePath = Join-Path $Here "regie.state.json"

function Log([string]$m, [string]$color = "Gray") { Write-Host ("[{0}] {1}" -f (Get-Date -Format "dd/MM HH:mm:ss"), $m) -ForegroundColor $color }

if (-not (Test-Path $ConfigPath)) {
  $dl = Get-ChildItem -Path $Here -Filter "regie.config*.json" | Where-Object { $_.Name -ne "regie.config.example.json" } | Select-Object -First 1
  if ($dl) { Rename-Item $dl.FullName "regie.config.json"; Log "Fichier de configuration trouvé : $($dl.Name) → regie.config.json" "Green" }
}
if (-not (Test-Path $ConfigPath)) {
  Log "Fichier regie.config.json introuvable." "Red"
  Log "Sur le site : Organiser > Cinéma > « Générer une clé de régie », copie le bloc affiché dans un fichier regie.config.json à côté de ce script." "Yellow"
  exit 1
}
$cfg = Get-Content $ConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
function Opt($name, $default) { if ($null -ne $cfg.$name -and "$($cfg.$name)" -ne "") { return $cfg.$name } return $default }

$ProjectorIp = Opt "projectorIp" "192.168.1.52"
$AdbPort = Opt "adbPort" 5555
$SiteUrl = (Opt "siteUrl" "https://jk-asfc.github.io/portfolio/").TrimEnd("/") + "/"
$Supabase = (Opt "supabaseUrl" "").TrimEnd("/")
$AnonKey = Opt "anonKey" ""
$RegieKey = Opt "regieKey" ""
$Browser = Opt "browserPackage" "de.ozerov.fully"
$PlayDelay = [int](Opt "playKeyDelaySec" 12)
$PollSec = [int](Opt "pollSeconds" 2)
$TestSec = 90

# applis des plateformes (Android TV / Google TV) — modifiables dans regie.config.json : "packages": { "disney": "..." }
$Pkg = @{ disney = "com.disney.disneyplus"; netflix = "com.netflix.ninja"; prime = "com.amazon.amazonvideo.livingroom"; youtube = "com.google.android.youtube.tv"; other = "" }
if ($cfg.packages) { foreach ($p in $cfg.packages.PSObject.Properties) { $Pkg[$p.Name] = "$($p.Value)" } }
# faut-il appuyer sur OK pour démarrer la lecture une fois la fiche du film ouverte ?
$PressPlay = @{ disney = $true; prime = $true; netflix = $false; youtube = $false; other = $false }
if ($cfg.pressPlay) { foreach ($p in $cfg.pressPlay.PSObject.Properties) { $PressPlay[$p.Name] = [bool]$p.Value } }

# ---------------------------------------------------------------- ADB
function Find-Adb {
  $c = Opt "adbPath" ""
  if ($c -and (Test-Path $c)) { return $c }
  foreach ($p in @((Join-Path $Here "platform-tools\adb.exe"), (Join-Path $Here "adb.exe"))) { if (Test-Path $p) { return $p } }
  $cmd = Get-Command adb -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  return $null
}
$AdbExe = Find-Adb
if (-not $AdbExe) {
  # première utilisation : on télécharge l'outil officiel Android (adb) dans ce dossier
  Log "Première utilisation : téléchargement de l'outil Android (adb) chez Google…" "Yellow"
  try {
    $zip = Join-Path $Here "platform-tools.zip"
    Invoke-WebRequest -Uri "https://dl.google.com/android/repository/platform-tools-latest-windows.zip" -OutFile $zip -UseBasicParsing
    Expand-Archive -Path $zip -DestinationPath $Here -Force
    Remove-Item $zip -Force
    $AdbExe = Find-Adb
    Log "Outil Android installé ✓" "Green"
  } catch { Log "Téléchargement impossible : $($_.Exception.Message)" "Red" }
}
if (-not $AdbExe) {
  Log "adb.exe introuvable. Télécharge « SDK Platform-Tools for Windows » (developer.android.com/tools/releases/platform-tools) et dézippe le dossier platform-tools à côté de ce script." "Red"
  exit 1
}
$Serial = "${ProjectorIp}:${AdbPort}"

function Adb([string[]]$a) {
  $old = $ErrorActionPreference; $ErrorActionPreference = "Continue"
  # les messages d'adb sur la sortie d'erreur ne sont pas des erreurs PowerShell : on les garde en simple texte
  try {
    $lines = & $AdbExe @a 2>&1 | ForEach-Object { if ($_ -is [System.Management.Automation.ErrorRecord]) { $_.Exception.Message } else { "$_" } }
    return (($lines | Out-String)).Trim()
  } finally { $ErrorActionPreference = $old }
}
$script:LastConnect = [DateTime]::MinValue
# Débogage sans fil (Android 11+) : le port change à chaque redémarrage du projecteur.
# On le retrouve tout seul grâce à la découverte réseau d'ADB (mDNS).
function Find-WirelessPort {
  $out = Adb @("mdns", "services")
  foreach ($line in ($out -split "`n")) {
    if ($line -match "_adb-tls-connect" -and $line -match ([regex]::Escape($ProjectorIp) + ":(\d+)")) { return [int]$Matches[1] }
  }
  return $null
}
function Save-Port([int]$port) {
  try {
    $j = Get-Content $ConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($j.PSObject.Properties.Name -contains "adbPort") { $j.adbPort = $port } else { $j | Add-Member -NotePropertyName adbPort -NotePropertyValue $port }
    ($j | ConvertTo-Json -Depth 5) | Set-Content $ConfigPath -Encoding UTF8
  } catch {}
}
function Try-Connect([string]$serial) {
  $out = Adb @("connect", $serial)
  if ($out -notmatch "connected") { return $out }
  Start-Sleep -Milliseconds 800
  $state = Adb @("-s", $serial, "get-state")
  if ($state -match "^device") { return "OK" }
  if ($state -match "unauthorized") { return "UNAUTHORIZED" }
  return $state
}
function Ensure-Connected([switch]$Force) {
  $state = Adb @("-s", $script:Serial, "get-state")
  if ($state -match "^device") { return $true }
  if (-not $Force -and ((Get-Date) - $script:LastConnect).TotalSeconds -lt 20) { return $false }
  $script:LastConnect = Get-Date
  $r = Try-Connect $script:Serial
  if ($r -ne "OK" -and $r -ne "UNAUTHORIZED") {
    $port = Find-WirelessPort
    if ($port -and "${ProjectorIp}:$port" -ne $script:Serial) {
      Log "Débogage sans fil : nouveau port trouvé ($port)" "Cyan"
      $script:Serial = "${ProjectorIp}:$port"
      $r = Try-Connect $script:Serial
      if ($r -eq "OK") { Save-Port $port }
    }
  }
  if ($r -eq "OK") { Log "Projecteur connecté ($($script:Serial))" "Green"; return $true }
  if ($r -eq "UNAUTHORIZED") { Log "Le projecteur demande l'autorisation : accepte « Autoriser le débogage » sur l'écran (coche « Toujours autoriser »)." "Yellow"; return $false }
  Log "Connexion ADB impossible ($($script:Serial)) : $r" "Yellow"
  Log "  → Si le projecteur est en « Débogage sans fil » et que c'est la première fois : choisis « Associer le projecteur » dans le menu." "Yellow"
  return $false
}
function Pair-Projector {
  Log "Sur le projecteur : Options pour les développeurs > Débogage sans fil > « Associer l'appareil avec un code d'association »." "Cyan"
  Log "Une fenêtre affiche une adresse (ex. 192.168.1.52:41234) et un code à 6 chiffres. Laisse-la ouverte." "Cyan"
  $addr = (Read-Host "Adresse et port affichés dans cette fenêtre").Trim()
  if ($addr -match "^\d+$") { $addr = "${ProjectorIp}:$addr" }
  $code = (Read-Host "Code à 6 chiffres").Trim()
  $out = Adb @("pair", $addr, $code)
  Log $out
  if ($out -notmatch "Successfully paired") { Log "Association refusée : vérifie l'adresse, le port et le code (le code change à chaque fois)." "Red"; return }
  Log "Association réussie ✓" "Green"
  Start-Sleep -Seconds 2
  $port = Find-WirelessPort
  if (-not $port) {
    $p = (Read-Host "Port de connexion affiché sur l'écran « Débogage sans fil » (sous « Adresse IP et port »)").Trim()
    if ($p -match "(\d+)$") { $port = [int]$Matches[1] }
  }
  if ($port) {
    $script:Serial = "${ProjectorIp}:$port"
    $r = Try-Connect $script:Serial
    if ($r -eq "OK") { Save-Port $port; Log "Projecteur connecté ($($script:Serial)) ✓ — c'est réglé." "Green" }
    else { Log "Connexion : $r" "Yellow" }
  }
}
function Shell([string]$cmd) { return Adb @("-s", $script:Serial, "shell", $cmd) }
function Key([string]$code) { [void](Shell "input keyevent $code") }
function Open-Url([string]$url, [string]$pkg) {
  if ($url -match "'") { throw "Adresse invalide (apostrophe) : $url" }
  # -f 0x10008000 = nouvelle tâche + on vide l'ancienne : l'appli ouvre bien CE lien même si elle était déjà ouverte
  $c = "am start -a android.intent.action.VIEW -f 0x10008000 -d '$url'"
  if ($pkg) { $c += " -p $pkg" }
  $out = Shell $c
  if ($out -match "Error|Exception|unable" -and $out -notmatch "brought to the front") { Log "  ↳ $out" "Yellow" }
  return $out
}

# ---------------------------------------------------------------- Site (Supabase)
$H = @{ apikey = $AnonKey; Authorization = "Bearer $AnonKey" }
function Api-Get([string]$path) { return Invoke-RestMethod -Uri "$Supabase/rest/v1/$path" -Headers $H -Method Get -TimeoutSec 20 }
function Api-Rpc([string]$fn, $body) {
  $bytes = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Compress -Depth 6))
  return Invoke-RestMethod -Uri "$Supabase/rest/v1/rpc/$fn" -Headers $H -Method Post -ContentType "application/json; charset=utf-8" -Body $bytes -TimeoutSec 20
}
function Get-Sessions {
  $since = [Uri]::EscapeDataString((Get-Date).ToUniversalTime().AddHours(-4).ToString("yyyy-MM-ddTHH:mm:ssZ"))
  return @(Api-Get "cinema_sessions?select=*&status=eq.scheduled&starts_at=gte.$since&order=starts_at")
}
function Get-SessionById([string]$id) { $r = @(Api-Get "cinema_sessions?select=*&id=eq.$id"); if ($r.Count) { return $r[0] } return $null }
function Start-Of($s) {
  # PowerShell 7 convertit déjà les dates JSON ; PowerShell 5.1 les laisse en texte
  if ($s.starts_at -is [DateTime]) { return $s.starts_at.ToLocalTime() }
  return ([DateTimeOffset]::Parse([string]$s.starts_at, [Globalization.CultureInfo]::InvariantCulture)).LocalDateTime
}
function Next-Session { $now = Get-Date; return (Get-Sessions | Where-Object { (Start-Of $_).AddMinutes($_.duration_min) -gt $now } | Select-Object -First 1) }

# ---------------------------------------------------------------- Actions cinéma
function Start-Preshow($s, [bool]$isTest) {
  Key "KEYCODE_WAKEUP"
  $u = "${SiteUrl}cinema.html#preshow/$($s.id)"
  if ($isTest) { $u += "/test" }
  Log "🎞️  Avant-séance « $($s.title) »$(if ($isTest) { ' (test 90 s)' })" "Cyan"
  [void](Open-Url $u $Browser)
}
# Séries et marathons : une séance peut avoir plusieurs parties (épisodes ou films), avec un entracte entre deux.
# Plan = heure de chaque partie. « Partie suivante » (télécommande) avance une partie : la suite se décale.
function Get-Plan($s) {
  $list = @()
  if ($s.kind -and $s.kind -ne "film" -and $s.parts -and @($s.parts).Count -gt 0) { $list = @($s.parts) }
  else { $list = @([pscustomobject]@{ title = $s.title; url = $s.watch_url; duration = $s.duration_min }) }
  $br = 0; if ($s.kind -and $s.kind -ne "film") { $br = [int]$s.break_min }
  $t = Start-Of $s; $plan = @(); $i = 0
  foreach ($p in $list) {
    $ovr = $Done["ovr:$($s.id):$i"]
    $st = if ($ovr) { [DateTime]::Parse($ovr) } else { $t }
    $en = $st.AddMinutes([int]$p.duration)
    $plan += ,@{ i = $i; n = $list.Count; title = [string]$p.title; url = [string]$p.url; start = $st; end = $en; brk = $br }
    $t = $en.AddMinutes($br); $i++
  }
  return ,$plan
}
function Start-Part($s, $part, [bool]$noMark = $false) {
  $pkg = $Pkg[$s.platform]
  $url = if ($part.url) { $part.url } else { [string]$s.watch_url }
  Key "KEYCODE_WAKEUP"
  $label = if ($part.n -gt 1) { "partie $($part.i + 1)/$($part.n) « $($part.title) »" } else { "« $($s.title) »" }
  Log "🎬 Lancement $label sur $($s.platform)" "Cyan"
  if ($url) { [void](Open-Url $url $pkg) }
  elseif ($pkg) { [void](Shell "monkey -p $pkg -c android.intent.category.LEANBACK_LAUNCHER 1") }
  if ($PressPlay[$s.platform]) {
    Start-Sleep -Seconds $PlayDelay
    Key "KEYCODE_DPAD_CENTER"
    Log "  ↳ appui sur OK (lecture)"
  }
  if (-not $noMark) { Mark "film:$($s.id):$($part.i)" }   # un test ne compte pas comme séance lancée
  return $label
}
function Start-Film($s, [bool]$noMark = $false) { $plan = Get-Plan $s; return (Start-Part $s $plan[0] $noMark) }
function Start-Intermission($s, [int]$nextIndex) {
  Log "☕ Entracte avant la partie $($nextIndex + 1)" "Cyan"
  [void](Open-Url "${SiteUrl}cinema.html#intermission/$($s.id)/$nextIndex" $Browser)
}
# « Partie suivante » : lance tout de suite la prochaine partie pas encore lancée, et décale la suite
function Start-NextPart($s) {
  $plan = Get-Plan $s
  foreach ($p in $plan) {
    if (-not $Done["film:$($s.id):$($p.i)"] -and -not ($p.i -eq 0 -and $Done["film:$($s.id)"])) {
      Mark "ovr:$($s.id):$($p.i)"   # la partie démarre maintenant (heure enregistrée)
      return (Start-Part $s $p)
    }
  }
  throw "toutes les parties ont déjà été lancées"
}
function Show-Lobby { [void](Open-Url "${SiteUrl}cinema.html" $Browser); Log "🖥️  Écran « Prochaine séance »" "Cyan" }
$script:PendingFilm = $null
function Run-Test($s) {
  if (-not $s) { Log "Aucune séance à venir pour le test. Ajoute-en une dans Organiser > Cinéma." "Yellow"; return }
  Start-Preshow $s $true
  for ($i = $TestSec; $i -gt 0; $i -= 10) { Log "   … film dans $i s"; Start-Sleep -Seconds ([Math]::Min(10, $i)) }
  [void](Start-Film $s $true)
}

# ---------------------------------------------------------------- Son et état du projecteur
$script:SavedVol = 8
function Get-Volume {
  # volume du son « média » (flux 3) : « volume is 7 in range [0..15] »
  foreach ($c in @("cmd media_session volume --stream 3 --get", "media volume --stream 3 --get")) {
    $o = Shell $c
    if ($o -match "volume is (\d+) in range \[(\d+)\.\.(\d+)\]") { return @{ vol = [int]$Matches[1]; max = [int]$Matches[3] } }
  }
  return $null
}
function Set-Volume([int]$v) {
  $cur = Get-Volume
  if ($cur) {
    $v = [Math]::Max(0, [Math]::Min($cur.max, $v))
    $o = Shell "cmd media_session volume --stream 3 --set $v --show"
    if ($o -match "Unknown|Error|not found") { [void](Shell "media volume --stream 3 --set $v") }
    return "volume $($cur.vol) → $v / $($cur.max)"
  }
  # dernier recours : touches de volume
  if ($v -le 0) { Key "KEYCODE_VOLUME_MUTE"; return "muet (touche)" }
  return "volume : réglage direct indisponible"
}
function Do-Mute {
  $cur = Get-Volume
  if ($cur -and $cur.vol -gt 0) { $script:SavedVol = $cur.vol }
  $r = Set-Volume 0
  return "muet ($r)"
}
function Do-Unmute { return "son rétabli (" + (Set-Volume $script:SavedVol) + ")" }
function Get-DeviceState {
  $st = @{ adb = $true }
  $w = Shell "dumpsys power | grep -m1 mWakefulness="
  if ($w -match "mWakefulness=(\w+)") { $st.screen = $Matches[1] }
  $f = Shell "dumpsys window | grep -m1 mCurrentFocus"
  if ($f -match "\{[^ ]+ [^ ]+ ([a-zA-Z0-9_.]+)/") { $st.app = $Matches[1] }
  $v = Get-Volume
  if ($v) { $st.vol = $v.vol; $st.max = $v.max }
  return $st
}
function Launch-App([string]$name) {
  if ($name -eq "browser") { Show-Lobby; return "écran LEONE ouvert" }
  $pkg = $Pkg[$name]
  if (-not $pkg) { return "appli inconnue" }
  $o = Shell "monkey -p $pkg -c android.intent.category.LEANBACK_LAUNCHER 1"
  if ($o -match "No activities found") { $o = Shell "monkey -p $pkg -c android.intent.category.LAUNCHER 1" }
  if ($o -match "No activities found|not found") { return "$name n'est pas installé ($pkg)" }
  return "$name ouvert"
}

# ---------------------------------------------------------------- Mémoire (ne rien lancer deux fois)
$Done = @{}
if (Test-Path $StatePath) { try { (Get-Content $StatePath -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $Done[$_.Name] = $_.Value } } catch {} }
function Mark([string]$k) { $Done[$k] = (Get-Date).ToString("o"); ($Done | ConvertTo-Json) | Set-Content $StatePath -Encoding UTF8 }

# ---------------------------------------------------------------- Modes
Log "LEONE · Régie du cinéma — projecteur $Serial — site $SiteUrl" "White"
if (-not $Supabase -or -not $AnonKey) { Log "supabaseUrl / anonKey manquants dans regie.config.json." "Red"; exit 1 }

if ($Pair) { Pair-Projector; exit 0 }

if ($Check) {
  Log ("ADB : " + ((Adb @("version")) -split "`n")[0])
  if (Ensure-Connected -Force) {
    Log ("Modèle : " + (Shell "getprop ro.product.model") + " · Android " + (Shell "getprop ro.build.version.release"))
    $pk = (Shell "pm list packages") -split "`n" | ForEach-Object { $_.Replace("package:", "").Trim() }
    foreach ($k in @("disney", "netflix", "prime", "youtube")) {
      $want = $Pkg[$k]
      if ($pk -contains $want) { Log "  ✓ $k : $want" "Green" }
      else {
        $guess = $pk | Where-Object { $_ -match @{ disney = "disney"; netflix = "netflix"; prime = "amazon|primevideo"; youtube = "youtube" }[$k] }
        Log "  ✗ $k : $want absent$(if ($guess) { ' — trouvé : ' + ($guess -join ', ') + ' (à mettre dans packages)' })" "Yellow"
      }
    }
    if ($pk -contains $Browser) { Log "  ✓ navigateur de l'avant-séance : $Browser" "Green" }
    else { Log "  ✗ navigateur $Browser absent — navigateurs trouvés : $((($pk | Where-Object { $_ -match 'browser|chrome|fully|tvbro|webview|firefox|opera' }) -join ', '))" "Yellow" }
  }
  try { $ss = Get-Sessions; Log "Site : $($ss.Count) séance(s) à venir" "Green"; $ss | Select-Object -First 3 | ForEach-Object { Log ("   · {0:dd/MM HH:mm}  {1} ({2})" -f (Start-Of $_), $_.title, $_.platform) } } catch { Log "Site injoignable : $($_.Exception.Message)" "Red" }
  try { [void](Api-Rpc "cinema_regie_poll" @{ p_key = $RegieKey; p_status = "verification" }); Log "Clé de régie : OK (la télécommande du site est active)" "Green" } catch { Log "Clé de régie refusée : génère-en une dans Organiser > Cinéma." "Red" }
  exit 0
}
if ($Test -or $Film) {
  if (-not (Ensure-Connected -Force)) { exit 1 }
  $s = if ($Session) { Get-SessionById $Session } else { Next-Session }
  if ($Film) { if ($s) { [void](Start-Film $s) } else { Log "Aucune séance à venir." "Yellow" } } else { Run-Test $s }
  exit 0
}

Log "Régie en marche. Laisse cette fenêtre ouverte (Ctrl+C pour arrêter)." "Green"
Log "La télécommande du site (Organiser > Régie) répond en 2 à 3 secondes." "Green"
$Keys = @{ playpause = "KEYCODE_MEDIA_PLAY_PAUSE"; stop = "KEYCODE_MEDIA_STOP"; rewind = "KEYCODE_MEDIA_REWIND"; forward = "KEYCODE_MEDIA_FAST_FORWARD";
           up = "KEYCODE_DPAD_UP"; down = "KEYCODE_DPAD_DOWN"; left = "KEYCODE_DPAD_LEFT"; right = "KEYCODE_DPAD_RIGHT"; ok = "KEYCODE_DPAD_CENTER";
           back = "KEYCODE_BACK"; home = "KEYCODE_HOME"; menu = "KEYCODE_MENU"; wake = "KEYCODE_WAKEUP"; sleep = "KEYCODE_SLEEP" }
$Labels = @{ playpause = "lecture/pause"; stop = "stop"; rewind = "retour rapide"; forward = "avance rapide"; up = "haut"; down = "bas"; left = "gauche"; right = "droite";
             ok = "OK"; back = "retour"; home = "accueil"; menu = "menu"; wake = "allumé"; sleep = "veille" }
$lastSched = [DateTime]::MinValue; $lastInfo = [DateTime]::MinValue
$sessions = @(); $next = $null; $dev = @{ adb = $false }; $doneList = @()
while ($true) {
  try {
    $now = Get-Date
    $ok = Ensure-Connected
    # séances : toutes les 15 s
    if (($now - $lastSched).TotalSeconds -ge 5) {
      $lastSched = $now
      $sessions = @(Get-Sessions)
      $next = $sessions | Where-Object { (Start-Of $_).AddMinutes($_.duration_min) -gt $now } | Select-Object -First 1
      foreach ($s in $sessions) {
        $start = Start-Of $s
        $pre = $start.AddMinutes(-[int]$s.preshow_min)
        if ($ok -and [int]$s.preshow_min -gt 0 -and $now -ge $pre -and $now -lt $start.AddSeconds(-30) -and -not $Done["pre:$($s.id)"]) { Start-Preshow $s $false; Mark "pre:$($s.id)" }
        $plan = Get-Plan $s
        foreach ($p in $plan) {
          $isDone = $Done["film:$($s.id):$($p.i)"] -or ($p.i -eq 0 -and $Done["film:$($s.id)"])
          if ($ok -and -not $isDone -and $now -ge $p.start -and $now -lt $p.start.AddMinutes(10)) { [void](Start-Part $s $p) }
          # entracte : à la fin d'une partie, s'il en reste une autre
          if ($p.i -lt $p.n - 1 -and $p.brk -gt 0) {
            $nxt = $plan[$p.i + 1]
            if ($ok -and $now -ge $p.end -and $now -lt $nxt.start.AddSeconds(-30) -and -not $Done["inter:$($s.id):$($p.i + 1)"]) { Start-Intermission $s ($p.i + 1); Mark "inter:$($s.id):$($p.i + 1)" }
          }
        }
      }
    }
    # film programmé par un test rapide
    if ($script:PendingFilm -and $now -ge $script:PendingFilm.at) { $f = $script:PendingFilm.s; $script:PendingFilm = $null; if ($ok) { [void](Start-Film $f $true) } }
    # état du projecteur : toutes les 10 s
    if (($now - $lastInfo).TotalSeconds -ge 10) {
      $lastInfo = $now
      $dev = if ($ok) { Get-DeviceState } else { @{ adb = $false } }
    }
    $info = @{ v = 2; adb = [bool]$ok; port = ($script:Serial -split ":")[-1] }
    foreach ($k in @("screen", "app", "vol", "max")) { if ($dev.ContainsKey($k)) { $info[$k] = $dev[$k] } }
    if ($next) {
      $info.next = ("{0} {1:dd/MM HH:mm}" -f $next.title, (Start-Of $next))
      $np = Get-Plan $next
      if ($np.Count -gt 1) { $cp = $np | Where-Object { $now -ge $_.start -and $now -lt $_.end } | Select-Object -First 1; if ($cp) { $info.part = "$($cp.i + 1)/$($cp.n) $($cp.title)" } }
    }
    if ($script:PendingFilm) { $info.test = $script:PendingFilm.at.ToString("HH:mm:ss") }
    $r = Api-Rpc "cinema_regie_poll" @{ p_key = $RegieKey; p_status = ($info | ConvertTo-Json -Compress); p_done = @($doneList) }
    $doneList = @()
    foreach ($c in @($r.commands)) {
      if (-not $c.cmd) { continue }
      $msg = ""; $good = $true
      try {
        if (-not $ok) { $ok = Ensure-Connected -Force }
        if (-not $ok) { throw "projecteur injoignable (ADB)" }
        $sess = $null
        if (@("preshow", "test", "film", "next") -contains $c.cmd) {
          if ($c.arg) { $sess = Get-SessionById $c.arg }
          if (-not $sess) { $sess = $next }
          if (-not $sess) { throw "aucune séance à venir" }
        }
        switch ($c.cmd) {
          "preshow" { Start-Preshow $sess $false; $msg = "avant-séance : $($sess.title)" }
          "test" { Start-Preshow $sess $true; $script:PendingFilm = @{ at = (Get-Date).AddSeconds($TestSec); s = $sess }; $msg = "test : film dans $TestSec s" }
          "film" { $msg = "lancé : " + (Start-Film $sess) }
          "next" { $msg = "lancé : " + (Start-NextPart $sess) }
          "lobby" { Show-Lobby; $msg = "écran « Prochaine séance »" }
          "volup" { $v = Get-Volume; if ($v) { $msg = Set-Volume ($v.vol + 1) } else { Key "KEYCODE_VOLUME_UP"; $msg = "volume +" } }
          "voldown" { $v = Get-Volume; if ($v) { $msg = Set-Volume ($v.vol - 1) } else { Key "KEYCODE_VOLUME_DOWN"; $msg = "volume -" } }
          "volset" { $msg = Set-Volume ([int]$c.arg) }
          "mute" { $msg = Do-Mute }
          "unmute" { $msg = Do-Unmute }
          "app" { $msg = Launch-App $c.arg }
          "openurl" {
            $u = [string]$c.arg
            if ($u -match "youtube\.com|youtu\.be") { [void](Open-Url $u $Pkg["youtube"]); $msg = "vidéo YouTube ouverte" }
            else { [void](Open-Url $u $Browser); $msg = "page ouverte" }
          }
          default { if ($Keys.ContainsKey($c.cmd)) { Key $Keys[$c.cmd]; $msg = $Labels[$c.cmd] } else { throw "commande inconnue" } }
        }
        $lastInfo = [DateTime]::MinValue   # état rafraîchi juste après
      } catch { $good = $false; $msg = "$($_.Exception.Message)" }
      Log ("📡 {0} {1} → {2}" -f $c.cmd, $c.arg, $msg) $(if ($good) { "Magenta" } else { "Yellow" })
      $doneList += ,@{ id = $c.id; ok = $good; msg = $msg }
    }
  } catch {
    Log "Erreur : $($_.Exception.Message)" "Red"
  }
  Start-Sleep -Seconds $PollSec
}
