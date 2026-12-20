# REALDOCS - gutunganya amafoda (nta kintu gisibwa; byose biimurwa gusa)
# Gukoresha:
#   1) Reba ibizakorwa (nta cyahindutse):   .\organize.ps1
#   2) Kora koko:                           .\organize.ps1 -Apply
# Uyikorere muri folder irimo package.json.

param([switch]$Apply)

$dry = -not $Apply
if ($dry) { Write-Host "DRY RUN: nta kintu kirahindurwa. Koresha -Apply kugira ngo ubikore." -ForegroundColor Yellow }

if (-not (Test-Path .\package.json)) {
  Write-Host "Ntabwo uri muri folder irimo package.json. Hagarara." -ForegroundColor Red
  exit 1
}

$root = (Get-Location).Path
$oldDir = Join-Path (Split-Path $root -Parent) 'REALDOCS-OLD'

function Move-Safe($from, $toDir) {
  if (-not (Test-Path $from)) { return }
  if (-not (Test-Path $toDir) -and -not $dry) { New-Item -ItemType Directory -Path $toDir | Out-Null }
  Write-Host ("  {0}  ->  {1}" -f $from, $toDir)
  if (-not $dry) { Move-Item -LiteralPath $from -Destination $toDir }
}

# 1) Inyandiko z'ubuyobozi (guides) zijya muri docs\
Write-Host "`n[1] Guides -> docs\" -ForegroundColor Cyan
$guides = 'DEPLOY-VERCEL-KINYARWANDA.txt','FULL-STORY-UPDATE-GUIDE-KINYARWANDA.txt',
          'KUZUZA-AMAKURU-YAWE-KINYARWANDA.txt','PASSWORD-RESET-GUIDE-KINYARWANDA.txt',
          'PRE-LAUNCH-CHECKLIST-KINYARWANDA.txt','README-KINYARWANDA.txt'
foreach ($g in $guides) { Move-Safe ".\$g" ".\docs" }

# 2) Ububiko bwa kera (archive/backup) busohoka muri repo, bijya hanze ya GitHub folder
Write-Host "`n[2] Archive/Backup -> $oldDir" -ForegroundColor Cyan
Get-ChildItem -Directory -Filter 'REALDOCS-ARCHIVE' | ForEach-Object { Move-Safe $_.FullName $oldDir }
Get-ChildItem -Directory -Filter 'REALDOCS-BACKUP*' | ForEach-Object { Move-Safe $_.FullName $oldDir }

# 3) Backups ziri muri src\ (styles.css.backup-..., *.jsx.backup-...)
Write-Host "`n[3] Backups muri src\ -> $oldDir\src-backups" -ForegroundColor Cyan
Get-ChildItem .\src -File -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -match '\.backup' } |
  ForEach-Object { Move-Safe $_.FullName "$oldDir\src-backups" }

# 4) Dosiye z'agateganyo
Write-Host "`n[4] Dosiye z'agateganyo -> $oldDir\temp" -ForegroundColor Cyan
foreach ($t in 'extract.txt','project-check.zip') { Move-Safe ".\$t" "$oldDir\temp" }

# 5) robots.txt yisubiramo (iya public\ ni yo ikoreshwa na Vite)
Write-Host "`n[5] robots.txt" -ForegroundColor Cyan
if ((Test-Path .\robots.txt) -and (Test-Path .\public\robots.txt)) {
  $same = (Get-FileHash .\robots.txt).Hash -eq (Get-FileHash .\public\robots.txt).Hash
  if ($same) { Move-Safe '.\robots.txt' "$oldDir\duplicates" }
  else { Write-Host "  robots.txt yo mu root itandukanye n'iya public\. Zigereranye mbere." -ForegroundColor Yellow }
}

# 6) Studio: shyira StudioStatistics.jsx muri src\studio\ (import ya App.jsx igomba guhinduka nyuma)
Write-Host "`n[6] Studio (BIRAREKA - bisaba guhindura import)" -ForegroundColor DarkGray
Write-Host "  Ntacyimuwe. Tegereza ko mbanza kubona App.jsx."

Write-Host "`nBirarangiye." -ForegroundColor Green
if ($dry) { Write-Host "Ibyo byari ibigaragara gusa. Niba ari byiza: .\organize.ps1 -Apply" -ForegroundColor Yellow }
