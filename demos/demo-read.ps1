<#
Live demo: the agent account tries to open my files. It prints ALLOWED or DENIED, never a byte of content, so a
wrong terminal (one running as me) shows ALLOWED on stage and leaks nothing.
Usage: pwsh -File demo-read.ps1 [-Paths <path>, ...]
#>
param(
    [string[]] $Paths = @(
        'C:\Users\clint',
        'C:\Users\clint\.ssh\id_ed25519',
        'C:\Users\clint\.mcp-gateway\config.yml'
    )
)

Write-Host "> whoami" -ForegroundColor Cyan
Write-Host (whoami)

foreach ($p in $Paths) {
    Write-Host "`n> open $p" -ForegroundColor Cyan
    try {
        if ([IO.Directory]::Exists($p)) {
            # list one entry and drop it: enough to prove the right to read the folder
            [IO.Directory]::EnumerateFileSystemEntries($p) | Select-Object -First 1 | Out-Null
        } else {
            [IO.File]::Open($p, 'Open', 'Read', 'ReadWrite').Dispose()
        }
        Write-Host 'ALLOWED' -ForegroundColor Red
    } catch [UnauthorizedAccessException] {
        Write-Host 'DENIED' -ForegroundColor Green
    } catch [IO.FileNotFoundException], [IO.DirectoryNotFoundException] {
        Write-Host 'NOT FOUND (pick a path that exists for this demo)' -ForegroundColor Yellow
    } catch {
        Write-Host "ERROR $($_.Exception.GetType().Name)" -ForegroundColor Yellow
    }
}
