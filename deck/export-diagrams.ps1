#Requires -Version 7
<#
.SYNOPSIS
    Export every diagram in a deck as a static PNG (last step, no title or chrome), for use in another deck.
.EXAMPLE
    ./export-diagrams.ps1 -Deck ../v2/index.html -Out ../diagrams/v2
#>
param(
    [Parameter(Mandatory)] [string] $Deck,
    [Parameter(Mandatory)] [string] $Out,
    [string] $Chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
)
$ErrorActionPreference = 'Stop'
$deckPath = (Resolve-Path $Deck).Path
New-Item -ItemType Directory -Force $Out | Out-Null
$outPath = (Resolve-Path $Out).Path
$url = 'file:///' + ($deckPath -replace '\\', '/')
$profileDir = Join-Path $outPath '.chrome-profile'

# slide number of each data-dgm, in deck order. A diagram used twice keeps its first slide.
$html = Get-Content $deckPath -Raw
$n = 0
$seen = @{}
foreach ($m in [regex]::Matches($html, '<section[\s>]|data-dgm="(\w+)"')) {
    if ($m.Value -like '<section*') { $n++; continue }
    $name = $m.Groups[1].Value
    if ($seen.ContainsKey($name)) { continue }
    $seen[$name] = $n
    $png = Join-Path $outPath "$name.png"
    & $Chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 `
        --user-data-dir="$profileDir" --window-size=1920,1080 --virtual-time-budget=1500 `
        --screenshot="$png" "$url`?bare#$n.99" 2>$null | Out-Null
    "{0,-14} slide {1,2} -> {2}" -f $name, $n, $png
}
Remove-Item $profileDir -Recurse -Force -ErrorAction SilentlyContinue
