#Requires -Version 7
<#
.SYNOPSIS
    Render deck slides to PNG with headless Chrome, for review. Read-only on the deck.
.EXAMPLE
    ./render.ps1 -Deck ../v2/index.html -Out ../v2/render
    ./render.ps1 -Deck ../v2/index.html -Out ../v2/render -Slides 7,11 -Steps 0,2,4
#>
param(
    [Parameter(Mandatory)] [string] $Deck,
    [Parameter(Mandatory)] [string] $Out,
    [int[]] $Slides,
    # steps to capture per slide. Default: the last step only (99 is clamped to the slide's last step).
    [int[]] $Steps = @(99),
    [string] $Chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
)
$ErrorActionPreference = 'Stop'
$deckPath = (Resolve-Path $Deck).Path
New-Item -ItemType Directory -Force $Out | Out-Null
$outPath = (Resolve-Path $Out).Path
if (-not $Slides) {
    $count = ([regex]::Matches((Get-Content $deckPath -Raw), '<section[\s>]')).Count
    $Slides = 1..$count
}
$url = 'file:///' + ($deckPath -replace '\\', '/')
$profileDir = Join-Path $outPath '.chrome-profile'
foreach ($n in $Slides) {
    foreach ($s in $Steps) {
        $name = if ($Steps.Count -eq 1) { 'slide-{0:d2}.png' -f $n } else { 'slide-{0:d2}-step{1}.png' -f $n, $s }
        $png = Join-Path $outPath $name
        & $Chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 `
            --user-data-dir="$profileDir" --window-size=1920,1080 --virtual-time-budget=1500 `
            --screenshot="$png" "$url`?static#$n.$s" 2>$null | Out-Null
    }
}
Remove-Item $profileDir -Recurse -Force -ErrorAction SilentlyContinue
Get-ChildItem $outPath -Filter *.png | Measure-Object | ForEach-Object { "rendered $($_.Count) png to $outPath" }
