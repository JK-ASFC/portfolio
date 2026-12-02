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
$PollSec = [int](Opt "pollSeconds" 10)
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
  $bytes = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Compress))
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
function Start-Film($s) {
  $pkg = $Pkg[$s.platform]
  Key "KEYCODE_WAKEUP"
  Log "🎬 Lancement du film « $($s.title) » sur $($s.platform)" "Cyan"
  if ($s.watch_url) { [void](Open-Url $s.watch_url $pkg) }
  elseif ($pkg) { [void](Shell "monkey -p $pkg -c android.intent.category.LEANBACK_LAUNCHER 1") }
  if ($PressPlay[$s.platform]) {
    Start-Sleep -Seconds $PlayDelay
    Key "KEYCODE_DPAD_CENTER"
    Log "  ↳ appui sur OK (lecture)"
  }
}
function Show-Lobby { [void](Open-Url "${SiteUrl}cinema.html" $Browser); Log "🖥️  Écran « Prochaine séance »" "Cyan" }
function Run-Test($s) {
  if (-not $s) { Log "Aucune séance à venir pour le test. Ajoute-en une dans Organiser > Cinéma." "Yellow"; return }
  Start-Preshow $s $true
  for ($i = $TestSec; $i -gt 0; $i -= 10) { Log "   … film dans $i s"; Start-Sleep -Seconds ([Math]::Min(10, $i)) }
  Start-Film $s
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
  if ($Film) { if ($s) { Start-Film $s } else { Log "Aucune séance à venir." "Yellow" } } else { Run-Test $s }
  exit 0
}

Log "Régie en marche. Laisse cette fenêtre ouverte (Ctrl+C pour arrêter)." "Green"
while ($true) {
  $status = "adb: hors ligne"
  try {
    $ok = Ensure-Connected
    if ($ok) { $status = "adb: OK" }
    $now = Get-Date
    $sessions = Get-Sessions
    $next = $sessions | Where-Object { (Start-Of $_).AddMinutes($_.duration_min) -gt $now } | Select-Object -First 1
    if ($next) { $status += (" | prochaine: {0} {1:dd/MM HH:mm}" -f $next.title, (Start-Of $next)) }
    foreach ($s in $sessions) {
      $start = Start-Of $s
      $pre = $start.AddMinutes(-[int]$s.preshow_min)
      if ($ok -and [int]$s.preshow_min -gt 0 -and $now -ge $pre -and $now -lt $start.AddSeconds(-30) -and -not $Done["pre:$($s.id)"]) { Start-Preshow $s $false; Mark "pre:$($s.id)" }
      if ($ok -and $now -ge $start -and $now -lt $start.AddMinutes(10) -and -not $Done["film:$($s.id)"]) { Start-Film $s; Mark "film:$($s.id)" }
    }
    $r = Api-Rpc "cinema_regie_poll" @{ p_key = $RegieKey; p_status = $status }
    foreach ($c in @($r.commands)) {
      if (-not $c.cmd) { continue }
      Log "📡 Télécommande : $($c.cmd)" "Magenta"
      if (-not $ok -and -not (Ensure-Connected -Force)) { Log "  ↳ projecteur injoignable" "Yellow"; continue }
      $sess = $null
      if ($c.arg) { $sess = Get-SessionById $c.arg }
      if (-not $sess -and @("preshow", "test", "film") -contains $c.cmd) { $sess = $next }
      switch ($c.cmd) {
        "preshow" { if ($sess) { Start-Preshow $sess $false } }
        "test" { Run-Test $sess }
        "film" { if ($sess) { Start-Film $sess } }
        "playpause" { Key "KEYCODE_MEDIA_PLAY_PAUSE" }
        "home" { Key "KEYCODE_HOME" }
        "volup" { Key "KEYCODE_VOLUME_UP"; Key "KEYCODE_VOLUME_UP" }
        "voldown" { Key "KEYCODE_VOLUME_DOWN"; Key "KEYCODE_VOLUME_DOWN" }
        "mute" { Key "KEYCODE_VOLUME_MUTE" }
        "wake" { Key "KEYCODE_WAKEUP" }
        "sleep" { Key "KEYCODE_SLEEP" }
        "lobby" { Show-Lobby }
      }
    }
  } catch {
    Log "Erreur : $($_.Exception.Message)" "Red"
  }
  Start-Sleep -Seconds $PollSec
}
