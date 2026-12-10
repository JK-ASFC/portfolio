# LEONE - installation de l'imprimante de la residence (Canon PIXMA TS4150i) sur Windows 10 / 11.
# Sans Microsoft Store et sans telechargement : Windows utilise son pilote integre « Microsoft IPP Class Driver »
# (impression sans pilote, comme AirPrint / Mopria). Lance par Installer-Imprimante-LEONE.exe (droits administrateur).
# Codes de sortie : 0 = installee, 2 = imprimante introuvable (pas sur le Wi-Fi Leone R+1), 3 = echec de l'ajout.
param([switch]$TestPage)
$ErrorActionPreference = 'Stop'
$ip   = '192.168.1.115'
$name = 'Imprimante LEONE (Canon TS4150i)'
$ipp  = "http://${ip}:631/ipp/print"

function Test-Port([string]$h, [int]$p) {
  try {
    $c = New-Object System.Net.Sockets.TcpClient
    $ok = $c.ConnectAsync($h, $p).Wait(2500)
    $c.Close(); return $ok
  } catch { return $false }
}

if ($TestPage) {
  $pr = Get-CimInstance Win32_Printer -Filter "Name='$name'" -ErrorAction SilentlyContinue
  if ($pr) { Invoke-CimMethod -InputObject $pr -MethodName PrintTestPage | Out-Null; exit 0 } else { exit 3 }
}

# 1. l'imprimante repond-elle ? (port IPP 631, sinon page web 80)
if (-not ((Test-Port $ip 631) -or (Test-Port $ip 80))) { exit 2 }

# 2. pilote integre de Windows (deja present sur Windows 10 / 11)
try { Add-PrinterDriver -Name 'Microsoft IPP Class Driver' -ErrorAction SilentlyContinue } catch { }

# 3. on remplace une ancienne installation du meme nom
Get-Printer -Name $name -ErrorAction SilentlyContinue | Remove-Printer -ErrorAction SilentlyContinue

# 4. ajout direct par l'adresse IPP de l'imprimante
try {
  Add-Printer -Name $name -IppURL $ipp
} catch {
  # plan B : port TCP/IP + pilote Canon s'il est deja installe sur ce PC
  try {
    $port = "LEONE_$ip"
    if (-not (Get-PrinterPort -Name $port -ErrorAction SilentlyContinue)) { Add-PrinterPort -Name $port -PrinterHostAddress $ip }
    $drv = (Get-PrinterDriver | Where-Object { $_.Name -like 'Canon TS4100*' } | Select-Object -First 1).Name
    if (-not $drv) { exit 3 }
    Add-Printer -Name $name -DriverName $drv -PortName $port
  } catch { exit 3 }
}

if (Get-Printer -Name $name -ErrorAction SilentlyContinue) { exit 0 } else { exit 3 }
