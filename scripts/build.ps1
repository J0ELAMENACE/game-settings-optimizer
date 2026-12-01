# Installe toutes les dépendances, vérifie le code puis compile l'installateur Windows.
# Usage : powershell -ExecutionPolicy Bypass -File scripts\build.ps1 [-SkipTests]
param([switch]$SkipTests)

$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

function Invoke-Step($label, [scriptblock]$cmd) {
  Write-Host "`n==> $label" -ForegroundColor Yellow
  & $cmd
  if ($LASTEXITCODE -ne 0) { throw "Échec : $label (code $LASTEXITCODE)" }
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw 'Node.js est introuvable. Installe Node 22 LTS : https://nodejs.org'
}
$nodeMajor = [int]((node -v).TrimStart('v').Split('.')[0])
Write-Host "Node $(node -v) détecté"

# Electron 44 exige Node >= 22 pour son script d'installation.
Invoke-Step 'Installation des dépendances (npm ci)' { npm ci --ignore-scripts }
if ($nodeMajor -ge 22) {
  Invoke-Step 'Téléchargement du binaire Electron' { node node_modules/electron/install.js }
} else {
  Write-Host "Node < 22 : installation d'Electron via node@22 temporaire" -ForegroundColor DarkYellow
  Invoke-Step 'Téléchargement du binaire Electron' { npx --yes node@22 node_modules/electron/install.js }
}
# better-sqlite3 13 embarque des binaires N-API précompilés (prebuilds/) : aucune recompilation ni Visual Studio requis.

if (-not $SkipTests) {
  Invoke-Step 'Vérification des types' { npm run typecheck }
  Invoke-Step 'Tests unitaires' { npm test }
}
Invoke-Step 'Compilation + installateur' { npm run dist:win }

$exe = Get-ChildItem release -Filter '*Setup*.exe' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
Write-Host "`nInstallateur prêt : $($exe.FullName)" -ForegroundColor Green
