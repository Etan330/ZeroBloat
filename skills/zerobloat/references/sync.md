# Sync (`同魂`): Private GitHub Vault & Multi-Agent Projection

Goal: maintain **one lean canonical source of truth** hosted in the user's **private GitHub repository**, sanitized before every push, and projected safely into every detected agent on every machine — with backup and instant rollback.

## 1. Canonical Vault Layout (`~/.zerobloat/vault/`)

```text
~/.zerobloat/vault/
  vault.json              # enabledAgents, mode ("symlink" | "copy"), blockedTerms[]
  rules/
    global.md             # shared cross-agent, cross-machine rules
    local.private.md      # gitignored! work/machine-only rules (never pushed)
  skills/
    <skill-name>/         # canonical skill folders (symlinked/copied to agents)
  .gitignore              # ignores local.private.md, .DS_Store, *.log, .env*
  README.md               # brief human reminder + restore steps
```

## 2. Initialize Vault & Private GitHub Repo (Explicit Consent Only)

1. Run `node <skill-dir>/scripts/scan.mjs --json` to discover installed agents on this machine.
2. Propose the Vault layout and initial `vault.json` (listing detected agents, default `mode: "symlink"`, and asking for any company/project `blockedTerms` such as internal codenames, hostnames, or repo prefixes).
3. Wait for approval, then create `~/.zerobloat/vault/`, initialize Git (`git init -b main`), and create `.gitignore` (must ignore `rules/local.private.md`, `.DS_Store`, `*.log`, `.env*`).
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

1. Run privacy scan on the vault:
   ```bash
   node <skill-dir>/scripts/scan.mjs --vault ~/.zerobloat/vault --no-project --check --json
   ```
   (Reads `vault.json` `blockedTerms` automatically and skips gitignored `rules/local.private.md`; exits `2` on any high-severity finding, always masking matched values so raw secrets are never echoed.)
2. **Hard stop on any high-severity hit** (API keys, tokens, private keys, hardcoded `/Users/...` or `/home/...` paths, or `blockedTerms`). Replace with generic placeholders (`~`, `$ENV_VAR`, `<repo-root>`) or move machine-specific content into `rules/local.private.md`.
3. Review medium hits (LAN IPs, emails) with the user.
4. Show `git status` and `git diff --staged` (redacting any secrets if found) and ask for explicit approval before `git commit` and `git push`.

> Disclaimer: Pattern checks catch common plaintext leaks only — they do not replace full security auditing or secret scanning.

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
  2. Run `node <skill-dir>/scripts/scan.mjs --json` to detect which agents exist on this machine.
  3. Follow Section 5 (dry-run → confirm → backup existing local configs → project).
- **Routine pull**: `git -C ~/.zerobloat/vault pull --ff-only` (if diverged, stop and show the diff rather than force-pulling).
- **Routine push** (e.g. after `slim` or `absorb`): always pass Section 4 Desensitization Gate first.
- **Rollback**: restore affected paths from `~/.zerobloat/backups/<timestamp>/` using `manifest.json`, preserving symlinks.
