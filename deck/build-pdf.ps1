#Requires -Version 7
<#
.SYNOPSIS
    Render every slide of a deck at its last step and join the PNGs into one PDF, one page per slide.
.EXAMPLE
    ./build-pdf.ps1 -Dir ../v3-internal      # writes ../v3-internal/dist/<dir name>.pdf
#>
param(
    [Parameter(Mandatory)] [string] $Dir,
    [string] $Chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path $Dir).Path
$deck = Join-Path $root 'index.html'
$render = Join-Path $root 'render'
& (Join-Path $PSScriptRoot 'render.ps1') -Deck $deck -Out $render | Out-Null
$n = ([regex]::Matches((Get-Content $deck -Raw), '<section[\s>]')).Count
$imgs = 1..$n | ForEach-Object { '<img src="slide-{0:d2}.png">' -f $_ }
$print = Join-Path $render 'print.html'
[IO.File]::WriteAllText($print, @"
<!doctype html><html><head><style>
@page { size: 1920px 1080px; margin: 0 }
html, body { margin: 0 }
img { display: block; width: 1920px; height: 1080px; break-after: page }
</style></head><body>
$($imgs -join "`n")
</body></html>
"@)
$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
$pdf = Join-Path $dist ((Split-Path $root -Leaf) + '.pdf')
# Chrome needs an absolute profile path, or it shows a "cannot create data directory" dialog
$profileDir = Join-Path $render '.pdf-profile'
& $Chrome --headless=new --disable-gpu --user-data-dir="$profileDir" --no-pdf-header-footer `
    --print-to-pdf="$pdf" ('file:///' + ($print -replace '\\', '/')) 2>$null | Out-Null
Remove-Item $profileDir -Recurse -Force -ErrorAction SilentlyContinue
$pages = ([regex]::Matches([Text.Encoding]::ASCII.GetString([IO.File]::ReadAllBytes($pdf)), '/Type\s*/Page[^s]')).Count
"slides=$n pages=$pages pdf=$pdf"
