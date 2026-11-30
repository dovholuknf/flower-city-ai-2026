<#
Live demo: how agent work reaches me. An agent commits on claude/demo in its own worktree. I run git sland in mine, and
the branch's tree lands as unstaged changes for me to read, sign, commit and push. Run it from MY tab (clint), because
sland is the human's step: agents never run it. Makes a throwaway repo, no remote, no network.
Usage: pwsh -File demo-sland.ps1 [-Root D:\tmp\demo-sland]
#>
param([string]$Root = 'D:\tmp\demo-sland')

function Step([string]$label, [scriptblock]$cmd) {
    Write-Host "`n> $label" -ForegroundColor Cyan
    $out = & $cmd 2>&1 | Out-String
    if ($out.Trim()) { Write-Host $out.TrimEnd() -ForegroundColor DarkGray }
}

# Scope guard: this script deletes $Root, so it only ever deletes a folder it made itself. The root must sit under
# D:\tmp, and an existing root must carry the marker file written below. Anything else stops the demo.
$Root = [IO.Path]::GetFullPath($Root)
$marker = Join-Path $Root '.demo-sland-marker'
if (-not $Root.StartsWith('D:\tmp\', [StringComparison]::OrdinalIgnoreCase)) {
    throw "refusing -Root '$Root': it must be under D:\tmp\"
}
if (Test-Path $Root) {
    if (-not (Test-Path $marker)) { throw "refusing to delete '$Root': no $marker, so this script did not make it" }
    Remove-Item -Recurse -Force $Root
}
New-Item -ItemType Directory -Force $Root | Out-Null
Set-Content $marker 'made by demo-sland.ps1. Safe to delete.'
$mine = Join-Path $Root 'mine'
$agent = Join-Path $Root 'agent'

# Fixed dates and identity, so every run prints the same hashes.
$env:GIT_AUTHOR_DATE = '2026-11-18T09:00:00-05:00'
$env:GIT_COMMITTER_DATE = '2026-11-18T09:00:00-05:00'
New-Item -ItemType Directory -Force $mine | Out-Null
Push-Location $mine
try {
    git init -q -b main .
    git config user.name 'demo'
    git config user.email 'demo@example.invalid'
    git config commit.gpgsign false
    Set-Content README.md 'hello'
    Set-Content notes.txt 'old notes'
    git add README.md notes.txt
    git commit -q -m 'start'
    git worktree add -q -b claude/demo $agent

    # The agent's side: its own worktree, its own branch. Edit one file, add one, delete one, commit.
    Push-Location $agent
    try {
        Set-Content README.md 'hello, from the agent'
        Set-Content fix.txt 'the fix'
        Remove-Item notes.txt
        git add -A
        Step 'agent: commit on claude/demo' { git commit -m 'agent proposes a change' }
    } finally {
        Pop-Location
    }

    # My side: my worktree on main. Copy the branch in, unstaged.
    Step 'me: git sland claude/demo' { git sland claude/demo }
    Step 'me: git status' { git status }
    Step 'me: git diff' { git --no-pager diff }
    Write-Host "`nNothing is committed on main yet. I read it, then I sign, commit and push." -ForegroundColor Green
} finally {
    Pop-Location
    Remove-Item Env:GIT_AUTHOR_DATE, Env:GIT_COMMITTER_DATE -ErrorAction SilentlyContinue
}
