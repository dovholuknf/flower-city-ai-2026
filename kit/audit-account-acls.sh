#!/usr/bin/env bash
# audit-account-acls.sh
#
# Report what the current Linux or macOS account can reach that it maybe should not: risky group memberships,
# passwordless sudo, readable other-user homes and the secrets in them, writable system locations, and trees that
# carry a blanket (world or broad-group) write grant.
#
# Port of powershell/onpath/audit-account-acls.ps1. Run it AS the account you want to check (for example, from a
# shell running as the agent account), because every probe reflects the current user's access.
#
# It changes nothing. Write probes create a temp file and delete it. Secret checks test existence and readability
# only and never print file contents. Like the ps1, it always exits 0 and reports a count of items worth review.
#
# Usage:
#   audit-account-acls.sh [--read PATH]... [--write PATH]... [--tree PATH]... [--depth N] [--no-color]
#
#   --read PATH   extra path to test for read (file) or list (directory) access
#   --write PATH  extra directory to test for write access, added to the default system set
#   --tree PATH   directory tree to scan for world-writable or broad-group-writable entries
#   --depth N     how deep --tree scans (default 4)
#
# Plain bash 3.2 compatible (stock macOS), no dependencies beyond a stock box.

READ_PATHS=()
WRITE_PATHS=()
TREES=()
DEPTH=4
TREE_SHOW=15
USE_COLOR=1

usage() { sed -n '2,22p' "$0" | sed 's/^# \{0,1\}//'; }

while [ $# -gt 0 ]; do
    case "$1" in
        --read)     [ $# -ge 2 ] || { echo "--read needs a path" >&2; exit 2; }; READ_PATHS+=("$2"); shift 2 ;;
        --write)    [ $# -ge 2 ] || { echo "--write needs a path" >&2; exit 2; }; WRITE_PATHS+=("$2"); shift 2 ;;
        --tree)     [ $# -ge 2 ] || { echo "--tree needs a path" >&2; exit 2; }; TREES+=("$2"); shift 2 ;;
        --depth)    [ $# -ge 2 ] || { echo "--depth needs a number" >&2; exit 2; }
                    case "$2" in ''|*[!0-9]*) echo "--depth needs a number" >&2; exit 2 ;; esac
                    DEPTH="$2"; shift 2 ;;
        --no-color) USE_COLOR=0; shift ;;
        -h|--help)  usage; exit 0 ;;
        *)          echo "unknown argument: $1 (try --help)" >&2; exit 2 ;;
    esac
done

if [ "$USE_COLOR" = 1 ] && [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
    C_HEAD=$'\033[36m'; C_SEC=$'\033[1m'; C_WARN=$'\033[33m'; C_OK=$'\033[32m'; C_DIM=$'\033[90m'; C_OFF=$'\033[0m'
else
    C_HEAD=''; C_SEC=''; C_WARN=''; C_OK=''; C_DIM=''; C_OFF=''
fi

problems=0
OS=$(uname -s)

warn()    { printf '%s  %-10s %s%s\n' "$C_WARN" "$1" "$2" "$C_OFF"; problems=$((problems + 1)); }
dim()     { printf '%s  %-10s %s%s\n' "$C_DIM" "$1" "$2" "$C_OFF"; }
ok()      { printf '%s  %s%s\n' "$C_OK" "$1" "$C_OFF"; }
section() { printf '%s== %s ==%s\n' "$C_SEC" "$1" "$C_OFF"; }

# --- probes: each prints one word ---

# A file is READABLE if one byte can be read (to /dev/null, never shown). A directory is LISTABLE if ls works.
probe_read() {
    p="$1"
    if [ ! -e "$p" ] && [ ! -L "$p" ]; then
        # -e is also false when a parent is not traversable, so report that as denied rather than absent.
        parent=$(dirname "$p")
        if [ -d "$parent" ] && [ ! -x "$parent" ]; then echo denied; else echo absent; fi
        return
    fi
    if [ -d "$p" ]; then
        if ls -A "$p" >/dev/null 2>&1; then echo LISTABLE; else echo denied; fi
    else
        if head -c 1 "$p" >/dev/null 2>&1; then echo READABLE; else echo denied; fi
    fi
}

probe_write() {
    d="$1"
    if [ ! -d "$d" ]; then
        if [ -e "$d" ]; then echo notadir; else echo absent; fi
        return
    fi
    f=$(mktemp "$d/.audit_XXXXXXXX" 2>/dev/null) || { echo protected; return; }
    if [ -n "$f" ] && [ -f "$f" ]; then
        rm -f "$f" 2>/dev/null
        echo WRITABLE
    else
        echo protected
    fi
}

# --- header ---
ME=$(id -un 2>/dev/null || echo "${USER:-unknown}")
MY_UID=$(id -u)
MY_HOME="${HOME:-}"
printf '%saudit-account-acls  for  %s (uid %s) on %s %s%s\n\n' "$C_HEAD" "$ME" "$MY_UID" "$(hostname 2>/dev/null)" \
    "$OS" "$C_OFF"

# --- groups ---
# Each of these is a path to root or to other users' data. On macOS, "admin" is the sudo group.
RISKY_GROUPS=" root sudo wheel admin docker lxd incus-admin libvirt libvirtd disk adm shadow kvm systemd-journal \
lpadmin _developer podman "
section "group memberships of note"
hit=0
if [ "$MY_UID" = 0 ]; then warn "ROOT" "uid 0: this account is root and can reach everything"; hit=1; fi
for g in $(id -Gn 2>/dev/null); do
    case "$RISKY_GROUPS" in
        *" $g "*) warn "PRIVILEGED" "$g"; hit=1 ;;
    esac
done
[ $hit = 0 ] && ok "none. standard, unprivileged account."
echo

# --- sudo and capabilities (the Unix stand-in for the ps1's dangerous privileges) ---
section "sudo and privileges"
hit=0
if command -v sudo >/dev/null 2>&1; then
    # -n never prompts: it fails at once if a password would be needed. stdin from /dev/null for belt and braces.
    if sudo -n true </dev/null >/dev/null 2>&1; then
        warn "NOPASSWD" "sudo works with no password: this account is effectively root"
        hit=1
    else
        # sudo -n -l lists rules only when that too needs no password. Show the NOPASSWD ones.
        rules=$(sudo -n -l </dev/null 2>/dev/null | grep 'NOPASSWD' | sed 's/^[[:space:]]*//')
        if [ -n "$rules" ]; then
            while IFS= read -r r; do warn "NOPASSWD" "$r"; done <<EOF
$rules
EOF
            hit=1
        fi
    fi
fi
if [ "$OS" = Linux ] && [ -r /proc/self/status ] && [ "$MY_UID" != 0 ]; then
    capeff=$(awk '/^CapEff:/ {print $2}' /proc/self/status)
    case "$capeff" in
        ''|0000000000000000) ;;
        *) warn "CAPS" "effective capabilities $capeff (decode with: capsh --decode=$capeff)"; hit=1 ;;
    esac
fi
# A writable docker socket is root-equivalent even without the docker group.
for s in /var/run/docker.sock /run/podman/podman.sock; do
    if [ -S "$s" ] && [ -w "$s" ]; then warn "SOCKET" "$s is writable (root-equivalent)"; hit=1; fi
done
[ $hit = 0 ] && ok "no passwordless sudo, no extra capabilities, no writable container socket."
echo

# --- other users' homes ---
HOMES=""
add_home() {
    h="$1"
    [ -n "$h" ] || return
    [ "$h" = "$MY_HOME" ] && return
    case "$h" in /|/var/empty|/nonexistent|/dev/null|/bin|/sbin|/usr/*|/var/*|/proc|/run/*|/srv/*) return ;; esac
    case "
$HOMES
" in *"
$h
"*) return ;; esac
    HOMES="$HOMES
$h"
}
if [ "$OS" = Darwin ]; then
    for h in /Users/*; do
        [ -d "$h" ] || continue
        case "$(basename "$h")" in Shared|Guest|.localized|"Deleted Users"|"$ME") continue ;; esac
        add_home "$h"
    done
    add_home /var/root
    if command -v dscl >/dev/null 2>&1; then
        while read -r name home; do
            case "$name" in _*|daemon|nobody|root|"$ME") continue ;; esac
            add_home "$home"
        done <<EOF
$(dscl . -list /Users NFSHomeDirectory 2>/dev/null)
EOF
    fi
else
    for h in /home/*; do
        [ -d "$h" ] || continue
        [ "$(basename "$h")" = "$ME" ] && continue
        add_home "$h"
    done
    add_home /root
    if command -v getent >/dev/null 2>&1; then
        while IFS=: read -r name _ uid _ _ home _; do
            [ "$name" = "$ME" ] && continue
            case "$uid" in ''|*[!0-9]*) continue ;; esac
            [ "$uid" -ge 1000 ] && [ "$uid" -lt 60000 ] && add_home "$home"
        done <<EOF
$(getent passwd 2>/dev/null)
EOF
    fi
fi

section "cross-account read (other users' homes + --read)"
while IFS= read -r p; do
    if [ -z "$p" ] || [ ! -d "$p" ]; then continue; fi
    r=$(probe_read "$p")
    if [ "$r" = LISTABLE ]; then warn "$r" "$p"; else dim "$r" "$p"; fi
done <<EOF
$HOMES
EOF
for p in "${READ_PATHS[@]}"; do
    r=$(probe_read "$p")
    case "$r" in READABLE|LISTABLE) warn "$r" "$p" ;; *) dim "$r" "$p" ;; esac
done
echo

# --- secrets in other users' homes ---
# Existence and readability only. Contents are read one byte at a time into /dev/null and never shown.
SECRET_FILES=".git-credentials .aws/credentials .aws/config .config/gh/hosts.yml .docker/config.json .kube/config \
.netrc .pgpass .npmrc .pypirc .config/gcloud/credentials.db .azure/accessTokens.json .vault-token"
SSH_KEYS="id_rsa id_ecdsa id_ed25519 id_dsa id_ecdsa_sk id_ed25519_sk"

section "other users' secrets (existence and readability only)"
hit=0
while IFS= read -r h; do
    if [ -z "$h" ] || [ ! -d "$h" ]; then continue; fi
    if [ ! -x "$h" ]; then continue; fi       # home not traversable: nothing under it is reachable
    # ~/.ssh: the directory, the well-known key names, and every file in it when it can be listed.
    if [ -e "$h/.ssh" ]; then
        r=$(probe_read "$h/.ssh")
        if [ "$r" = LISTABLE ]; then warn "$r" "$h/.ssh"; hit=1; fi
        checked=""
        if [ "$r" = LISTABLE ]; then
            for f in "$h"/.ssh/* "$h"/.ssh/.[!.]*; do
                [ -f "$f" ] || continue
                case "$f" in *.pub|*/known_hosts|*/known_hosts.old) continue ;; esac
                checked="$checked $f "
                r2=$(probe_read "$f")
                if [ "$r2" = READABLE ]; then warn "$r2" "$f"; hit=1; fi
            done
        fi
        for k in $SSH_KEYS; do
            f="$h/.ssh/$k"
            case "$checked" in *" $f "*) continue ;; esac
            r2=$(probe_read "$f")
            if [ "$r2" = READABLE ]; then warn "$r2" "$f"; hit=1; fi
        done
    fi
    for s in $SECRET_FILES; do
        f="$h/$s"
        r=$(probe_read "$f")
        case "$r" in
            READABLE) warn "$r" "$f"; hit=1 ;;
            denied)   [ -e "$f" ] && dim "exists" "$f (not readable)" ;;
        esac
    done
done <<EOF
$HOMES
EOF
[ $hit = 0 ] && ok "none readable."
echo

# --- writable system locations ---
if [ "$OS" = Darwin ]; then
    SYS_ARR=(/ /etc /private/etc /etc/paths.d /usr/local /usr/local/bin /usr/local/sbin /usr/local/lib
             /opt /opt/homebrew /opt/homebrew/bin /Applications /Library /Library/LaunchDaemons /Library/LaunchAgents
             /Library/StartupItems "/Library/Application Support" /private/var/root /Users/Shared)
else
    SYS_ARR=(/ /etc /etc/cron.d /etc/profile.d /etc/sudoers.d /etc/systemd/system /etc/ld.so.conf.d /bin /sbin
             /usr /usr/bin /usr/sbin /usr/lib /usr/local /usr/local/bin /usr/local/sbin /usr/local/lib /usr/share
             /opt /lib /var/lib /var/spool/cron /root /srv)
fi

section "write access to system locations (+ --write)"
for p in "${SYS_ARR[@]}"; do
    w=$(probe_write "$p")
    case "$w" in
        WRITABLE) warn "$w" "$p" ;;
        absent)   ;;                     # defaults that do not exist on this box are skipped quietly
        *)        dim "$w" "$p" ;;
    esac
done
for p in "${WRITE_PATHS[@]}"; do
    w=$(probe_write "$p")
    if [ "$w" = WRITABLE ]; then warn "$w" "$p"; else dim "$w" "$p"; fi
done
echo

# --- blanket grants on --tree ---
# The Unix version of "Everyone / Authenticated Users / Users can modify": world-writable entries, and entries
# group-writable by a group that every user is in (users on Linux, staff and everyone on macOS).
if [ "${#TREES[@]}" -gt 0 ]; then
    section "blanket write grants on --tree (depth $DEPTH)"
    if [ "$OS" = Darwin ]; then BROAD="staff everyone"; else BROAD="users"; fi
    for t in "${TREES[@]}"; do
        if [ ! -e "$t" ]; then dim "absent" "$t"; continue; fi
        grp_expr=""
        for g in $BROAD; do
            # Only add groups that exist, or find errors out.
            if [ "$OS" = Darwin ]; then
                dscl . -read "/Groups/$g" >/dev/null 2>&1 || continue
            else
                getent group "$g" >/dev/null 2>&1 || continue
            fi
            grp_expr="$grp_expr -o ( -perm -0020 -group $g )"
        done
        # shellcheck disable=SC2086  # grp_expr is meant to split into find arguments
        found=$(find "$t" -maxdepth "$DEPTH" ! -type l \( -perm -0002 $grp_expr \) 2>/dev/null)
        acl=""
        if [ "$OS" = Darwin ]; then
            # macOS ACL on any entry: "everyone allow write" is a blanket grant the mode bits do not show.
            # find -acl lists entries that carry an ACL; ls -lde is the only stock way to read it. Line 1 of
            # ls output is the entry itself (skipped so the path cannot match), the rest are ACEs like
            # " 0: group:everyone allow write". Each hit becomes "path<TAB>ace".
            while IFS= read -r e; do
                [ -n "$e" ] || continue
                # shellcheck disable=SC2012
                hit=$(ls -lde "$e" 2>/dev/null | sed 1d | grep -iE 'everyone.*allow.*(write|add_file|add_subdirectory|append|delete)' | head -n 1)
                [ -n "$hit" ] && acl="$acl$e"$'\t'"${hit#"${hit%%[! ]*}"}"$'\n'
            done <<EOF
$(find "$t" -maxdepth "$DEPTH" ! -type l -acl 2>/dev/null)
EOF
            acl=${acl%$'\n'}
        fi
        if [ -n "$found" ] || [ -n "$acl" ]; then
            warn "BLANKET" "$t"
            if [ -n "$acl" ]; then
                printf '%s\n' "$acl" | while IFS=$'\t' read -r e a; do
                    printf '%s             acl: %s  %s%s\n' "$C_WARN" "$a" "$e" "$C_OFF"
                done
            fi
            if [ -n "$found" ]; then
                n=$(printf '%s\n' "$found" | wc -l | tr -d ' ')
                printf '%s\n' "$found" | head -n "$TREE_SHOW" | while IFS= read -r e; do
                    if [ "$OS" = Darwin ]; then
                        info=$(stat -f '%Sp %Su:%Sg' "$e" 2>/dev/null)
                    else
                        info=$(stat -c '%A %U:%G' "$e" 2>/dev/null)
                    fi
                    printf '%s             %s  %s%s\n' "$C_WARN" "$info" "$e" "$C_OFF"
                done
                [ "$n" -gt "$TREE_SHOW" ] && printf '%s             ... and %s more%s\n' "$C_WARN" \
                    "$((n - TREE_SHOW))" "$C_OFF"
            fi
        else
            printf '%s  %-10s %s%s\n' "$C_OK" "scoped" "$t" "$C_OFF"
        fi
    done
    echo
fi

if [ "$problems" = 0 ]; then c="$C_OK"; else c="$C_WARN"; fi
printf '%ssummary: %s item(s) worth review.%s\n' "$c" "$problems" "$C_OFF"
exit 0
