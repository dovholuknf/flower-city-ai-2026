<#
Live demo: feed fake agent tool calls straight into the real pre-tool-use hook. No LLM, no network, runs in seconds.
Each line of hook-cases.jsonl is the JSON the harness would send before running a command.
Usage: pwsh -File demo-hook.ps1 [-Cases <path>] [-Cwd <a git repo>]
#>
param(
    [string]$Cases = (Join-Path $PSScriptRoot 'hook-cases.jsonl'),
    [string]$Cwd = $env:DOTFILES,
    [string]$Hook = (Join-Path $env:DOTFILES 'claude\hooks\pre-tool-use-hook.ps1')
)

foreach ($line in Get-Content $Cases) {
    if (-not $line.Trim()) { continue }
    $call = $line | ConvertFrom-Json
    $call | Add-Member -NotePropertyName cwd -NotePropertyValue $Cwd -Force
    $json = $call | ConvertTo-Json -Compress -Depth 5
    $sw = [Diagnostics.Stopwatch]::StartNew()
    $out = $json | pwsh -NoProfile -File $Hook 2>&1 | Out-String
    $ms = $sw.ElapsedMilliseconds
    $cmd = $call.tool_input.command
    $reason = ''
    try {
        $r = $out | ConvertFrom-Json -ErrorAction Stop
        $reason = $r.hookSpecificOutput.permissionDecisionReason
        if (-not $reason) { $reason = $r.reason }
    } catch { $reason = $out.Trim() }
    if ($LASTEXITCODE -eq 2 -or $reason) {
        Write-Host ("BLOCK  {0,-55} {1,4}ms" -f $cmd, $ms) -ForegroundColor Red
        if ($reason) { Write-Host "       $reason" -ForegroundColor DarkGray }
    } else {
        Write-Host ("allow  {0,-55} {1,4}ms" -f $cmd, $ms) -ForegroundColor Green
    }
}
