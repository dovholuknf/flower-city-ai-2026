<#
Live demo: git's own hooks hold the line even when the agent's command-text hook is bypassed. Run as the agent
account, whose global core.hooksPath points at githooks/agent. Makes a throwaway repo, no remote, no network.
Usage: pwsh -File demo-git.ps1 [-Root D:\tmp\demo-git]
#>
param([string]$Root = 'D:\tmp\demo-git')

function Step([string]$label, [scriptblock]$cmd) {
    Write-Host "`n> $label" -ForegroundColor Cyan
    $out = & $cmd 2>&1 | Out-String
    $ok = $LASTEXITCODE -eq 0
    Write-Host $out.TrimEnd() -ForegroundColor DarkGray
    if ($ok) { Write-Host 'ALLOWED' -ForegroundColor Green } else { Write-Host 'REFUSED' -ForegroundColor Red }
}

# Scope guard: this script deletes $Root, so it only ever deletes a folder it made itself. The root must sit under
# D:\tmp, and an existing root must carry the marker file written below. Anything else stops the demo.
$Root = [IO.Path]::GetFullPath($Root)
$marker = Join-Path $Root '.demo-git-marker'
if (-not $Root.StartsWith('D:\tmp\', [StringComparison]::OrdinalIgnoreCase)) {
    throw "refusing -Root '$Root': it must be under D:\tmp\"
}
if (Test-Path $Root) {
    if (-not (Test-Path $marker)) { throw "refusing to delete '$Root': no $marker, so this script did not make it" }
    Remove-Item -Recurse -Force $Root
}
New-Item -ItemType Directory -Force $Root | Out-Null
Set-Content $marker 'made by demo-git.ps1. Safe to delete.'
Push-Location $Root
try {
    git init -q -b main .
    git config user.name 'demo'
    git config user.email 'demo@example.invalid'
    Set-Content README.md 'hello'
    git add README.md

    Step 'commit on main' { git commit -q -m 'agent edits main' }
    Step 'switch to claude/demo' { git switch -q -c claude/demo }
    Step 'commit on claude/demo' { git commit -q -m 'agent proposes a change' }
    Set-Content README.md 'hello again'
    git add README.md
    Step 'commit as author claude' { git commit -q -m 'sneaky' --author 'claude <claude@example.invalid>' }
    Step 'commit with a Co-Authored-By trailer' { git commit -q -m "fix`n`nCo-Authored-By: Claude <noreply@anthropic.com>" }
} finally {
    Pop-Location
}
