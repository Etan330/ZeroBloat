#!/usr/bin/env bash
# ZeroBloat installer. Compatible with macOS Bash 3.2.
set -euo pipefail
unset CDPATH

REPO_URL="${ZEROBLOAT_REPO_URL:-https://github.com/Etan330/ZeroBloat.git}"
TARGET_HOME="${HOME:-}"
EXPLICIT_HOME=0
LOCAL_SOURCE=""
DRY_RUN=0
NO_SCAN=0
UNINSTALL=0

usage() {
  cat <<'EOF'
ZeroBloat installer

Usage: bash install.sh [options]

  --home <dir>     Select a home directory and isolate the audit
  --local <path>   Use a trusted local checkout (also specify for uninstall)
  --dry-run        Print planned actions without changing any files
  --no-scan        Skip the post-install read-only scan
  --uninstall      Quarantine matching links only, keeping the checkout
  -h, --help       Show this help message
EOF
}

fail() { echo "Error: $*" >&2; exit 1; }

while [[ $# -gt 0 ]]; do
  case "$1" in
    --home|--local)
      [[ -n "${2:-}" && "$2" != --* ]] || fail "$1 requires a directory"
      if [[ "$1" == --home ]]; then
        TARGET_HOME="$2"
        EXPLICIT_HOME=1
      else
        LOCAL_SOURCE="$2"
      fi
      shift 2 ;;
    --dry-run) DRY_RUN=1; shift ;;
    --no-scan) NO_SCAN=1; shift ;;
    --uninstall) UNINSTALL=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) fail "unknown option '$1'" ;;
  esac
done

# Resolve existing ancestors without relying on GNU realpath or writing on preview.
resolve_dir() {
  local dir="$1" suffix=""
  [[ -n "$dir" ]] || return 1
  [[ "$dir" == /* ]] || dir="$PWD/$dir"
  while [[ ! -e "$dir" && ! -L "$dir" ]]; do
    case "${dir##*/}" in
      ""|.) ;;
      ..) return 1 ;;
      *) suffix="/${dir##*/}$suffix" ;;
    esac
    dir="${dir%/*}"
    [[ -n "$dir" ]] || dir=/
  done
  dir="$(cd -P -- "$dir" && pwd -P)" || return 1
  printf '%s\n' "${dir%/}$suffix"
}

TARGET_HOME="$(resolve_dir "$TARGET_HOME")" || fail "invalid home directory"
[[ -n "$TARGET_HOME" && ! "$TARGET_HOME" -ef / ]] || fail "refusing to use the filesystem root"
STATE="$TARGET_HOME/.zerobloat"
REPO="$STATE/repo"
HUB="$TARGET_HOME/.agents/skills"
SOURCE="$REPO"
if [[ -n "$LOCAL_SOURCE" ]]; then
  SOURCE="$(resolve_dir "$LOCAL_SOURCE")" || fail "cannot resolve local checkout"
  [[ -n "$SOURCE" && ! "$SOURCE" -ef / ]] || fail "invalid local checkout"
fi
SKILL="$SOURCE/skills/zerobloat"
SCAN="$SKILL/scripts/scan.mjs"

# Check the closest existing parent before creating any directory through a link.
safe_parent() {
  local dir="$1"
  dir="$(resolve_dir "$dir")" || return 1
  [[ "$dir" == "$TARGET_HOME/"* ]] || return 1
  case "$dir/" in
    "$STATE/"*|"$SKILL/"*|*/.git/*|*/.system/*|*/node_modules/*|*/builtin/skills/*|*/.orca-skill-digests/*) return 1 ;;
  esac
  return 0
}

# Restrict updates to a clean checkout of the requested main branch.
repo_git() {
  GIT_OPTIONAL_LOCKS=0 GIT_NO_REPLACE_OBJECTS=1 git -c core.fsmonitor=false -c core.hooksPath=/dev/null -C "$REPO" "$@"
}

prepare_checkout() {
  local before after changes
  command -v git >/dev/null 2>&1 || fail "git is required to install from GitHub"
  [[ ! -L "$STATE" ]] || fail "unsafe installer directory"
  if [[ -e "$REPO" || -L "$REPO" ]]; then
    [[ ! -L "$REPO" && -d "$REPO/.git" && ! -L "$REPO/.git" ]] ||
      fail "keeping unrecognized checkout at $REPO"
    [[ "$(repo_git remote get-url origin)" == "$REPO_URL" ]] ||
      fail "origin does not match the requested repository"
    [[ "$(repo_git symbolic-ref --quiet --short HEAD)" == main ]] ||
      fail "the installer checkout must be on main"
    changes="$(repo_git status --porcelain --untracked-files=all)"
    [[ -z "$changes" ]] || fail "keeping local changes in $REPO"
    if (( DRY_RUN )); then
      echo "[dry-run] update $REPO from origin/main (fast-forward only)"
      return
    fi
    before="$(repo_git rev-parse HEAD)"
    repo_git fetch --quiet --no-recurse-submodules origin refs/heads/main
    repo_git merge-base --is-ancestor "$before" FETCH_HEAD ||
      fail "keeping local commits in $REPO (cannot fast-forward)"
    after="$(repo_git rev-parse FETCH_HEAD)"
    if [[ "$before" != "$after" ]]; then
      repo_git update-ref "refs/zerobloat/backups/$before" "$before"
      repo_git merge --quiet --ff-only --no-overwrite-ignore FETCH_HEAD
      printf 'Undo update: [[ $(git -C %q rev-parse HEAD) == %q ]] && git -C %q reset --keep %q\n' \
        "$REPO" "$after" "$REPO" "$before"
    fi
  elif (( DRY_RUN )); then
    echo "[dry-run] clone main into $REPO"
  else
    mkdir -p "$STATE"
    git clone --quiet --depth 1 --branch main -- "$REPO_URL" "$REPO"
    echo "cloned   $REPO"
  fi
}

if (( ! UNINSTALL )); then
  if [[ -z "$LOCAL_SOURCE" ]]; then prepare_checkout; fi
  if (( ! DRY_RUN )) || [[ -n "$LOCAL_SOURCE" || -d "$REPO" ]]; then
    [[ -f "$SKILL/SKILL.md" ]] || fail "missing $SKILL/SKILL.md"
    if [[ -z "$LOCAL_SOURCE" ]]; then
      # A clean status can hide an ignored or assume-unchanged scanner.
      for file in skills/zerobloat/{SKILL.md,scripts/scan.mjs}; do
        [[ -f "$REPO/$file" && ! -L "$REPO/$file" ]] || fail "missing file $file"
        expected="$(repo_git rev-parse --verify "HEAD:$file")"
        [[ "$(repo_git hash-object --no-filters "$REPO/$file")" == "$expected" ]] ||
          fail "checkout differs from HEAD at $file"
      done
    fi
  fi
fi

QUARANTINE=""
LINKS=0
quarantine_link() {
  local dest="$1" backup
  if (( DRY_RUN )); then
    echo "[dry-run] quarantine $dest"
    return
  fi
  if [[ -z "$QUARANTINE" ]]; then
    [[ ! -L "$STATE" && ! -L "$STATE/quarantine" ]] || fail "unsafe quarantine directory"
    mkdir -p "$STATE/quarantine"
    QUARANTINE="$(mktemp -d "$STATE/quarantine/uninstall.XXXXXXXX")"
  fi
  backup="$QUARANTINE/${dest#"$TARGET_HOME/"}"
  mkdir -p "${backup%/*}"
  mv "$dest" "$backup"
  printf 'Undo: [[ ! -e %q && ! -L %q ]] && mv %q %q\n' "$dest" "$dest" "$backup" "$dest"
}

manage_link() {
  local dir="$1" dest="$1/zerobloat"
  if [[ "$dir" != "$HUB" && "$dir" -ef "$HUB" ]]; then
    echo "skip     $dir (already shares the hub)"
    return
  fi
  if ! safe_parent "$dir" || [[ "$dir" -ef "$SKILL" ]]; then
    echo "skip     $dir (unsafe directory)"
    return
  fi
  if [[ -L "$dest" && "$(readlink "$dest")" == "$SKILL" ]]; then
    if (( UNINSTALL )); then
      quarantine_link "$dest"
    else
      echo "ok       $dest"
    fi
  elif [[ -e "$dest" || -L "$dest" ]]; then
    echo "skip     $dest (existing file or custom link)"
    return
  elif (( UNINSTALL )); then
    return
  elif (( DRY_RUN )); then
    echo "[dry-run] link $dest -> $SKILL"
  else
    mkdir -p "$dir"
    ln -s "$SKILL" "$dest"
    printf 'linked   %s\nUndo: [[ $(readlink %q) == %q ]] && unlink %q\n' "$dest" "$dest" "$SKILL" "$dest"
  fi
  LINKS=$((LINKS + 1))
}

manage_link "$HUB"
for marker in .claude .trae .trae-cn .openclaw; do
  if [[ -d "$TARGET_HOME/$marker" ]]; then manage_link "$TARGET_HOME/$marker/skills"; fi
done
if [[ -d "$TARGET_HOME/.gemini/config/skills" ]]; then manage_link "$TARGET_HOME/.gemini/config/skills"; fi

if (( UNINSTALL )); then
  echo "Matching links: $LINKS. Checkout and user files retained."
  exit 0
fi
(( LINKS > 0 )) || fail "no links available for this checkout"
if (( DRY_RUN )); then
  echo "[dry-run] No files changed."
  exit 0
fi

echo 'ZeroBloat installed. Ask a linked agent to "scan my AI agents" or "扫描本机所有 Agent".'
if (( ! NO_SCAN )); then
  if ! command -v node >/dev/null 2>&1 || ! node -e "process.exit(Number(process.versions.node.split('.')[0]) < 20 ? 1 : 0)"; then
    echo "Skipping audit. Node.js 20 or newer is required." >&2
  else
    args=(--no-project)
    if (( EXPLICIT_HOME )); then args+=(--home "$TARGET_HOME"); fi
    node "$SCAN" "${args[@]}" || fail "installed, but the read-only audit failed"
  fi
fi
