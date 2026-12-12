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
    lancer-regie.bat -AdBlock   → installe / met à jour YouTube sans pub (SmartTube) sur le projecteur
#>
param([switch]$Check, [switch]$Test, [switch]$Film, [switch]$Pair, [switch]$Wake, [switch]$Sleep, [switch]$AdBlock, [string]$Session = "")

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
$AutoSleep = [bool](Opt "autoSleep" $true)          # veille automatique après l'écran de fin
$EndScreenMin = [int](Opt "endScreenMinutes" 3)     # durée de l'écran « Merci d'être venus »
$AdBlockOn = [bool](Opt "adBlock" $true)            # YouTube sans pub : les vidéos YouTube s'ouvrent dans SmartTube s'il est installé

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

# ---------------------------------------------------------------- YouTube sans pub (SmartTube)
# SmartTube : appli YouTube libre pour Android TV (github.com/yuliskov/SmartTube), sans aucune pub,
# avec SponsorBlock (saute les passages sponsorisés). Les bloqueurs « réseau » (Pi-hole, AdGuard DNS)
# ne marchent PAS sur YouTube : les pubs arrivent par les mêmes serveurs que les vidéos.
$SmartTubeRepo = "yuliskov/SmartTube"
$script:YtCache = $null; $script:YtCacheAt = [DateTime]::MinValue
function Get-SmartTubePkg {
  $pk = (Shell "pm list packages") -split "`n" | ForEach-Object { $_.Replace("package:", "").Trim() }
  # version stable d'abord, puis la bêta
  foreach ($want in @("com.teamsmart.videomanager.tv", "com.liskovsoft.smarttubetv.beta", "com.liskovsoft.smarttubetv")) { if ($pk -contains $want) { return $want } }
  $other = $pk | Where-Object { $_ -match "smarttube|videomanager" } | Select-Object -First 1
  return $other
}
# appli utilisée pour YouTube : SmartTube s'il est installé (et adBlock activé), sinon l'appli officielle
function YtPkg {
  if (-not $AdBlockOn) { return $Pkg["youtube"] }
  if (((Get-Date) - $script:YtCacheAt).TotalMinutes -gt 10) {
    $script:YtCache = $null
    try { $script:YtCache = Get-SmartTubePkg } catch {}
    $script:YtCacheAt = Get-Date
  }
  if ($script:YtCache) { return $script:YtCache }
  return $Pkg["youtube"]
}
function PkgFor([string]$platform) { if ($platform -eq "youtube") { return (YtPkg) } return $Pkg[$platform] }
function Open-YouTube([string]$url) {
  $yt = YtPkg   # (pas « $pkg » : PowerShell ne distingue pas $pkg de $Pkg)
  $out = Open-Url $url $yt
  if ($yt -ne $Pkg["youtube"] -and $out -match "Error|unable|No Activity|not found") {
    Log "  ↳ SmartTube n'a pas ouvert le lien : appli YouTube officielle" "Yellow"
    $out = Open-Url $url $Pkg["youtube"]
  }
  return $out
}
function Get-AppVersion([string]$pkg) {
  $o = Shell "dumpsys package $pkg | grep versionName"
  if ($o -match "versionName=([^\s]+)") { return $Matches[1] }
  return ""
}
# télécharge la dernière version STABLE officielle (GitHub) adaptée au processeur du projecteur et l'installe
function Install-SmartTube([switch]$Quiet) {
  $abi = (Shell "getprop ro.product.cpu.abi").Trim()
  $abiRe = if ($abi -match "arm64") { "arm64-v8a" } elseif ($abi -match "x86") { "x86" } else { "armeabi-v7a" }
  $hdr = @{ "User-Agent" = "LEONE-regie"; Accept = "application/vnd.github+json" }
  $rels = @(Invoke-RestMethod -Uri "https://api.github.com/repos/$SmartTubeRepo/releases?per_page=20" -Headers $hdr -TimeoutSec 30)
  $asset = $null
  foreach ($r in $rels) {
    if ($r.draft) { continue }
    $apks = @($r.assets | Where-Object { $_.name -match "(?i)stable.*\.apk$" -and $_.browser_download_url -like "https://github.com/$SmartTubeRepo/releases/download/*" })
    if (-not $apks.Count) { continue }
    $asset = $apks | Where-Object { $_.name -match [regex]::Escape($abiRe) } | Select-Object -First 1
    if (-not $asset -and $abiRe -eq "arm64-v8a") { $asset = $apks | Where-Object { $_.name -match "armeabi-v7a" } | Select-Object -First 1 }
    if (-not $asset) { $asset = $apks | Where-Object { $_.name -notmatch "x86|arm" } | Select-Object -First 1 }
    if ($asset) { break }
  }
  if (-not $asset) { throw "aucune version stable de SmartTube trouvée sur GitHub" }
  $newVer = if ($asset.name -match "(\d+(\.\d+)+)") { $Matches[1] } else { "" }
  $cur = Get-SmartTubePkg
  $curVer = if ($cur) { Get-AppVersion $cur } else { "" }
  if ($cur -and $newVer -and $curVer -like "$newVer*") {
    if (-not $Quiet) { Log "✓ YouTube sans pub (SmartTube $curVer) est déjà à jour" "Green" }
    return "à jour ($curVer)"
  }
  Log "⬇️  Téléchargement de SmartTube $newVer ($($asset.name))…" "Cyan"
  $apk = Join-Path $Here "smarttube.apk"
  try {
    Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $apk -UseBasicParsing -Headers @{ "User-Agent" = "LEONE-regie" }
    if ((Get-Item $apk).Length -lt 3MB) { throw "fichier téléchargé trop petit" }
    if ($asset.digest -and $asset.digest -match "^sha256:([0-9a-f]{64})$") {   # empreinte publiée par GitHub : on vérifie le fichier
      $h = (Get-FileHash $apk -Algorithm SHA256).Hash.ToLower()
      if ($h -ne $Matches[1]) { throw "empreinte SHA-256 différente : fichier refusé" }
    }
    Log "📲 Installation sur le projecteur (1 à 2 minutes)…" "Cyan"
    $out = Adb @("-s", $script:Serial, "install", "-r", $apk)
    if ($out -notmatch "Success") { throw "installation refusée : $out" }
  } finally { Remove-Item $apk -Force -ErrorAction SilentlyContinue }
  $script:YtCacheAt = [DateTime]::MinValue
  $pkgNow = Get-SmartTubePkg
  Log "✓ YouTube sans pub installé : SmartTube $newVer ($pkgNow)" "Green"
  return "installé ($newVer)"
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
  $appPkg = PkgFor $s.platform
  $url = if ($part.url) { $part.url } else { [string]$s.watch_url }
  Key "KEYCODE_WAKEUP"
  $label = if ($part.n -gt 1) { "partie $($part.i + 1)/$($part.n) « $($part.title) »" } else { "« $($s.title) »" }
  Log "🎬 Lancement $label sur $($s.platform)" "Cyan"
  if ($url -and $s.platform -eq "youtube") { [void](Open-YouTube $url) }
  elseif ($url) { [void](Open-Url $url $appPkg) }
  elseif ($appPkg) { [void](Shell "monkey -p $appPkg -c android.intent.category.LEANBACK_LAUNCHER 1") }
  if ($PressPlay[$s.platform]) {
    Start-Sleep -Seconds $PlayDelay
    Key "KEYCODE_DPAD_CENTER"
    Log "  ↳ appui sur OK (lecture)"
  }
  if (-not $noMark) { Mark "film:$($s.id):$($part.i)"; Start-Watch $s $part }   # un test ne compte pas comme séance lancée
  return $label
}
function Start-Film($s, [bool]$noMark = $false) { $plan = Get-Plan $s; return (Start-Part $s $plan[0] $noMark) }
function Start-Intermission($s, [int]$nextIndex, $at = $null) {
  Log "☕ Entracte avant la partie $($nextIndex + 1)" "Cyan"
  $u = "${SiteUrl}cinema.html#intermission/$($s.id)/$nextIndex"
  if ($at) { $u += "/at/" + [long](([DateTimeOffset]$at).ToUnixTimeMilliseconds()) }
  [void](Open-Url $u $Browser)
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
  # 3 façons de lire le volume « média », selon le système du projecteur
  foreach ($c in @("cmd media_session volume --stream 3 --get", "media volume --stream 3 --get")) {
    $o = Shell $c
    if ($o -match "volume is (\d+) in range \[(\d+)\.\.(\d+)\]") {
      $r = @{ vol = [int]$Matches[1]; max = [int]$Matches[3]; muted = $false; src = ($c -split " ")[0] }
      $m = Shell "dumpsys audio | grep -A 6 -m 1 'STREAM_MUSIC:' | grep -m 1 Muted"
      if ($m -match "Muted: true") { $r.muted = $true }
      return $r
    }
  }
  # dumpsys audio : bloc « - STREAM_MUSIC: » → Muted, Max, Current (par sortie : haut-parleur, HDMI…)
  $o = Shell "dumpsys audio | grep -A 12 -m 1 'STREAM_MUSIC:'"
  if ($o -match "Max: (\d+)") {
    $max = [int]$Matches[1]
    $muted = $o -match "Muted: true"
    $dev = if ($o -match "Devices: ([^\s,]+)") { $Matches[1] } else { "" }
    $vol = $null
    foreach ($mm in [regex]::Matches($o, "\d+ \(([^)]+)\): (\d+)")) {
      if ($null -eq $vol) { $vol = [int]$mm.Groups[2].Value }
      if ($dev -and $mm.Groups[1].Value -like "*$dev*") { $vol = [int]$mm.Groups[2].Value }
    }
    if ($null -ne $vol) { return @{ vol = $vol; max = $max; muted = [bool]$muted; src = "dumpsys" } }
  }
  return $null
}
function Press-Many([string]$code, [int]$n) {
  if ($n -le 0) { return }
  # une seule commande pour plusieurs appuis (rapide) ; sinon un par un
  $o = Shell ("input keyevent " + ((1..$n | ForEach-Object { $code }) -join " "))
  if ($o -match "Error|Exception|usage") { for ($i = 0; $i -lt $n; $i++) { Key $code } }
}
function Set-Volume([int]$v) {
  $cur = Get-Volume
  if (-not $cur) {
    # volume illisible : on descend tout en bas puis on remonte de v crans
    Press-Many "KEYCODE_VOLUME_DOWN" 30
    Press-Many "KEYCODE_VOLUME_UP" ([Math]::Max(0, $v))
    return "volume réglé à l'aveugle sur $v (lecture du volume impossible)"
  }
  $v = [Math]::Max(0, [Math]::Min($cur.max, $v))
  if ($cur.muted -and $v -gt 0) { Key "KEYCODE_VOLUME_MUTE" }
  [void](Shell "cmd media_session volume --stream 3 --set $v --show")
  $now = Get-Volume
  if (-not $now -or $now.vol -ne $v) {
    # le réglage direct n'a pas pris : on fait l'écart avec les touches volume
    $base = if ($now) { $now.vol } else { $cur.vol }
    if ($v -gt $base) { Press-Many "KEYCODE_VOLUME_UP" ($v - $base) } else { Press-Many "KEYCODE_VOLUME_DOWN" ($base - $v) }
    $now = Get-Volume
  }
  $got = if ($now) { $now.vol } else { "?" }
  return "volume $($cur.vol) → $got / $($cur.max)"
}
function Step-Volume([int]$delta) {
  Press-Many $(if ($delta -gt 0) { "KEYCODE_VOLUME_UP" } else { "KEYCODE_VOLUME_DOWN" }) ([Math]::Abs($delta))
  $v = Get-Volume
  if ($v) { return "volume $($v.vol) / $($v.max)" } return "volume $(if ($delta -gt 0) { '+' } else { '−' })"
}
function Do-Mute {
  $cur = Get-Volume
  if ($cur -and $cur.vol -gt 0) { $script:SavedVol = $cur.vol }
  if ($cur -and $cur.muted) { return "déjà muet" }
  Key "KEYCODE_VOLUME_MUTE"
  Start-Sleep -Milliseconds 300
  $now = Get-Volume
  if ($now -and ($now.muted -or $now.vol -eq 0)) { return "muet ✓" }
  return "muet (" + (Set-Volume 0) + ")"
}
function Do-Unmute {
  $cur = Get-Volume
  if ($cur -and $cur.muted) { Key "KEYCODE_VOLUME_MUTE"; Start-Sleep -Milliseconds 300; $cur = Get-Volume }
  if (-not $cur -or $cur.vol -eq 0) { return "son rétabli (" + (Set-Volume $script:SavedVol) + ")" }
  return "son rétabli (volume $($cur.vol) / $($cur.max))"
}
function Get-DeviceState {
  $st = @{ adb = $true }
  $w = Shell "dumpsys power | grep -m1 mWakefulness="
  if ($w -match "mWakefulness=(\w+)") { $st.screen = $Matches[1] }
  $f = Shell "dumpsys window | grep -m1 mCurrentFocus"
  if ($f -match "\{[^ ]+ [^ ]+ ([a-zA-Z0-9_.]+)/") { $st.app = $Matches[1] }
  $v = Get-Volume
  if ($v) { $st.vol = $v.vol; $st.max = $v.max; $st.muted = [bool]$v.muted }
  $pb = Get-Playback
  if ($pb) { $st.play = $StateNames[[int]$pb.state]; if (-not $st.play) { $st.play = "état $($pb.state)" } }
  return $st
}
function Launch-App([string]$name) {
  if ($name -eq "browser") { Show-Lobby; return "écran LEONE ouvert" }
  $appPkg = PkgFor $name
  if (-not $appPkg) { return "appli inconnue" }
  $o = Shell "monkey -p $appPkg -c android.intent.category.LEANBACK_LAUNCHER 1"
  if ($o -match "No activities found") { $o = Shell "monkey -p $appPkg -c android.intent.category.LAUNCHER 1" }
  if ($o -match "No activities found|not found") { return "$name n'est pas installé ($appPkg)" }
  return "$name ouvert"
}

# ---------------------------------------------------------------- Surveillance de la lecture
# Android publie l'état de lecture de chaque appli (dumpsys media_session) : 3 = lecture, 2 = pause, 1 = arrêt…
$StateNames = @{ 0 = "aucun"; 1 = "arrêt"; 2 = "pause"; 3 = "lecture"; 6 = "chargement"; 7 = "erreur"; 8 = "connexion" }
$script:DetectOK = $false      # passe à vrai dès qu'on a vu l'appli du film en lecture : on enchaîne alors à la fin réelle
$script:Live = $null           # partie en cours de surveillance
$script:Alert = $null          # dernière alerte (affichée sur le site)
$script:SleepAt = $null        # mise en veille programmée après l'écran de fin
function Get-Playback {
  $o = Shell "dumpsys media_session | grep -E 'package=|active=|state=PlaybackState'"
  $best = $null; $cur = $null
  foreach ($line in ($o -split "`n")) {
    if ($line -match "^\s*package=([a-zA-Z0-9_.]+)") { $cur = @{ pkg = $Matches[1]; active = $false; state = -1; pos = 0 }; continue }
    if (-not $cur) { continue }
    if ($line -match "active=true") { $cur.active = $true }
    if ($line -match "state=PlaybackState \{state=(\d+), position=(-?\d+)") {
      $cur.state = [int]$Matches[1]; $cur.pos = [long]$Matches[2]
      if (-not $best -or ($cur.state -eq 3 -and $best.state -ne 3) -or ($cur.active -and -not $best.active -and $best.state -ne 3)) { $best = $cur.Clone() }
    }
  }
  return $best
}
function Raise-Alert([string]$msg) {
  $script:Alert = @{ msg = $msg; at = (Get-Date).ToString("HH:mm") }
  Log "🚨 ALERTE : $msg" "Red"
}
function Start-Watch($s, $part) {
  $script:Live = @{ s = $s; part = $part; at = Get-Date; played = 0.0; last = Get-Date; seen = $false; idleSince = $null; retry = 0; alerted = $false; pkg = (PkgFor $s.platform) }
  $script:SleepAt = $null
}
function Mark-At([string]$k, [DateTime]$t) { $Done[$k] = $t.ToString("o"); ($Done | ConvertTo-Json) | Set-Content $StatePath -Encoding UTF8 }
function End-Show($s) {
  Log "🎉 Fin de la séance « $($s.title) » : écran de fin" "Cyan"
  [void](Open-Url "${SiteUrl}cinema.html#end/$($s.id)" $Browser)
  Mark "end:$($s.id)"
  if ($AutoSleep) { $script:SleepAt = (Get-Date).AddMinutes($EndScreenMin) }
}
function Part-Ended {
  $L = $script:Live; $s = $L.s; $i = [int]$L.part.i; $n = [int]$L.part.n
  $script:Live = $null
  Log "🏁 Fin réelle de la partie $($i + 1)/$n « $($L.part.title) » ($([Math]::Round($L.played / 60)) min vues)" "Cyan"
  if ($i -lt $n - 1) {
    $brk = [int]$L.part.brk
    if ($brk -gt 0) {
      $at = (Get-Date).AddMinutes($brk)
      Mark-At "ovr:$($s.id):$($i + 1)" $at          # la partie suivante démarrera après l'entracte
      Start-Intermission $s ($i + 1) $at
      Mark "inter:$($s.id):$($i + 1)"
    } else {
      Mark "ovr:$($s.id):$($i + 1)"
      $plan = Get-Plan $s
      [void](Start-Part $s $plan[$i + 1])
    }
  } else { End-Show $s }
}
function Watch-Tick([DateTime]$now) {
  $L = $script:Live
  if (-not $L) { return }
  $pb = Get-Playback
  $dt = ($now - $L.last).TotalSeconds; $L.last = $now
  $playing = $pb -and $pb.state -eq 3 -and (-not $L.pkg -or $pb.pkg -eq $L.pkg)
  if ($playing) {
    $L.played += $dt; $L.idleSince = $null
    if (-not $L.seen) { $L.seen = $true; $script:DetectOK = $true; if ($script:Alert) { $script:Alert = $null }; Log "▶ Lecture détectée" "Green" }
  } elseif (-not $L.idleSince) { $L.idleSince = $now }
  $since = ($now - $L.at).TotalSeconds
  if (-not $L.seen) {
    # le film ne démarre pas : on retente, puis on alerte
    if ($since -gt 75 -and $L.retry -eq 0) { $L.retry = 1; Key "KEYCODE_DPAD_CENTER"; Log "↻ Lecture pas démarrée : appui sur OK" "Yellow" }
    elseif ($since -gt 150 -and $L.retry -eq 1) { $L.retry = 2; Log "↻ Relance du film" "Yellow"; [void](Start-Part $L.s $L.part $true) }
    elseif ($since -gt 240 -and -not $L.alerted) { $L.alerted = $true; Raise-Alert "« $($L.part.title) » ne démarre pas (écran « Qui regarde ? », appli bloquée…). Vérifie avec la capture d'écran." }
    if ($since -gt 1800) { $script:Live = $null }
    return
  }
  $dur = [int]$L.part.duration * 60
  $idle = if ($L.idleSince) { ($now - $L.idleSince).TotalSeconds } else { 0 }
  $gone = (-not $pb) -or ($L.pkg -and $pb.pkg -ne $L.pkg) -or (@(0, 1, 7) -contains $pb.state)
  # la plateforme a enchaîné toute seule l'épisode suivant (lecture qui continue après la durée prévue)
  if ($playing -and $L.played -ge $dur + 120 -and $L.part.i -lt $L.part.n - 1) {
    $s = $L.s; $plan = Get-Plan $s; $nx = $plan[$L.part.i + 1]
    Log "⏭ La plateforme enchaîne toute seule : partie $($nx.i + 1)/$($nx.n)" "Cyan"
    Mark "ovr:$($s.id):$($nx.i)"; Mark "film:$($s.id):$($nx.i)"
    $old = $L.played - $dur
    Start-Watch $s $nx; $script:Live.seen = $true; $script:Live.played = $old
    return
  }
  if ($L.played -ge $dur * 0.85 -and ($gone -or $idle -ge 90)) { Part-Ended }
}

# ---------------------------------------------------------------- Capture d'écran
function Take-Screenshot {
  $tmp = Join-Path $env:TEMP "leone-capture.png"
  [void](Shell "screencap -p /sdcard/leone-capture.png")
  [void](Adb @("-s", $script:Serial, "pull", "/sdcard/leone-capture.png", $tmp))
  [void](Shell "rm /sdcard/leone-capture.png")
  if (-not (Test-Path $tmp)) { throw "capture impossible" }
  Add-Type -AssemblyName System.Drawing
  $img = [System.Drawing.Image]::FromFile($tmp)
  try {
    $w = 768; $h = [int]($img.Height * $w / [Math]::Max(1, $img.Width))
    $bmp = New-Object System.Drawing.Bitmap $w, $h
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($img, 0, 0, $w, $h); $g.Dispose()
    $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
    $ep = New-Object System.Drawing.Imaging.EncoderParameters 1
    $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]70)
    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, $codec, $ep); $bmp.Dispose()
    $b64 = [Convert]::ToBase64String($ms.ToArray()); $ms.Dispose()
  } finally { $img.Dispose(); Remove-Item $tmp -ErrorAction SilentlyContinue }
  [void](Api-Rpc "cinema_regie_shot" @{ p_key = $RegieKey; p_img = "data:image/jpeg;base64,$b64" })
  return "capture envoyée ($([Math]::Round($b64.Length / 1024)) Ko)"
}

# ---------------------------------------------------------------- Allumage à distance
# Veille légère : ADB répond, KEYCODE_WAKEUP suffit.
# Veille profonde : ADB ne répond plus → paquet Wake-on-LAN vers l'adresse matérielle (MAC) du projecteur.
function Get-ProjectorMac {
  $m = Opt "projectorMac" ""
  if ($m -match "^([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$") { return $m }
  return $null
}
function Learn-Mac {
  if (Get-ProjectorMac) { return }
  $mac = $null
  try { $n = Get-NetNeighbor -IPAddress $ProjectorIp -ErrorAction Stop | Select-Object -First 1; if ($n.LinkLayerAddress -match "^([0-9A-Fa-f]{2}-){5}[0-9A-Fa-f]{2}$" -and $n.LinkLayerAddress -ne "00-00-00-00-00-00") { $mac = $n.LinkLayerAddress } } catch {}
  if (-not $mac) { $a = (arp -a $ProjectorIp) -join " "; if ($a -match "(([0-9a-f]{2}-){5}[0-9a-f]{2})") { $mac = $Matches[1] } }
  if (-not $mac) { $o = Shell "cat /sys/class/net/wlan0/address /sys/class/net/eth0/address 2>/dev/null"; if ($o -match "(([0-9a-f]{2}:){5}[0-9a-f]{2})" -and $Matches[1] -ne "02:00:00:00:00:00") { $mac = $Matches[1] } }
  if ($mac) {
    $mac = $mac.ToUpper().Replace("-", ":")
    try {
      $j = Get-Content $ConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
      if ($j.PSObject.Properties.Name -contains "projectorMac") { $j.projectorMac = $mac } else { $j | Add-Member -NotePropertyName projectorMac -NotePropertyValue $mac }
      ($j | ConvertTo-Json -Depth 5) | Set-Content $ConfigPath -Encoding UTF8
      $script:cfg = $j
      Log "Adresse matérielle du projecteur mémorisée : $mac (pour l'allumer à distance)" "Green"
    } catch {}
  }
}
function Send-WakeOnLan([string]$mac) {
  $bytes = $mac -split "[:-]" | ForEach-Object { [Convert]::ToByte($_, 16) }
  [byte[]]$packet = @((,0xFF * 6) + ($bytes * 16))
  $udp = New-Object System.Net.Sockets.UdpClient
  $udp.EnableBroadcast = $true
  $targets = @("255.255.255.255", (($ProjectorIp -split "\.")[0..2] -join ".") + ".255", $ProjectorIp)
  foreach ($t in $targets) { foreach ($port in @(9, 7)) { try { [void]$udp.Send($packet, $packet.Length, $t, $port) } catch {} } }
  $udp.Close()
}
function Wake-Projector {
  if (Ensure-Connected -Force) {
    Key "KEYCODE_WAKEUP"
    Start-Sleep -Milliseconds 800
    $w = Shell "dumpsys power | grep -m1 mWakefulness="
    if ($w -match "Awake") { return "allumé ✓" }
    Key "KEYCODE_POWER"; Start-Sleep -Seconds 1
    return "allumé (touche marche)"
  }
  $mac = Get-ProjectorMac
  if (-not $mac) { throw "projecteur injoignable et adresse matérielle inconnue : allume-le une fois à la main, la régie la mémorisera" }
  Log "💡 Réveil par le réseau (Wake-on-LAN → $mac)…" "Cyan"
  for ($i = 0; $i -lt 8; $i++) {
    Send-WakeOnLan $mac
    Start-Sleep -Seconds 5
    if (Ensure-Connected -Force) { Key "KEYCODE_WAKEUP"; return "allumé par le réseau ✓" }
  }
  throw "pas de réponse après le réveil réseau : active « Wake on LAN / veille réseau » dans les réglages du projecteur, ou rallume-le à la main"
}
function Sleep-Projector {
  if (-not (Ensure-Connected -Force)) { throw "projecteur injoignable" }
  Key "KEYCODE_SLEEP"
  return "en veille"
}

# ---------------------------------------------------------------- Mémoire (ne rien lancer deux fois)
$Done = @{}
if (Test-Path $StatePath) { try { (Get-Content $StatePath -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $Done[$_.Name] = $_.Value } } catch {} }
function Mark([string]$k) { $Done[$k] = (Get-Date).ToString("o"); ($Done | ConvertTo-Json) | Set-Content $StatePath -Encoding UTF8 }

# ---------------------------------------------------------------- Modes
Log "LEONE · Régie du cinéma — projecteur $Serial — site $SiteUrl" "White"
if (-not $Supabase -or -not $AnonKey) { Log "supabaseUrl / anonKey manquants dans regie.config.json." "Red"; exit 1 }

if ($Pair) { Pair-Projector; exit 0 }
if ($Wake) { try { Log ("💡 " + (Wake-Projector)) "Green" } catch { Log $_.Exception.Message "Red" }; exit 0 }
if ($Sleep) { try { Log ("🌙 " + (Sleep-Projector)) "Green" } catch { Log $_.Exception.Message "Red" }; exit 0 }
if ($AdBlock) {
  if (-not (Ensure-Connected -Force)) { exit 1 }
  try { [void](Install-SmartTube) } catch { Log "YouTube sans pub : $($_.Exception.Message)" "Red"; exit 1 }
  Log "Sur le projecteur, ouvre SmartTube une fois pour te connecter à ton compte YouTube (facultatif) et régler SponsorBlock." "Cyan"
  exit 0
}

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
    $v = Get-Volume
    if ($v) { Log ("  ✓ son : volume {0} / {1}{2} (lu par {3})" -f $v.vol, $v.max, $(if ($v.muted) { ', muet' } else { '' }), $v.src) "Green" }
    else { Log "  ✗ son : volume illisible — la régie utilisera les touches volume de la télécommande" "Yellow" }
    Learn-Mac
    if (Get-ProjectorMac) { Log "  ✓ allumage à distance : adresse matérielle $(Get-ProjectorMac)" "Green" } else { Log "  ✗ allumage à distance : adresse matérielle inconnue" "Yellow" }
    $st = Get-SmartTubePkg
    if ($st) { Log "  ✓ YouTube sans pub : SmartTube $(Get-AppVersion $st) ($st)$(if (-not $AdBlockOn) { ' — désactivé (adBlock: false)' })" "Green" }
    else { Log "  ✗ YouTube sans pub : SmartTube absent — choisis « Installer YouTube sans pub » dans le menu" "Yellow" }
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
# YouTube sans pub : mise à jour automatique de SmartTube au démarrage puis chaque nuit (YouTube change souvent)
$lastAdUpd = [DateTime]::MinValue
function AdBlock-Tick {
  if (-not $AdBlockOn -or ((Get-Date) - $script:lastAdUpd).TotalHours -lt 20) { return }
  if ($script:Live -or ((Get-Date).Hour -ge 9 -and $script:lastAdUpd -ne [DateTime]::MinValue)) { return }   # jamais pendant un film ; la nuit (avant 9 h) après le 1er passage
  $script:lastAdUpd = Get-Date
  try { if ((Ensure-Connected) -and (Get-SmartTubePkg)) { [void](Install-SmartTube -Quiet) } } catch { Log "YouTube sans pub (mise à jour) : $($_.Exception.Message)" "Yellow" }
}
Log "La télécommande du site (Organiser > Régie) répond en 2 à 3 secondes." "Green"
$Keys = @{ playpause = "KEYCODE_MEDIA_PLAY_PAUSE"; stop = "KEYCODE_MEDIA_STOP"; rewind = "KEYCODE_MEDIA_REWIND"; forward = "KEYCODE_MEDIA_FAST_FORWARD";
           up = "KEYCODE_DPAD_UP"; down = "KEYCODE_DPAD_DOWN"; left = "KEYCODE_DPAD_LEFT"; right = "KEYCODE_DPAD_RIGHT"; ok = "KEYCODE_DPAD_CENTER";
           back = "KEYCODE_BACK"; home = "KEYCODE_HOME"; menu = "KEYCODE_MENU"; wake = "KEYCODE_WAKEUP"; sleep = "KEYCODE_SLEEP" }
$Labels = @{ playpause = "lecture/pause"; stop = "stop"; rewind = "retour rapide"; forward = "avance rapide"; up = "haut"; down = "bas"; left = "gauche"; right = "droite";
             ok = "OK"; back = "retour"; home = "accueil"; menu = "menu"; wake = "allumé"; sleep = "veille" }
$lastSched = [DateTime]::MinValue; $lastInfo = [DateTime]::MinValue; $lastRemind = [DateTime]::MinValue; $remindOff = $false
# rappel « ta séance commence dans 1 h » aux résidents qui ont réservé (fonction « notify » du site)
function Send-Reminders {
  $bytes = [Text.Encoding]::UTF8.GetBytes((@{ mode = "cinema"; key = $RegieKey } | ConvertTo-Json -Compress))
  $r = Invoke-RestMethod -Uri "$Supabase/functions/v1/notify" -Headers $H -Method Post -ContentType "application/json; charset=utf-8" -Body $bytes -TimeoutSec 30
  if ($r.sessions -gt 0) { Log "🔔 Rappel 1 h avant envoyé à $($r.sent) téléphone(s)" "Cyan" }
}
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
          # quand la lecture est détectée, les parties suivantes partent à la fin RÉELLE de la précédente (heure « ovr »)
          $dyn = $script:DetectOK -and $p.i -gt 0 -and -not $Done["ovr:$($s.id):$($p.i)"]
          if ($ok -and -not $isDone -and -not $dyn -and $now -ge $p.start -and $now -lt $p.start.AddMinutes(10)) { [void](Start-Part $s $p) }
          # entracte prévu à l'heure (seulement si la lecture n'est pas détectée)
          if (-not $script:DetectOK -and $p.i -lt $p.n - 1 -and $p.brk -gt 0) {
            $nxt = $plan[$p.i + 1]
            if ($ok -and $now -ge $p.end -and $now -lt $nxt.start.AddSeconds(-30) -and -not $Done["inter:$($s.id):$($p.i + 1)"]) { Start-Intermission $s ($p.i + 1); Mark "inter:$($s.id):$($p.i + 1)" }
          }
        }
      }
    }
    # rappels 1 h avant (chaque minute) ; si la fonction n'est pas installée, on arrête d'essayer
    if (-not $remindOff -and (($now - $lastRemind).TotalSeconds -ge 60)) {
      $lastRemind = $now
      try { Send-Reminders } catch {
        $code = 0; try { $code = [int]$_.Exception.Response.StatusCode } catch { }
        if ($code -eq 404 -or $code -eq 500) { $remindOff = $true; Log "Rappels 1 h avant désactivés : la fonction « notify » n'est pas déployée ou les clés de notification manquent." "DarkGray" }
      }
    }
    # surveillance de la lecture (toutes les 4 s)
    if ($ok -and $script:Live -and (($now - $script:Live.last).TotalSeconds -ge 4)) { Watch-Tick $now }
    # veille automatique après l'écran de fin (sauf si une autre séance commence bientôt)
    if ($script:SleepAt -and $now -ge $script:SleepAt) {
      $script:SleepAt = $null
      $soon = $sessions | Where-Object { $st = Start-Of $_; $st -gt $now -and $st.AddMinutes(-[int]$_.preshow_min - 30) -lt $now }
      if ($ok -and -not $soon) { Key "KEYCODE_SLEEP"; Log "🌙 Veille automatique après la séance" "Cyan" }
    }
    # film programmé par un test rapide
    if ($script:PendingFilm -and $now -ge $script:PendingFilm.at) { $f = $script:PendingFilm.s; $script:PendingFilm = $null; if ($ok) { [void](Start-Film $f $true) } }
    # état du projecteur : toutes les 10 s
    if (($now - $lastInfo).TotalSeconds -ge 10) {
      $lastInfo = $now
      $dev = if ($ok) { Get-DeviceState } else { @{ adb = $false } }
      if ($ok -and -not (Get-ProjectorMac)) { Learn-Mac }
    }
    $info = @{ v = 2; adb = [bool]$ok; port = ($script:Serial -split ":")[-1] }
    foreach ($k in @("screen", "app", "vol", "max", "muted", "play")) { if ($dev.ContainsKey($k)) { $info[$k] = $dev[$k] } }
    if ($next) {
      $info.next = ("{0} {1:dd/MM HH:mm}" -f $next.title, (Start-Of $next))
      $np = Get-Plan $next
      if ($np.Count -gt 1) { $cp = $np | Where-Object { $now -ge $_.start -and $now -lt $_.end } | Select-Object -First 1; if ($cp) { $info.part = "$($cp.i + 1)/$($cp.n) $($cp.title)" } }
    }
    if ($script:PendingFilm) { $info.test = $script:PendingFilm.at.ToString("HH:mm:ss") }
    if ($script:Live) { $info.live = ("{0}/{1} {2} · {3} min vues" -f ($script:Live.part.i + 1), $script:Live.part.n, $script:Live.part.title, [Math]::Floor($script:Live.played / 60)) }
    if ($script:Alert) { $info.alert = $script:Alert.msg; $info.alertAt = $script:Alert.at }
    if ($script:SleepAt) { $info.sleepAt = $script:SleepAt.ToString("HH:mm") }
    $r = Api-Rpc "cinema_regie_poll" @{ p_key = $RegieKey; p_status = ($info | ConvertTo-Json -Compress); p_done = @($doneList) }
    $doneList = @()
    foreach ($c in @($r.commands)) {
      if (-not $c.cmd) { continue }
      $msg = ""; $good = $true
      try {
        if ($c.cmd -ne "wake") {
          if (-not $ok) { $ok = Ensure-Connected -Force }
          if (-not $ok) { throw "projecteur injoignable (ADB) — éteint ? essaie 💡 Allumer" }
        }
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
          "volup" { $msg = Step-Volume 1 }
          "voldown" { $msg = Step-Volume -1 }
          "volset" { $msg = Set-Volume ([int]$c.arg) }
          "wake" { $msg = Wake-Projector }
          "screenshot" { $msg = Take-Screenshot }
          "endscreen" { $es = if ($c.arg) { Get-SessionById $c.arg } else { $next }; if (-not $es) { throw "aucune séance" }; $script:Live = $null; End-Show $es; $msg = "écran de fin" + $(if ($AutoSleep) { ", veille dans $EndScreenMin min" } else { "" }) }
          "sleep" { $msg = Sleep-Projector }
          "mute" { $msg = Do-Mute }
          "unmute" { $msg = Do-Unmute }
          "app" { $msg = Launch-App $c.arg }
          "openurl" {
            $u = [string]$c.arg
            if ($u -match "youtube\.com|youtu\.be") { [void](Open-YouTube $u); $msg = "vidéo YouTube ouverte" + $(if ((YtPkg) -ne $Pkg["youtube"]) { " (sans pub)" } else { "" }) }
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
  AdBlock-Tick
  Start-Sleep -Seconds $PollSec
}
