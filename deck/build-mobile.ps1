#Requires -Version 7
<#
.SYNOPSIS
    Build a single self-contained HTML file of a deck in ?mobile mode: CSS, scripts and images inlined, no other files
    needed. Copy the one file to a phone and open it. Nothing is uploaded anywhere.
.EXAMPLE
    ./build-mobile.ps1 -Deck ../v3-internal/index.html -Out ../v3-internal/dist/v3-internal-mobile.html
#>
param(
    [Parameter(Mandatory)] [string] $Deck,
    [Parameter(Mandatory)] [string] $Out
)
$ErrorActionPreference = 'Stop'
$deckPath = (Resolve-Path $Deck).Path
$base = Split-Path $deckPath
$html = Get-Content $deckPath -Raw

function Resolve-Asset([string] $rel) {
    $p = [IO.Path]::GetFullPath((Join-Path $base $rel))
    if (-not (Test-Path $p)) { throw "missing asset: $rel ($p)" }
    $p
}

$html = [regex]::Replace($html, '<link rel="stylesheet" href="([^"]+)">', {
    param($m) "<style>`n" + (Get-Content (Resolve-Asset $m.Groups[1].Value) -Raw) + "`n</style>"
})
$html = [regex]::Replace($html, '<script src="([^"]+)"></script>', {
    param($m) "<script>`n" + (Get-Content (Resolve-Asset $m.Groups[1].Value) -Raw) + "`n</script>"
})
$html = [regex]::Replace($html, 'src="([^"]+\.(png|jpg|jpeg|gif|svg))"', {
    param($m)
    $mime = @{ png = 'image/png'; jpg = 'image/jpeg'; jpeg = 'image/jpeg'; gif = 'image/gif'; svg = 'image/svg+xml' }[$m.Groups[2].Value.ToLower()]
    $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Asset $m.Groups[1].Value)))
    "src=`"data:$mime;base64,$b64`""
})
$html = $html -replace '<html lang="en">', '<html lang="en" data-mobile>'

$outFull = [IO.Path]::GetFullPath($Out)
New-Item -ItemType Directory -Force (Split-Path $outFull) | Out-Null
Set-Content -Path $outFull -Value $html -Encoding utf8NoBOM
"wrote {0} ({1:n0} KB)" -f $outFull, ((Get-Item $outFull).Length / 1KB)
