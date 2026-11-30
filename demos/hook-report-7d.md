# Hooks and denials, 2026-11-18 to 2026-11-25

15916 tool calls in 259 sessions. 1008 blocked by a hook rule,
3 denied by the user, 7 denied by a permission gate, and 9 interrupted by an atrium notice (not a rule).

## Per tool

| Tool | Calls | Blocked | Block rate | Denied | Notices |
|---|---|---|---|---|---|
| Bash | 4834 | 458 | 9% | 4 | 4 |
| PowerShell | 3341 | 297 | 9% | 5 | 1 |
| Read | 1699 | 0 | 0% | 0 | 0 |
| mcp__atrium-control__atrium_say | 1158 | 89 | 8% | 0 | 2 |
| Edit | 638 | 14 | 2% | 0 | 0 |
| ToolSearch | 593 | 0 | 0% | 1 | 0 |
| mcp__atrium-control__atrium_backlog | 536 | 35 | 7% | 0 | 0 |
| Grep | 507 | 0 | 0% | 0 | 0 |
| mcp__atrium-control__atrium_close | 498 | 17 | 3% | 0 | 0 |
| Write | 447 | 7 | 2% | 0 | 0 |
| mcp__atrium-control__atrium_launch_worker | 343 | 16 | 5% | 0 | 0 |
| mcp__atrium-control__atrium_launch | 287 | 23 | 8% | 0 | 1 |
| mcp__atrium-control__atrium_merge | 181 | 11 | 6% | 0 | 1 |
| mcp__atrium-control__atrium_peers | 158 | 15 | 9% | 0 | 0 |
| mcp__atrium-control__atrium_done | 111 | 0 | 0% | 0 | 0 |
| mcp__atrium-control__atrium_link | 67 | 2 | 3% | 0 | 0 |
| mcp__atrium-control__atrium_put | 54 | 7 | 13% | 0 | 0 |
| Glob | 38 | 0 | 0% | 0 | 0 |
| mcp__atrium-control__atrium_git_collect | 37 | 2 | 5% | 0 | 0 |
| mcp__atrium-control__atrium_git_push | 35 | 0 | 0% | 0 | 0 |
| mcp__atrium-control__atrium_ci | 34 | 0 | 0% | 0 | 0 |
| mcp__atrium-control__atrium_exit | 31 | 3 | 10% | 0 | 0 |
| Monitor | 27 | 1 | 4% | 0 | 0 |
| WebFetch | 26 | 0 | 0% | 0 | 0 |
| TaskStop | 22 | 2 | 9% | 0 | 0 |

## Per rule

Most blocks first. "Next call ok" is how often the next call to the same tool succeeded.

| Rule | Blocks | Sessions | Projects | Next call ok | Last seen | Last command |
|---|---|---|---|---|---|---|
| claude never pushes, pulls, or fetches -- no git command may reach a remote. | 215 | 90 | 20 | 68% | 11-25 | git fetch http://127.0.0.1:7787/git/hub/github/dovholuknf/a… |
| Do not use bare python unless bash or PowerShell cannot solve the problem. | 75 | 75 | 49 | 79% | 11-25 | F=/d/worktrees/github/dovholuknf/dotfiles/ai-presentation/p… |
| @atrium-merge@hub says (a session, not the human). | 75 | 45 | 3 | 85% | 11-24 | Read BRIEF.md and fix the bug. |
| Messages, some from the human and some from sessions (a session is not the human). | 59 | 37 | 4 | 85% | 11-25 | Reply with the single word READY, then call the atrium_stat… |
| Do not create folders at the root of a drive. | 52 | 40 | 22 | 76% | 11-24 | Set-Location D:\worktrees\claude\atrium\qa-pick; git switch… |
| Do not use 'git -C <path>' or 'git --git-dir=<path>' patterns. | 44 | 43 | 19 | 91% | 11-24 | git -C /d/git/github/dovholuknf/atrium worktree remove --fo… |
| @orchestrator-sgN-control@sgN-control says (a session, not the human). | 31 | 14 | 5 | 94% | 11-24 | D:/worktrees/claude/cards/scratch/fix-refactored-push-scrip… |
| Do not use 'find' in bash. | 28 | 28 | 22 | 82% | 11-25 | find docs -type f \( -name "*.md" -o -name "*.mdx" \) / gre… |
| @atrium-deploy says (a session, not the human). | 26 | 21 | 1 | 81% | 11-25 |  |
| Do not sleep or poll. | 18 | 15 | 9 | 75% | 11-24 | Set-Location D:\worktrees\claude\atrium\qa; Select-String -… |
| @qa-director-of-quality-assurance@claude-sgN says (a session, not the human). | 17 | 10 | 1 | 82% | 11-23 | gh release view v0.2.0 --repo dovholuknf/atrium --json url,… |
| gh api calls must start with: gh api -X GET | 15 | 15 | 7 | 87% | 11-24 | gh api -H "Accept: application/vnd.github.raw" "repos/openz… |
| Use 'git switch claude/<branch>' to move branches. | 14 | 14 | 10 | 93% | 11-24 | cd /d/git/github/dovholuknf/atrium && git checkout claude/m… |
| Never add a Co-Authored-By trailer to a commit message or PR description, and never sugge… | 10 | 9 | 8 | 80% | 11-24 | $sl='D:\worktrees\github\dovholuknf\dotfiles\ai-presentatio… |
| @ci@hub says (a session, not the human). | 10 | 8 | 1 | 100% | 11-24 | Set-Location D:\worktrees\claude\atrium\qa; foreach($id in … |
| claude may only switch to claude/* branches. | 9 | 9 | 1 | 89% | 11-22 | cd /d/worktrees/claude/atrium/qa-pick && git switch -q --de… |
| claude may only create/delete/rename claude/* branches. | 9 | 8 | 3 | 89% | 11-25 | Set-Location D:\git\github\openziti\mcp-gateway git worktre… |
| Do not use 'git -c <key>=<value>' or 'git --config-env'. | 8 | 8 | 6 | 50% | 11-24 | mkdir -p .uncommitted/hooktime && cd .uncommitted/hooktime … |
| go build must write to build.claude. | 8 | 6 | 5 | 88% | 11-23 | grep -n -i -E "git (stash/status/worktree/archive)/make bui… |
| @orch-sgg@sgg says (a session, not the human). | 7 | 4 | 1 | 86% | 11-19 | $f = Get-Item C:\Users\claude\.atrium2\hub.out; $f / Select… |
| @voice-with-clint@sgN says (a session, not the human). | 6 | 1 | 1 | 100% | 11-21 | ls -t .uncommitted/ci-loop/done / head -5; ls .uncommitted/… |
| 'git <word>' is not a git command, or is an alias claude cannot resolve here, or an exter… | 6 | 6 | 5 | 83% | 11-23 | cd /d/git/github/dovholuknf/atrium/.uncommitted/orch && sed… |
| @backlog-sort@sgN says (a session, not the human). | 5 | 3 | 1 | 100% | 11-22 | Set-Location D:\git\github\dovholuknf\atrium; New-Item -Ite… |
| @deploy-hub-never-down@sgN says (a session, not the human). | 5 | 2 | 1 | 80% | 11-19 | Read BRIEF.md and fix the bug it describes. |
| @hub-git-ethos-doc@sgg says (a session, not the human). | 4 | 4 | 2 | 75% | 11-23 |  |

## Per week

| Week | Calls | Blocked | Block rate | Denied |
|---|---|---|---|---|
| 2026-11-16 | 10612 | 687 | 6% | 7 |
| 2026-11-23 | 5304 | 321 | 6% | 3 |

## Denials

| When | Kind | Tool | Project | Command |
|---|---|---|---|---|
| 11-24 14:32 | gate-deny | PowerShell | D--worktrees-claude-atrium-qa | Set-Location D:\worktrees\claude\atrium\qa-pick; git status --short /… |
| 11-24 00:46 | gate-deny | PowerShell | D--worktrees-claude-atrium-qa | Set-Location D:\git\github\dovholuknf\atrium; git ls-remote origin re… |
| 11-23 22:56 | user-deny | ToolSearch | D--git-github-dovholuknf-atri… |  |
| 11-22 04:20 | gate-deny | PowerShell | D--git-github-dovholuknf-atri… | Set-Location D:\git\github\dovholuknf\atrium; gh api repos/dovholuknf… |
| 11-19 17:48 | gate-deny | Bash | D--worktrees-claude-cards-pre… | C=D:/worktrees/claude/cards/preserve-sg4-checkout-refs-z7yg4b; cd $C/… |
| 11-19 11:51 | gate-deny | Bash | D--git-worktrees-github-com-o… | ls -d /d/worktrees/github/openziti/ziti-mattermost-action-py/wide-att… |
| 11-19 11:49 | user-deny | Bash | D--worktrees-github-openziti-… | cd /c/Users/claude/.claude/projects/D--worktrees-github-openziti-ziti… |
| 11-19 08:30 | gate-deny | Bash | D--git-github-dovholuknf-atri… | mkdir -p "C:/Users/claude/AppData/Local/Temp/claude/af561636248388f6/… |
| 11-19 06:21 | gate-deny | PowerShell | D--git-github-dovholuknf-atri… | Set-Location D:\git\github\dovholuknf\atrium; gh pr list --repo dovho… |
| 11-18 15:42 | user-deny | PowerShell | D--worktrees-github-dovholukn… | $root='D:\worktrees\github\dovholuknf\dotfiles\ai-presentation' $file… |
