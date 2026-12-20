# Sync (`同魂`): Private GitHub Vault & Multi-Agent Projection

Goal: maintain **one lean canonical source of truth** hosted in the user's **private GitHub repository**, sanitized before every push, and projected safely into every detected agent on every machine — with backup and instant rollback.

## 1. Canonical Vault Layout (`~/.zerobloat/vault/`)

```text
~/.zerobloat/vault/
  vault.json              # local enabledAgents, mode and optional blockedTerms[]
  vault.example.json      # shareable settings template with an empty blocklist
  rules/
    global.md             # shared cross-agent, cross-machine rules
    local.private.md      # gitignored! work/machine-only rules (never pushed)
  skills/
    <skill-name>/         # canonical skill folders (symlinked/copied to agents)
  .gitignore              # ignores vault.json, rules/local.private.md, .DS_Store, *.log, .env*
  README.md               # brief human reminder + restore steps
```

## 2. Initialize Vault & Private GitHub Repo (Explicit Consent Only)

1. Run `node <skill-dir>/scripts/scan.mjs --json` to discover installed agents on this machine.
2. Propose the Vault layout and initial `vault.json` (listing detected agents, default `mode: "symlink"`, and asking for any company/project `blockedTerms` such as internal codenames, hostnames, or repo prefixes).
3. Wait for approval, then create `~/.zerobloat/vault/`, initialize Git (`git init -b main`), and create `.gitignore` (must ignore `vault.json`, `rules/local.private.md`, `.DS_Store`, `*.log`, `.env*`).
   Keep private blocklists local. Commit only a sanitized `vault.example.json` containing `"blockedTerms": []`. For existing vaults, check whether either private file is already tracked and resolve that with the user before syncing. Adding a file to `.gitignore` does not untrack it.
4. When the user wants GitHub hosting (verify `gh auth status` first):
   - Always create a **private** repo explicitly after user approval:
     ```bash
     gh repo create zerobloat-vault --private --source ~/.zerobloat/vault --remote origin
     ```
   - Do **not** pass `--push` until the Desensitization Gate in Section 4 passes and the user approves the staged diff.

## 3. Import Cleaned Setup into Vault (Dry-Run First)

1. Start from the deduplicated `skills` and `rules` reported by `scan.mjs --json` (ideally right after running `slim.md`).
2. Exclude protected/system items (`.system`, `builtin/skills`, `.orca-skill-digests`) and machine-only work notes (route those to gitignored `rules/local.private.md`).
3. Show the exact import plan (source → vault destination) and wait for confirmation before copying into `~/.zerobloat/vault/`.

## 4. Mandatory Pre-Push Desensitization Gate

Before **every** `git commit` / `git push` from `~/.zerobloat/vault/`:

1. Confirm this is the intended private remote. From the vault root, inspect `git status --short` and run `git ls-files -- vault.json rules/local.private.md`. Stop if either local file is tracked. Confirm the intended local blocklist is present before relying on it.
2. Run the isolated working-tree check.
   ```bash
   node <skill-dir>/scripts/scan.mjs --vault-only ~/.zerobloat/vault --check --json
   ```
   This checks text in the vault, including hidden files and scripts. It inspects symlink target strings without following links. Protected directories, files containing NUL bytes and `rules/local.private.md` are excluded. The optional `vault.json` blocklist is excluded from matching itself.
3. **Stop on errors (exit 1) or blocking findings (exit 2).** Review `checkReasons`. Resolve high-severity matches such as keys, hardcoded home paths or blocked terms. Use environment variables, placeholders or machine-local rules. Review medium-severity matches with the user, even on exit 0.
4. Inspect the actual staged diff before committing and the full outgoing commit range before pushing. The scan only covers the working tree. Check for staged content that differs from disk, earlier commits, and excluded or binary files. Never print secrets. Show a redacted summary and obtain explicit approval for the commit and push.

Pattern checks can miss private data. Reports retain local file paths. Keep them local unless reviewed and redacted.

## 5. Symlink-Loop-Safe Multi-Agent Projection

Projection is driven by `detectedAgents` from `scan.mjs --json` — **dry-run first, confirm, backup, then apply**:

1. **Snapshot first**: back up every target file or directory that will be touched into `~/.zerobloat/backups/<YYYYMMDD-HHMMSS>/` (preserving symlinks) with a `manifest.json`.
2. **Project universal hub first**:
   - Link or copy `~/.zerobloat/vault/skills/<name>` into `~/.agents/skills/<name>`.
   - This single step feeds **all** detected `universalSkills: true` agents (Codex, Cursor, Windsurf, OpenCode, Gemini CLI, GitHub Copilot, Antigravity CLI, etc.) — never write duplicate copies into their legacy dirs.
3. **Project siloed agents only** (`universalSkills: false` and detected on this machine, e.g. Claude Code `~/.claude/skills`, Antigravity IDE `~/.gemini/config/skills`, Trae `~/.trae/skills`, Trae CN `~/.trae-cn/skills`, OpenClaw `~/.openclaw/skills`, Continue, CodeBuddy, Lingma, Hermes Agent):
   - Resolve `realpath` of both source and destination parent directory **before** creating any link.
   - **Skip** if destination's `realpath` already equals `~/.zerobloat/vault/skills` or `~/.agents/skills` (mark `already_shared` — prevents symlink loops and self-overwrites).
   - Otherwise create symlink (`ln -s`) or copy according to `vault.json` `mode`.
4. **Project global rules**:
   - Map `~/.zerobloat/vault/rules/global.md` to each detected agent's global rule target:
     - Shared: `~/.agents/AGENTS.md`
     - Claude Code: `~/.claude/CLAUDE.md`
     - Codex: `~/.codex/AGENTS.md`
     - Antigravity / Gemini: `~/.gemini/GEMINI.md`
     - Cursor: `~/.cursor/rules/zerobloat-global.mdc`
     - Windsurf: `~/.codeium/windsurf/memories/global_rules.md`
     - OpenCode: `$XDG_CONFIG_HOME/opencode/AGENTS.md`
     - OpenClaw: `~/.openclaw/AGENTS.md`
   - Never silently overwrite custom user content — diff first; if `rules/local.private.md` exists, remind the user to reference it locally without committing it.
5. **Verify**: re-run `node <skill-dir>/scripts/scan.mjs --json` to confirm `brokenSymlinks === 0`, `exactDuplicates === 0`, and `nameCollisions === 0`. Print the exact backup path and rollback instructions.

## 6. Second-Machine Bootstrap & Ongoing Sync

- **New machine**:
  1. `git clone <private-repo-url> ~/.zerobloat/vault`
  2. After approval, create the ignored local `vault.json` from the shared example and configure this machine’s blocklist. Run `node <skill-dir>/scripts/scan.mjs --json` to detect the agents.
  3. Follow Section 5 (dry-run → confirm → backup existing local configs → project).
- **Routine pull**: `git -C ~/.zerobloat/vault pull --ff-only` (if diverged, stop and show the diff rather than force-pulling).
- **Routine push** (e.g. after `slim` or `absorb`): always pass Section 4 Desensitization Gate first.
- **Rollback**: restore affected paths from `~/.zerobloat/backups/<timestamp>/` using `manifest.json`, preserving symlinks.
