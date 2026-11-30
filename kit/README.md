# audit-account-acls.sh

Run your coding agent as its own standard OS account. Then check what that account can still reach. This script
does the check on Linux and macOS. It is the Unix port of `powershell/onpath/audit-account-acls.ps1` in
[dovholuknf/dotfiles](https://github.com/dovholuknf/dotfiles).

It is read only. Write probes create a temp file and delete it at once. Secret files are tested for existence and
readability only and their contents are never printed. It always exits 0, and the last line counts the items
worth review.

## Run it as the agent account

The probes reflect whoever runs the script, so run it AS the account you want to check, not as yourself.

The same command works on Linux and macOS (stock macOS bash 3.2 is fine). Replace `agent` with the account name.

```
sudo -u agent -H bash ./audit-account-acls.sh
```

The agent account must be able to read the script, so put it somewhere like `/tmp` or `/Users/Shared` first.

Or open a shell as that account (`su - agent`, or the agent's own terminal session) and run
`bash ./audit-account-acls.sh`.

## What it checks

- Risky groups: sudo, wheel, admin, docker, lxd, libvirt, disk, adm, shadow and similar, plus uid 0.
- Passwordless sudo (`sudo -n`, never prompts), NOPASSWD rules, extra Linux capabilities, a writable docker or
  podman socket.
- Other users' home dirs (`/home/*` and `/root` on Linux, `/Users/*` and `/var/root` on macOS) that are listable.
- Other users' secrets that are readable: `~/.ssh` keys, `~/.aws`, `~/.config/gh`, `~/.git-credentials`,
  `~/.docker/config.json`, `~/.kube/config`, `~/.netrc` and a few more.
- Write access to system locations (`/etc`, `/usr/local/bin`, `/opt`, and on macOS `/opt/homebrew`,
  `/Library/LaunchDaemons` and so on).

## Options

```
--read PATH   extra file or directory to test for read or list access (repeatable)
--write PATH  extra directory to test for write access (repeatable)
--tree PATH   scan a tree for world-writable or broad-group-writable entries (repeatable)
--depth N     how deep --tree goes, default 4
--no-color    plain output (color is already off when piped or when NO_COLOR is set)
```

Example: check that the agent cannot touch the repos and shell config you run as yourself.

```
sudo -u agent -H bash ./audit-account-acls.sh --tree ~/git --write ~/git --read ~/.zshrc
```

`--tree` flags entries writable by everyone, and on macOS also entries group-writable by `staff` (every user's
default group) and an `everyone allow write` ACL on the tree root. On Linux it flags group-writable by `users`.

## Reading the output

Yellow lines (`PRIVILEGED`, `NOPASSWD`, `LISTABLE`, `READABLE`, `WRITABLE`, `BLANKET`) are what the agent can reach.
Gray lines (`denied`, `protected`) are what it cannot. A clean agent account shows no groups of note, no
passwordless sudo, every other home denied, and every system location protected.
