<#
.SYNOPSIS
    Opens one Windows Terminal window with eight themed tabs that look like a fleet of agents, for a screenshot.

.DESCRIPTION
    Each tab gets a repo theme from wt-themes.ps1 and a fixed title. Two tabs are titled "‼️ needs input", as the
    Notification hook titles them, and show a permission prompt. The rest show an agent at work. No agent runs. Every
    tab only prints text, so it is safe to leave open.

.EXAMPLE
    pwsh -File presentation/demos/stage-tab-wall.ps1
#>
param(
    # 'new' opens a fresh window on every run, so a rerun never adds tabs to an old one.
    [string]$WindowName = 'new',
    # Real tabs take the theme color only while selected. -NoTabColor shows that. The default colors every tab in the
    # strip with its theme's cursor color, which reads better in a screenshot but is staged.
    [switch]$NoTabColor
)
$ErrorActionPreference = 'Stop'

$pwshDir = Resolve-Path (Join-Path $PSScriptRoot '..\..\powershell')
$themes  = Join-Path $pwshDir 'wt-themes.ps1'
$rainbow = Join-Path $pwshDir 'wt-themes-rainbow.ps1'

$tabs = @(
    @{ Theme = 'teal-dusk'; Title = '✳ Backoff fix'; Repo = 'openziti\ziti\reconnect-backoff'
       Ask = 'fix the router reconnect backoff'
       Lines = @('● Read(router/forwarder.go)', '● Bash(go test ./router/...)',
                 '  ⎿  ok   github.com/openziti/ziti/router   4.112s', '', '✻ Thinking…') }
    @{ Theme = 'electric-purple'; Title = '‼️ needs input'; Repo = 'openziti\zrok\fix-share-timeout'
       Ask = 'the share times out after 30s, fix it'
       Prompt = 'git push origin fix-share-timeout'; PromptKind = 'git push' }
    @{ Theme = 'terracotta'; Title = '✳ Bump x/net'; Repo = 'openziti\sdk-golang\bump-deps'
       Ask = 'bump golang.org/x/net and rerun the tests'
       Lines = @('● Bash(go get golang.org/x/net@latest)', '● Bash(go test ./...)',
                 '  ⎿  Running… (38s)', '', '✻ Brewing…') }
    @{ Theme = 'matrix'; Title = '✳ Code blocks'; Repo = 'openziti\docusaurus-shared\dark-code-blocks'
       Ask = 'code blocks are unreadable in dark mode'
       Lines = @('● Search(pattern: "prism", path: "src/")', '  ⎿  Found 4 files', '● Update(src/css/custom.css)',
                 '  ⎿  Updated with 12 additions and 3 removals', '', '✻ Writing…') }
    @{ Theme = 'dracula'; Title = '‼️ needs input'; Repo = 'openziti\desktop-edge-win\installer-cleanup'
       Ask = 'clean up the old installer leftovers'
       Prompt = 'Remove-Item -Recurse -Force "C:\Program Files (x86)\NetFoundry Inc"'; PromptKind = 'Remove-Item' }
    @{ Theme = 'nord'; Title = '✳ .NET 9'; Repo = 'openziti\ziti-sdk-csharp\net9-target'
       Ask = 'add a .NET 9 target and run the tests'
       Lines = @('● Read(OpenZiti.NET/OpenZiti.NET.csproj)', '● Update(OpenZiti.NET/OpenZiti.NET.csproj)',
                 '● Bash(dotnet test)', '  ⎿  Running… (21s)', '', '✻ Thinking…') }
    @{ Theme = 'deep-ocean'; Title = '✳ Type hints'; Repo = 'openziti\ziti-sdk-py\type-hints'
       Ask = 'add type hints to the public API'
       Lines = @('● Update(src/openziti/context.py)', '  ⎿  Updated with 18 additions and 9 removals',
                 '● Bash(python -m mypy src)', '', '✻ Checking…') }
    @{ Theme = 'tangent'; Title = '✳ Hook slides'; Repo = 'dovholuknf\dotfiles\ai-presentation'
       Ask = 'add a slide about the tab titles'
       Lines = @('● Read(claude/hooks/set-tab-title.ps1)', '● Update(presentation/slides-flowercity.md)',
                 '  ⎿  Updated with 24 additions', '', '✻ Rendering…') }
)

function New-TabCommand([hashtable]$t) {
    $body = [System.Text.StringBuilder]::new()
    [void]$body.AppendLine(". '$themes'; . '$rainbow'")
    [void]$body.AppendLine("Set-Theme '$($t.Theme)' *> `$null")
    [void]$body.AppendLine('Clear-Host; [Console]::Write("`e[?25l")')
    $path = "D:\worktrees\github\$($t.Repo)"
    $show = @("`e[90m$path`e[0m", '', "`e[97m> $($t.Ask)`e[0m", '')
    if ($t.Prompt) {
        $show += @("● Bash($($t.Prompt))", '',
            "`e[93m╭────────────────────────────────────────────────────────────╮`e[0m",
            "`e[93m│`e[0m Bash command",
            "`e[93m│`e[0m   $($t.Prompt)",
            "`e[93m│`e[0m",
            "`e[93m│`e[0m Do you want to proceed?",
            "`e[93m│`e[0m `e[96m❯ 1. Yes`e[0m",
            "`e[93m│`e[0m   2. Yes, and don't ask again for $($t.PromptKind) commands",
            "`e[93m│`e[0m   3. No, and tell Claude what to do differently (esc)",
            "`e[93m╰────────────────────────────────────────────────────────────╯`e[0m")
    } else {
        $show += $t.Lines
    }
    foreach ($l in $show) { [void]$body.AppendLine("Write-Host '$($l -replace "'", "''")'") }
    # Wait forever, so no PS prompt appears under the fake agent output.
    [void]$body.AppendLine('while ($true) { Start-Sleep -Seconds 3600 }')
    return [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($body.ToString()))
}

. $themes; . $rainbow

$wtArgs = [System.Collections.Generic.List[string]]::new()
# Maximized, so each tab is wide enough to show its whole title.
$wtArgs.AddRange([string[]]@('-w', $WindowName, '--maximized'))
$first = $true
foreach ($t in $tabs) {
    if (-not $first) { $wtArgs.Add(';') }
    $first = $false
    $wtArgs.AddRange([string[]]@('new-tab', '--title', $t.Title, '--suppressApplicationTitle', '-d', $PSScriptRoot))
    if (-not $NoTabColor) { $wtArgs.AddRange([string[]]@('--tabColor', $WtThemes[$t.Theme].cursor)) }
    $wtArgs.AddRange([string[]]@('pwsh', '-NoProfile', '-EncodedCommand', (New-TabCommand $t)))
}
& wt.exe @wtArgs
