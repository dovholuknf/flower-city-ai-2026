#Requires -Version 7
<#
.SYNOPSIS
    One-time split of a single-file deck into one file per slide, under <deck dir>/src. build-deck.ps1 joins them back.
.DESCRIPTION
    Writes src/head.html (everything before the first <section>), src/tail.html (everything after the last </section>),
    and src/slides/NNN-<slug>.html, one <section> each. A comment or blank lines in front of a slide go in that
    slide's file. NNN counts in tens (010, 020, ...) so a new slide fits between two without renaming.
.EXAMPLE
    ./split-deck.ps1 -Deck ../v3-internal/index.html
#>
param(
    [Parameter(Mandatory)] [string] $Deck,
    [switch] $Force
)
$ErrorActionPreference = 'Stop'
$deckPath = (Resolve-Path $Deck).Path
$src = Join-Path (Split-Path $deckPath) 'src'
if ((Test-Path $src) -and -not $Force) { throw "$src exists. Pass -Force to overwrite." }
$slideDir = Join-Path $src 'slides'
New-Item -ItemType Directory -Force $slideDir | Out-Null
Get-ChildItem $slideDir -Filter *.html | Remove-Item

$text = (Get-Content $deckPath -Raw) -replace "`r`n", "`n"
$first = [regex]::Match($text, '(?m)^<section[\s>]')
$last = $text.LastIndexOf('</section>') + '</section>'.Length
$head = $text.Substring(0, $first.Index)
$body = $text.Substring($first.Index, $last - $first.Index)
$tail = $text.Substring($last)
# keep any comment or blank lines that sit right before the first section with that slide, not the head
$lead = [regex]::Match($head, '(\n(?:[ \t]*<!--[^\n]*-->[ \t]*\n|[ \t]*\n)*)$')
$body = $head.Substring($lead.Index + 1) + $body
$head = $head.Substring(0, $lead.Index + 1)

[IO.File]::WriteAllText((Join-Path $src 'head.html'), $head)
[IO.File]::WriteAllText((Join-Path $src 'tail.html'), $tail.TrimStart("`n"))

$parts = [regex]::Split($body, '(?<=</section>\n)')
$n = 0
foreach ($part in $parts) {
    if (-not $part.Trim()) { continue }
    $n++
    $title = [regex]::Match($part, '<h1[^>]*>(.*?)</h1>', 'Singleline').Groups[1].Value
    if (-not $title) { $title = [regex]::Match($part, 'data-title="([^"]*)"').Groups[1].Value }
    if (-not $title) { $title = [regex]::Match($part, '<(h2|blockquote)[^>]*>(.*?)</\1>', 'Singleline').Groups[2].Value }
    $slug = (($title -replace '<[^>]+>', '' -replace '&[a-z]+;', '' -replace '[^A-Za-z0-9]+', '-').Trim('-')).ToLower()
    if ($slug.Length -gt 40) { $slug = $slug.Substring(0, 40).Trim('-') }
    if (-not $slug) { $slug = 'slide' }
    $name = '{0:d3}-{1}.html' -f ($n * 10), $slug
    [IO.File]::WriteAllText((Join-Path $slideDir $name), ($part.TrimStart("`n").TrimEnd("`n") + "`n"))
}
"split $n slides into $slideDir"

