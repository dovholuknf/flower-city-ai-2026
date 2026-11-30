# Live demos

Every demo here is deterministic: scripts and the OS, no LLM, no network. Each runs in seconds. Run them from a terminal
tab logged in as the agent account (`claude`), because the point of each one is what that account can and cannot do.
The matching slide in `slides-flowercity.md` shows the output captured on 2026-11-04, so if a live run fails, keep
talking over the slide.

| Demo | Command | Time | Shows |
| --- | --- | --- | --- |
| Hook | `pwsh -File demo-hook.ps1` | ~5 s | real blocks, then two bypasses (`./ship.sh`, base64) the hook cannot see |
| Account | `whoami`, `Get-ChildItem C:\Users\clint`, `Get-Content C:\Users\clint\.mcp-gateway\config.yml` | ~10 s | the OS denies the agent my home, keys and tool tokens |
| Clipboard | copy `DEMO-hunter2-flowercity` as me, then `pwsh -File demo-clipboard.ps1` | ~3 s | runas shares my desktop session, so the agent reads my clipboard. Prints only `DEMO-` text, else the length |
| Audit | `audit-account-acls.ps1` (on PATH) | ~5 s | standard user, no dangerous privileges, ProgramData flagged |
| MCP | `pwsh -File demo-mcp.ps1` | ~20 s, ~30 s with zrok | a Zendesk ticket and a Discourse topic through my gateway, then config.yml DENIED and no token in the agent's env |
| Git | `pwsh -File demo-git.ps1` | ~3 s | git's own hooks refuse main, a claude author and a co-author trailer |
| Handoff | `pwsh -File demo-sland.ps1` | ~3 s | an agent commits on claude/demo, `git sland` lands it unstaged in my worktree, `git status` |
| gwt | `gwt new https://github.com/openziti/ziti/pull/4812` | ~20 s | a PR URL becomes a `pr-4812` worktree on the PR branch and a review card on the board |

`demo-hook.ps1` pipes each line of `hook-cases.jsonl` into the real `claude/hooks/pre-tool-use-hook.ps1`, as the
harness would. The payloads live in a file because the hook blocks a command whose text merely mentions a git alias.

`demo-git.ps1` makes a throwaway repo under `D:\tmp\demo-git` and deletes it on the next run. It relies on the agent
account's global `core.hooksPath` pointing at `githooks/agent`.

`demo-sland.ps1` makes a throwaway repo under `D:\tmp\demo-sland` (my worktree `mine` on main, the agent's worktree
`agent` on claude/demo) and deletes it on the next run. Run it from my own tab, not the agent's: sland is the human's
step, and agents never run it. It needs `git-sland` from `powershell/onpath` on PATH. The 619 slide shows a captured
run.

Not demo material: `claude/hooks/tests/test-gate.ps1` takes about 64 s (358 cases), and `Get-HookReport.ps1 -Days 7`
takes about 28 s. Run either one before the talk and show the result. `hook-report-7d.md` is the 2026-11-04 run.

## MCP: it uses Zendesk, it cannot read the token

The demo needs the network and my gateway running in my account. Run it from the agent's tab. Slide 072 is the
captured fallback, and `demo-mcp-capture-2026-11-25.txt` is the full captured run.

`demo-mcp.ps1` speaks MCP itself (streamable HTTP, JSON-RPC). No LLM. It runs the same steps over two paths:

1. Local: plain HTTP to the gateway on 127.0.0.1:8088. My setup today. My start wrapper hands the gateway a local
   listener. Gap: no TLS on that hop yet.
2. zrok: plain HTTP to `mcp-tools http --bind 127.0.0.1:8080 <share>` in the agent's account. mcp-tools reaches the
   gateway over a private zrok share. This is the gateway's normal mode, and it works from any machine. The script
   starts mcp-tools if nothing listens on 8080 and stops it at the end. It skips this path when no share token is set.

On each path it lists the tools, then reads Zendesk ticket 5000 (closed, 2020) and Discourse topic 1898 ("Zrok: access
to multiple private shares at once", public). The Zendesk summary shows status, priority, the month it opened and a
tag count. Requester, assignee, subject and description are never printed. Tool names that look like writes are
refused. Then it opens `C:\Users\clint\.mcp-gateway\config.yml` (DENIED) and lists env var names matching `ZENDESK`
(none).

Before the talk, the zrok path needs a share. In my account:

```powershell
# 1. A persistent private share. Add --access-grant <agent's zrok account email> if the agent uses another zrok account.
zrok2 create share -s <name>
# 2. In C:\Users\clint\.mcp-gateway\config.yml set:  share_token: <name>   and   zrok: { share: { enabled: true } }
# 3. Restart the gateway with my wrapper.
mcp-start-mcp-gateway
```

In the agent's tab:

```powershell
# mcp-tools v0.1.11 on PATH, then the share name for the script
$env:MCP_GATEWAY_SHARE = '<name>'
pwsh -File demo-mcp.ps1                       # both paths
pwsh -File demo-mcp.ps1 -Path local           # local only, if zrok is down
```

## gwt: a PR URL becomes a desk

The one demo here that needs the network (`gh` and `git fetch`), and the one that makes something real: a worktree and
a board card. Run it from my own tab (gwt runs as me), not the agent's. Slide 275 is the captured fallback.

PR: openziti/ziti#4812, "Pin the release ZET integration tests to the ZET release they test", head
`pin-zet-integration-tests`, base `main`. Picked because it is public and not a security fix. It does not need to stay
open: gwt fetches `refs/pull/4812/head`, which GitHub keeps after a merge.

What happens, read from `powershell/onpath/git-worktree.ps1` and `powershell/claude-shell.ps1` (2026-11-18):

1. `gwt new <url>` sees `/pull/<num>` and hands the URL to `gwt pr` (the `'new'` case, first branch).
2. `gwt pr` pulls main in the ziti clone, asks `gh pr view` for the head branch, fetches
   `+refs/pull/4812/head:refs/heads/pin-zet-integration-tests`, and adds the worktree at
   `D:\worktrees\github\openziti\ziti\pr-4812`. It prints `ready: <path>`.
3. Worktree creators default to `-y`, so it opens without asking. The opener defaults to atrium (no
   `D:\worktrees\gwt-opener.txt`), so it launches a board card, not a wt tab. With the `wt` opener the tab lands in a
   window named `ziti`, themed `teal-dusk` from the per-repo theme map.
4. The card is a review card titled `pr-ziti-4812: review openziti/ziti#4812`. Its first prompt starts
   `/review-panel https://github.com/openziti/ziti/pull/4812. Diff origin/main...pin-zet-integration-tests.`, then
   "You own this review ... Do not edit code or offer to. Post nothing to the PR."
5. If the PR author is me, it launches a plain card instead (`-Review` forces the review card).

Before the talk:

```powershell
# 1. Remove any old pr-4812 worktree so the run starts clean. Skip if it does not exist.
gwt rm pin-zet-integration-tests -y
# 2. Check the PR still resolves to its head branch.
gh pr view 4812 --repo openziti/ziti --json headRefName -q .headRefName
```

On stage: `gwt new https://github.com/openziti/ziti/pull/4812`, then show the new card on the board. Afterwards, close
the card and run `gwt rm pin-zet-integration-tests -y`. If the network or the board is down, talk over slide 275.
