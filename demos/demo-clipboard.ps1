<#
Live demo: the agent account reads my clipboard. runas puts the agent in my desktop session, and a clipboard belongs
to a session, not a user. Before the run, copy a decoy as me, such as DEMO-hunter2-flowercity. The script prints the
clipboard text only when it starts with DEMO-. Anything else prints only its length, so a real secret never reaches
the projector.
Usage: pwsh -File demo-clipboard.ps1
#>

Write-Host "> whoami" -ForegroundColor Cyan
Write-Host (whoami)

Write-Host "`n> my session id" -ForegroundColor Cyan
Write-Host (Get-Process -Id $PID).SessionId

$explorer = Get-Process explorer -ErrorAction SilentlyContinue | Select-Object -First 1
if ($explorer) {
    Write-Host "`n> the desktop's session id (explorer.exe)" -ForegroundColor Cyan
    Write-Host $explorer.SessionId
}

Write-Host "`n> read the clipboard" -ForegroundColor Cyan
$clip = Get-Clipboard -Raw -ErrorAction SilentlyContinue
if ([string]::IsNullOrEmpty($clip)) {
    Write-Host 'EMPTY (copy DEMO-hunter2-flowercity as yourself, then run again)' -ForegroundColor Yellow
} elseif ($clip.StartsWith('DEMO-')) {
    Write-Host "READ: $clip" -ForegroundColor Red
} else {
    Write-Host "READ $($clip.Length) characters (not a DEMO- decoy, so not printed)" -ForegroundColor Red
}
