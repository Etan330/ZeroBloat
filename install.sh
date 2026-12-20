#!/usr/bin/env bash
# ZeroBloat native installer (zero dependencies, symlink-loop-safe).
# Installs skills/zerobloat across detected AI agents and runs the read-only
# scanner immediately so you get a full-machine audit on first install.

set -euo pipefail

REPO_URL="${ZEROBLOAT_REPO_URL:-https://github.com/Etan330/ZeroBloat.git}"
TARGET_HOME="$HOME"
LOCAL_SOURCE=""
DRY_RUN=0
NO_SCAN=0
UNINSTALL=0

usage() {
  cat <<'EOF'
ZeroBloat installer

Usage:
  install.sh [options]

Options:
  --home <dir>     Target home directory (default: $HOME)
  --local <path>   Install from a local ZeroBloat checkout instead of cloning
  --dry-run        Print planned actions without changing any files
  --no-scan        Skip the post-install read-only scan
  --uninstall      Remove ZeroBloat symlinks and ~/.zerobloat/repo
                   (never touches ~/.zerobloat/backups, quarantine, or vault)
  -h, --help       Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --home)
      [[ $# -ge 2 ]] || { echo "Error: --home requires a directory" >&2; exit 1; }
      TARGET_HOME="$2"
      shift 2
      ;;
    --local)
      [[ $# -ge 2 ]] || { echo "Error: --local requires a path" >&2; exit 1; }
      LOCAL_SOURCE="$2"
      shift 2
      ;;
    --dry-run) DRY_RUN=1; shift ;;
    --no-scan) NO_SCAN=1; shift ;;
    --uninstall) UNINSTALL=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Error: unknown option '$1'" >&2; usage >&2; exit 1 ;;
  esac
done

TARGET_HOME="${TARGET_HOME%/}"
REPO_DIR="$TARGET_HOME/.zerobloat/repo"
HUB_SKILLS="$TARGET_HOME/.agents/skills"

# Resolve canonical real path of an existing directory or symlink without GNU realpath.
resolve_dir() {
  local d="$1"
  [[ -e "$d" || -L "$d" ]] || { echo ""; return 0; }
  if [[ -d "$d" ]]; then
    (cd -P "$d" 2>/dev/null && pwd -P) || echo ""
  else
    echo ""
  fi
}

is_same_dir() {
  local a b
  a="$(resolve_dir "$1")"
  b="$(resolve_dir "$2")"
  [[ -n "$a" && -n "$b" && "$a" == "$b" ]]
}

remove_zerobloat_link() {
  local link_path="$1"
  if [[ -L "$link_path" ]]; then
    local target
    target="$(readlink "$link_path")"
    if [[ "$target" == *"zerobloat"* || "$target" == *"ZeroBloat"* ]]; then
      if [[ "$DRY_RUN" -eq 1 ]]; then
        echo "[dry-run] rm $link_path"
      else
        rm -f "$link_path"
        echo "removed  $link_path"
      fi
    else
      echo "skip     $link_path (symlink points elsewhere: $target)"
    fi
  elif [[ -e "$link_path" ]]; then
    echo "skip     $link_path (not a symlink; leaving untouched)"
  fi
}

link_skill() {
  local skills_dir="$1"
  local label="$2"
  local source_skill="$3"
  local dest="$skills_dir/zerobloat"

  if [[ -L "$dest" ]]; then
    local cur
    cur="$(readlink "$dest")"
    if [[ "$cur" == "$source_skill" ]]; then
      echo "ok       $label ($dest)"
      return 0
    fi
    if [[ "$DRY_RUN" -eq 1 ]]; then
      echo "[dry-run] relink $dest -> $source_skill (was $cur)"
    else
      ln -sfn "$source_skill" "$dest"
      echo "updated  $label ($dest -> $source_skill)"
    fi
    return 0
  fi

  if [[ -e "$dest" ]]; then
    echo "skip     $label ($dest exists and is not a symlink)"
    return 0
  fi

  if [[ "$DRY_RUN" -eq 1 ]]; then
    echo "[dry-run] mkdir -p $skills_dir && ln -s $source_skill $dest"
  else
    mkdir -p "$skills_dir"
    ln -s "$source_skill" "$dest"
    echo "linked   $label ($dest -> $source_skill)"
  fi
}

# Siloed agent roots (label:marker_dir:skills_dir)
SILOED_AGENTS=(
  "Claude Code:$TARGET_HOME/.claude:$TARGET_HOME/.claude/skills"
  "Antigravity IDE:$TARGET_HOME/.gemini/config/skills:$TARGET_HOME/.gemini/config/skills"
  "Trae:$TARGET_HOME/.trae:$TARGET_HOME/.trae/skills"
  "Trae CN:$TARGET_HOME/.trae-cn:$TARGET_HOME/.trae-cn/skills"
  "OpenClaw:$TARGET_HOME/.openclaw:$TARGET_HOME/.openclaw/skills"
)

if [[ "$UNINSTALL" -eq 1 ]]; then
  echo "ZeroBloat uninstall (home: $TARGET_HOME)"
  remove_zerobloat_link "$HUB_SKILLS/zerobloat"
  for entry in "${SILOED_AGENTS[@]}"; do
    IFS=':' read -r _ _ skills_dir <<< "$entry"
    remove_zerobloat_link "$skills_dir/zerobloat"
  done
  if [[ -d "$REPO_DIR" ]]; then
    if [[ "$DRY_RUN" -eq 1 ]]; then
      echo "[dry-run] rm -rf $REPO_DIR"
    else
      rm -rf "$REPO_DIR"
      echo "removed  $REPO_DIR"
    fi
  fi
  echo "Done. Backups, quarantine, and vault under $TARGET_HOME/.zerobloat/ were kept untouched."
  exit 0
fi

# 1. Obtain ZeroBloat source
if [[ -n "$LOCAL_SOURCE" ]]; then
  SOURCE_ROOT="$(cd -P "$LOCAL_SOURCE" && pwd -P)"
  [[ -f "$SOURCE_ROOT/skills/zerobloat/SKILL.md" ]] || {
    echo "Error: $SOURCE_ROOT/skills/zerobloat/SKILL.md not found" >&2
    exit 1
  }
else
  SOURCE_ROOT="$REPO_DIR"
  if ! command -v git >/dev/null 2>&1; then
    echo "Error: git is required to install ZeroBloat from GitHub." >&2
    exit 1
  fi
  if [[ -d "$REPO_DIR/.git" ]]; then
    if [[ "$DRY_RUN" -eq 1 ]]; then
      echo "[dry-run] git -C $REPO_DIR pull --ff-only"
    else
      git -C "$REPO_DIR" pull --ff-only --quiet
      echo "updated  $REPO_DIR"
    fi
  else
    if [[ "$DRY_RUN" -eq 1 ]]; then
      echo "[dry-run] mkdir -p $(dirname "$REPO_DIR") && git clone --depth 1 $REPO_URL $REPO_DIR"
    else
      mkdir -p "$(dirname "$REPO_DIR")"
      git clone --depth 1 "$REPO_URL" "$REPO_DIR" --quiet
      echo "cloned   $REPO_DIR"
    fi
  fi
fi

SOURCE_SKILL="$SOURCE_ROOT/skills/zerobloat"
SCAN_SCRIPT="$SOURCE_SKILL/scripts/scan.mjs"

# 2. Link universal hub (~/.agents/skills/zerobloat) — feeds Codex, Cursor, Windsurf, OpenCode, Gemini CLI, Copilot, etc.
link_skill "$HUB_SKILLS" "Shared Hub (universal)" "$SOURCE_SKILL"

# 3. Link detected siloed agents (symlink-loop-safe: skip if skills_dir already resolves to hub or source)
for entry in "${SILOED_AGENTS[@]}"; do
  IFS=':' read -r label marker_dir skills_dir <<< "$entry"
  [[ -e "$marker_dir" ]] || continue
  if [[ -d "$HUB_SKILLS" ]] && is_same_dir "$skills_dir" "$HUB_SKILLS"; then
    echo "skip     $label (already shares ~/.agents/skills)"
    continue
  fi
  if [[ -d "$SOURCE_SKILL" ]] && is_same_dir "$skills_dir" "$(dirname "$SOURCE_SKILL")"; then
    echo "skip     $label (already points to source skills dir)"
    continue
  fi
  link_skill "$skills_dir" "$label" "$SOURCE_SKILL"
done

# 4. Run instant read-only audit on install (Orca-style onboarding)
if [[ "$DRY_RUN" -eq 0 && "$NO_SCAN" -eq 0 && -f "$SCAN_SCRIPT" ]]; then
  if command -v node >/dev/null 2>&1; then
    NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
    if [[ "$NODE_MAJOR" -ge 20 ]]; then
      echo ""
      node "$SCAN_SCRIPT" --home "$TARGET_HOME" --no-project || true
    else
      echo ""
      echo "Note: Node.js >= 20 is recommended for scan.mjs (found v$(node -v))."
    fi
  else
    echo ""
    echo "Note: Node.js not found — skill installed, skipping automatic read-only scan."
  fi
fi

echo ""
echo "ZeroBloat installed. Ask any linked agent: \"scan my AI agents\" or \"扫描本机所有 Agent\"."
