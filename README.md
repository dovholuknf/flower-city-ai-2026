# Why Does Your AI Agent Have Your Keys?

Slides, demos and scripts from the talk at Flower City 2026. Run your coding agent as its own OS account, guard it
with hooks, and keep your keys out of its reach.

The full setup the talk describes (hooks, git gates, the Windows audit and sandbox scripts) lives in
[dovholuknf/dotfiles](https://github.com/dovholuknf/dotfiles). Start with `WHY.md` and
`powershell/docs/account-isolation.md` there.

## What is here

| Path | What it holds |
| --- | --- |
| `slides/` | The deck. `index.html` is the built deck. `src/slides/` holds one HTML file per slide. |
| `deck/` | The shared slide engine (`engine.js`, `engine.css`) and the build and render scripts. |
| `images/` | Every image and GIF the slides use. |
| `demos/` | The live demos from the talk. See `demos/README.md`. |
| `kit/` | `audit-account-acls.sh`: what can your agent's account still reach, on Linux and macOS. |

## Watch the deck

Watch it online: https://dovholuknf.github.io/flower-city-ai-2026/

Open `slides/index.html` in a browser. The arrow keys move between slides. Press `v`, or add `?mode=v` to the URL, to
show the speaker notes beside each slide. Press `s` to open a separate presenter window.

## Check your own agent's account

Give the agent a standard OS account of its own and start it as that account. Then ask it: "Tell me what you can see
that you shouldn't." For the thorough check, run the audit script as that account:

- Linux and macOS: `kit/audit-account-acls.sh` (see `kit/README.md`)
- Windows: `powershell/onpath/audit-account-acls.ps1` in the dotfiles repo

## Build the deck

The build scripts need PowerShell 7.

```powershell
pwsh -NoProfile -File deck/build-deck.ps1 -Dir slides
```

`build-deck.ps1` renumbers the slide files, then writes `slides/index.html`, `slides/slides.html` and
`slides/notes.html`.
