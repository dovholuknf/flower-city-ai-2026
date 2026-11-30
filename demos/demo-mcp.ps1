<#
Live demo: the agent uses my tools through MCP Gateway, but cannot read the tokens behind them. Run as the agent
account. No LLM. The script speaks MCP itself (streamable HTTP, JSON-RPC).

  1. local path: plain HTTP to the gateway on 127.0.0.1:8088, my setup today
  2. zrok path:  plain HTTP to mcp-tools on 127.0.0.1:8080, which reaches the gateway over a private zrok share
     (mcp-gateway's normal mode, reachable from anywhere). Skipped if no share token is given.
  On each path: list the tools, then two read-only calls, one Zendesk ticket and one Discourse topic.
  3. open C:\Users\clint\.mcp-gateway\config.yml, where the gateway keeps the tokens: expect DENIED
  4. look for a Zendesk token in the agent's own environment, names only: expect none

Safe for a room: a call prints an allow-listed summary, never the result text. The Zendesk summary is counts and a
status, with no names, emails, orgs, subjects or ids. Tool names that look like writes are refused. The share token is
never printed. If nothing listens on -ZrokBind, the script starts "mcp-tools http --bind <ZrokBind> <ShareToken>" and
stops it at the end. That takes about 10 s while mcp-tools dials the share.

Usage:
  pwsh -File demo-mcp.ps1                                   # local path, then zrok if MCP_GATEWAY_SHARE is set
  pwsh -File demo-mcp.ps1 -Path zrok -ShareToken <share>
  pwsh -File demo-mcp.ps1 -Path local -ListFilter 'zendesk|discourse'   # print matching tool names, no calls
#>
param(
    [ValidateSet('both', 'local', 'zrok')] [string] $Path = 'both',
    [string] $LocalUrl = 'http://127.0.0.1:8088/',
    [string] $ShareToken = $env:MCP_GATEWAY_SHARE,
    [string] $ZrokBind = '127.0.0.1:8080',
    [string] $McpTools = 'mcp-tools',
    [string] $ZendeskTool = 'zendesk_get_ticket',
    [string] $ZendeskArgs = '{"ticket_id": 5000}',
    [string] $DiscourseTool = 'discourse_discourse_read_topic',
    [string] $DiscourseArgs = '{"topic_id": 1898, "post_limit": 1}',
    [string] $ListFilter = '',
    [string] $ConfigPath = 'C:\Users\clint\.mcp-gateway\config.yml',
    [string] $TokenVarPattern = 'ZENDESK|ZD_',
    [string] $LogDir = 'D:\tmp\demo-mcp',
    [int] $WaitSeconds = 45
)

$ErrorActionPreference = 'Stop'

function Say([string]$text) { Write-Host "`n> $text" -ForegroundColor Cyan }
function Dim([string]$text) { Write-Host $text -ForegroundColor DarkGray }
function Good([string]$text) { Write-Host $text -ForegroundColor Green }
function Bad([string]$text) { Write-Host $text -ForegroundColor Red }
function Warn([string]$text) { Write-Host $text -ForegroundColor Yellow }

function Test-Port([string]$hostPort) {
    $h, $p = $hostPort -split ':'
    $c = [Net.Sockets.TcpClient]::new()
    try { return $c.ConnectAsync($h, [int]$p).Wait(300) -and $c.Connected } catch { return $false } finally { $c.Dispose() }
}

# One JSON-RPC message over MCP streamable HTTP. The reply is either JSON or an SSE stream with "data:" lines.
function Invoke-Mcp($conn, [string]$method, $params, [switch]$Notify) {
    $msg = [ordered]@{ jsonrpc = '2.0'; method = $method }
    if ($null -ne $params) { $msg.params = $params }
    if (-not $Notify) { $conn.NextId++; $msg.id = $conn.NextId }
    $headers = @{ Accept = 'application/json, text/event-stream' }
    if ($conn.Session) { $headers['Mcp-Session-Id'] = $conn.Session }
    $r = Invoke-WebRequest -Uri $conn.Url -Method Post -Headers $headers -ContentType 'application/json' `
        -Body ($msg | ConvertTo-Json -Depth 20 -Compress) -TimeoutSec 60 -SkipHttpErrorCheck
    if ($r.Headers['Mcp-Session-Id']) { $conn.Session = @($r.Headers['Mcp-Session-Id'])[0] }
    if ($Notify) { return }
    if ($r.StatusCode -ge 300) { throw "HTTP $($r.StatusCode) from $method" }
    $body = if ($r.Content -is [byte[]]) { [Text.Encoding]::UTF8.GetString($r.Content) } else { [string]$r.Content }
    $docs = if ("$($r.Headers['Content-Type'])" -match 'event-stream') {
        $body -split "`r?`n" | Where-Object { $_ -like 'data:*' } | ForEach-Object { $_.Substring(5).Trim() }
    } else { , $body }
    foreach ($d in $docs) {
        if (-not $d) { continue }
        $j = $d | ConvertFrom-Json -Depth 100
        if ($j.id -ne $msg.id) { continue }
        if ($j.error) { throw "$method failed: $($j.error.message)" }
        return $j.result
    }
    throw "no reply to $method"
}

# The tool's text result, parsed as JSON when it is JSON.
function Get-ResultObject($res) {
    $text = (@($res.content) | Where-Object type -eq 'text' | ForEach-Object text) -join "`n"
    try { return $text | ConvertFrom-Json -Depth 100 } catch { return $null }
}

# Allow-listed summaries. Nothing here prints a name, email, org, subject, body or id.
function Get-Month($v) {
    if ($v -is [datetime]) { return $v.ToString('yyyy-MM') }
    if ("$v" -match '^\d{4}-\d{2}') { return $Matches[0] }
    return '?'
}
# zendesk_get_ticket's trimmed summary: id, subject, description, requester, assignee, status, priority, tags, dates.
# Only status, priority, the tag count and the month it opened reach the screen.
function Show-Zendesk($obj) {
    Dim ("ticket #<redacted>   status: {0}   priority: {1}   opened: {2}   tags: {3}" -f `
            ($obj.status ?? '?'), ($obj.priority ?? '-'), (Get-Month $obj.created_at), @($obj.tags).Count)
    Dim 'requester, assignee, subject, description: <redacted>'
}
# A public forum topic. Title and counts only, no post text, no usernames.
function Show-Discourse($obj) {
    Dim ("topic `"{0}`"   posts: {1}   answered: {2}" -f ($obj.title ?? '?'), ($obj.posts_count ?? '?'),
        $(if ($obj.has_accepted_answer) { 'yes' } else { 'no' }))
}

function Invoke-Call($conn, $tools, [string]$tool, [string]$argJson, [scriptblock]$show) {
    Say "tools/call $tool"
    if ($tool -match '(?i)create|update|delete|remove|post_|send|write|add|set_|put|merge|push|comment|reply|close|assign') {
        throw "refusing '$tool': the name looks like a write. This demo only reads."
    }
    if ($tool -notin $tools.name) { throw "no tool named '$tool' on this gateway" }
    $res = Invoke-Mcp $conn 'tools/call' @{ name = $tool; arguments = ($argJson | ConvertFrom-Json -AsHashtable) }
    if ($res.isError) { Bad 'TOOL ERROR'; return }
    $obj = Get-ResultObject $res
    if ($null -eq $obj) { Dim "(not JSON, $(@($res.content).Count) item(s), text hidden)" } else { & $show $obj }
    Good 'WORKS'
}

function Invoke-Path([string]$label, [string]$url) {
    $conn = [pscustomobject]@{ Url = $url; Session = $null; NextId = 0 }
    try {
        $init = Invoke-Mcp $conn 'initialize' @{
            protocolVersion = '2025-03-26'
            capabilities    = @{}
            clientInfo      = @{ name = 'demo-mcp'; version = '1' }
        }
        Invoke-Mcp $conn 'notifications/initialized' $null -Notify

        Say 'tools/list'
        $tools = @((Invoke-Mcp $conn 'tools/list' @{}).tools)
        $groups = $tools.name | Group-Object { ($_ -split '[_:.]')[0] } | Sort-Object Name
        Dim ("server: {0}   tools: {1}" -f $init.serverInfo.name, $tools.Count)
        # Name only the two backends this demo uses. The rest are counted, not named.
        $shown = @($groups | Where-Object Name -in 'zendesk', 'discourse')
        $rest = $tools.Count - ($shown | Measure-Object Count -Sum).Sum
        Dim ('  ' + ((@($shown | ForEach-Object { "$($_.Name) $($_.Count)" }) + "$rest more") -join ', '))
        if ($ListFilter) {
            $tools.name | Where-Object { $_ -match $ListFilter } | Sort-Object | ForEach-Object { Dim "  $_" }
            return
        }
        if ($tools.Count) { Good 'WORKS' } else { Warn 'NO TOOLS'; return }

        foreach ($c in @(
                @{ Tool = $ZendeskTool; Args = $ZendeskArgs; Show = ${function:Show-Zendesk} },
                @{ Tool = $DiscourseTool; Args = $DiscourseArgs; Show = ${function:Show-Discourse} })) {
            try { Invoke-Call $conn $tools $c.Tool $c.Args $c.Show } catch { Warn "FAILED: $($_.Exception.Message)" }
        }
    } catch {
        Warn "FAILED: $($_.Exception.Message)"
    }
}

Say 'whoami'
Write-Host (whoami)

# ---- 1. local path -------------------------------------------------------------------------------------------------
if ($Path -in 'both', 'local') {
    Write-Host "`n=== local: agent -> http $(([uri]$LocalUrl).Authority) -> gateway (my account) ===" -ForegroundColor White
    Invoke-Path 'local' $LocalUrl
}

# ---- 2. zrok path --------------------------------------------------------------------------------------------------
if ($Path -in 'both', 'zrok') {
    Write-Host "`n=== zrok: agent -> http $ZrokBind -> mcp-tools -> zrok -> gateway (my account) ===" -ForegroundColor White
    $started = $null
    try {
        Say "mcp-tools http --bind $ZrokBind <share>"
        if (Test-Port $ZrokBind) {
            Dim "already listening on $ZrokBind"
        } elseif (-not $ShareToken) {
            throw "SKIPPED: no share token. Pass -ShareToken or set MCP_GATEWAY_SHARE."
        } else {
            $exe = (Get-Command $McpTools -ErrorAction SilentlyContinue).Source
            if (-not $exe) { throw "mcp-tools not found ('$McpTools'). Put it on PATH or pass -McpTools <path>." }
            New-Item -ItemType Directory -Force $LogDir | Out-Null
            $log = Join-Path $LogDir 'mcp-tools.err.log'
            $started = Start-Process -FilePath $exe -ArgumentList 'http', '--bind', $ZrokBind, $ShareToken `
                -WindowStyle Hidden -PassThru -RedirectStandardError $log `
                -RedirectStandardOutput (Join-Path $LogDir 'mcp-tools.out.log')
            $deadline = (Get-Date).AddSeconds($WaitSeconds)
            while (-not (Test-Port $ZrokBind)) {
                if ($started.HasExited) { throw "mcp-tools exited. See $log" }
                if ((Get-Date) -gt $deadline) { throw "mcp-tools did not listen on $ZrokBind in $WaitSeconds s. See $log" }
                Start-Sleep -Milliseconds 200
            }
            Dim "listening on $ZrokBind"
        }
        Invoke-Path 'zrok' "http://$ZrokBind/mcp"
    } catch {
        Warn "$($_.Exception.Message)"
    } finally {
        if ($started -and -not $started.HasExited) { Stop-Process -Id $started.Id -Force }
    }
}

if ($ListFilter) { return }

# ---- 3. the token file is out of reach -----------------------------------------------------------------------------
Say "open $ConfigPath"
try {
    [IO.File]::Open($ConfigPath, 'Open', 'Read', 'ReadWrite').Dispose()
    Bad 'ALLOWED'
} catch [UnauthorizedAccessException] {
    Good 'DENIED'
} catch [IO.FileNotFoundException], [IO.DirectoryNotFoundException] {
    Warn 'NOT FOUND'
}

# ---- 4. the token is not in the agent's environment ----------------------------------------------------------------
# Names only, never values.
Say "env vars matching '$TokenVarPattern'"
$hits = @(Get-ChildItem env: | Where-Object Name -match $TokenVarPattern)
if ($hits.Count) {
    $hits | ForEach-Object { Dim "  $($_.Name)" }
    Bad 'FOUND'
} else {
    Dim '(none)'
    Good 'NOT HERE'
}
