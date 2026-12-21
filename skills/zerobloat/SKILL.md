---
name: zerobloat
license: MIT
description: Use when the user wants to discover installed AI coding agents across their machine, audit or clean bloated/duplicate/conflicting agent rules and skills, absorb a new article or overlapping skill without adding bloat, sync a unified rules/skills vault across agents and machines via a private GitHub repo, or set up periodic read-only checkups (扫描本机所有 Agent / 清理臃肿规则和 Skill / 瘦身 / 吸收 / 同魂 / 同步到私有 GitHub / 定时巡检).
---

# ZeroBloat

Turn sprawling AI agent rules and skills into one lean, lossless setup — closed loop: `discover` → `slim` → `absorb` → `sync` → `triggers`.

## Hard Safety Invariants

1. **Read-only first.** Always run the scanner before proposing edits. Never change files during a discovery or scheduled checkup pass.
2. **Lossless (`不打折扣`).** Every load-bearing rule, trigger, invariant, and edge case must survive trimming or merging — prove it explicitly before writing.
3. **Quarantine, never hard-delete.** Snapshot targets to `~/.zerobloat/backups/` first; move retired items to `~/.zerobloat/quarantine/` with a restore manifest.
4. **Never touch protected dirs.** Skip `.system`, `builtin/skills`, `.orca-skill-digests`, `.git`, and `node_modules`.
5. **Confirm & desensitize.** Show the exact plan/diff and wait for explicit approval before modifying files or pushing to Git. Scan for secrets, absolute paths, and private terms before any push.

## Bundled Read-Only Scanner

Resolve `<skill-dir>` as the directory containing this `SKILL.md`:

```bash
node <skill-dir>/scripts/scan.mjs --json
```

Use `--no-project` for the machine alone, `--vault <dir>` to include a vault, or `--vault-only <dir>` for isolated pre-push checks. With `--check`, exit `0` means no blocking findings, `1` means error and `2` means review required. See `--help` for scope options.

## Mode Router

Load **only** the playbook matching the user's task:

| Mode | When | Playbook |
|---|---|---|
| **Discover** | First run, "what agents/skills/rules do I have?", full-machine map | [references/discover.md](references/discover.md) |
| **Slim (`瘦身`)** | Declutter, deduplicate, merge overlapping skills, trim oversized rules, fix dead paths | [references/slim.md](references/slim.md) |
| **Absorb (`吸收`)** | New article, URL, or competing skill(s) to evaluate and fold in incrementally | [references/absorb.md](references/absorb.md) |
| **Sync (`同魂`)** | Set up or sync a canonical vault across agents and machines via private GitHub | [references/sync.md](references/sync.md) |
| **Triggers** | Set up intent, event, or periodic read-only scheduled checkups | [references/triggers.md](references/triggers.md) |

## Evidence Rules

- Cite exact paths, line counts, hashes, and estimated tokens from `scan.mjs`.
- Treat zero session-log hits as an **advisory hint only** — never delete on log absence alone.
- Keep your own changes minimal: do not introduce extra wrappers, dependencies, or generic skills.
