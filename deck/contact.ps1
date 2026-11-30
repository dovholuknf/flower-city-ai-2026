#Requires -Version 7
<#
.SYNOPSIS
    Build contact sheets (3x3 grids) from rendered slide PNGs, for a fast layout review.
.EXAMPLE
    ./contact.ps1 -Dir ../v2/render
#>
param(
    [Parameter(Mandatory)] [string] $Dir,
    [int] $PerSheet = 9,
    [string] $Chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
)
$ErrorActionPreference = 'Stop'
$dirPath = (Resolve-Path $Dir).Path
$pngs = Get-ChildItem $dirPath -Filter 'slide-*.png' | Sort-Object Name
$sheetDir = Join-Path $dirPath 'sheets'
New-Item -ItemType Directory -Force $sheetDir | Out-Null
$profileDir = Join-Path $sheetDir '.chrome-profile'
for ($i = 0; $i -lt $pngs.Count; $i += $PerSheet) {
    $batch = $pngs[$i..([Math]::Min($i + $PerSheet, $pngs.Count) - 1)]
    $cells = ($batch | ForEach-Object {
        "<figure><img src='../$($_.Name)'><figcaption>$($_.BaseName)</figcaption></figure>"
    }) -join "`n"
    $html = Join-Path $sheetDir ('sheet-{0:d2}.html' -f ($i / $PerSheet + 1))
    @"
<!doctype html><style>body{margin:0;background:#222;display:grid;grid-template-columns:repeat(3,640px);gap:0}
figure{margin:0;position:relative}img{width:640px;height:360px;display:block}
figcaption{position:absolute;left:6px;top:4px;color:#ff0;font:bold 16px sans-serif;text-shadow:0 0 3px #000}</style>
$cells
"@ | Set-Content $html -Encoding utf8
    $png = [IO.Path]::ChangeExtension($html, '.png')
    & $Chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 `
        --user-data-dir="$profileDir" --window-size=1920,1080 --allow-file-access-from-files `
        --screenshot="$png" ('file:///' + ($html -replace '\\', '/')) 2>$null | Out-Null
    $png
}
Remove-Item $profileDir -Recurse -Force -ErrorAction SilentlyContinue
