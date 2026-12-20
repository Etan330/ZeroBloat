# ZeroBloat

> Turn sprawling AI agent rules and skills into one lean, lossless setup.

English | [简体中文](README.zh-CN.md)

ZeroBloat is a **deep Agent Skill** (`skills/zerobloat/`) paired with a single **zero-dependency, strictly read-only scanner** (`scripts/scan.mjs`). Install it into the coding agent you already use — no extra runtime, no separate LLM API keys, no background daemon rewriting your files.

## What It Does (Closed Loop)

| Step | Purpose |
|---|---|
| **Discover** | Orca-style 3-signal detection (`config` footprint + `PATH` CLI binary + macOS `.app` bundle) across **40+ AI agents & orchestrators**, separating universal (`~/.agents/skills`) from siloed directories and skipping protected system paths. |
| **Slim (`瘦身`)** | Flags exact duplicates, name collisions, legacy leftovers, namespace crowding, EN/CJK trigger overlaps, oversized files, invalid frontmatter, broken symlinks, dead local paths, and masked privacy alerts. Merges or trims with a mandatory **Lossless Gate** (`不打折扣核对单`), snapshots backups first, and quarantines instead of hard-deleting. |
| **Absorb (`吸收`)** | Evaluates new articles, URLs, or competing skills against your existing setup via a claim-by-claim delta table — reject, incrementally patch, supersede, or create new only when genuinely uncovered. |
| **Sync (`同魂`)** | Hosts one canonical vault (`~/.zerobloat/vault/`) in your **private GitHub repo**, runs a pre-push desensitization gate, and projects cleanly across detected agents (symlink-loop safe, backup before overwrite, instant rollback). |
| **Triggers** | 3-tier trigger model: natural intent, event-driven hygiene moments, and strictly **read-only** periodic checkups (`scan.mjs --check` for Antigravity `/automation`, macOS `launchd`, or `cron`). |

## Install

Using the [skills CLI](https://github.com/vercel-labs/skills) (once published to GitHub):

```bash
npx skills add <owner>/Zerobloat
```

Or copy `skills/zerobloat/` directly into your agent's skills directory (for example `~/.agents/skills/zerobloat` or `~/.claude/skills/zerobloat`).

## Standalone Read-Only Scanner

```bash
node skills/zerobloat/scripts/scan.mjs            # Human-readable report
node skills/zerobloat/scripts/scan.mjs --json     # Structured JSON for agents
node skills/zerobloat/scripts/scan.mjs --check    # Exit 0 healthy / 2 bloated
node skills/zerobloat/scripts/scan.mjs --help     # All flags
```

Requires Node.js ≥ 20. Zero npm dependencies. Strictly read-only.

## Safety Guarantees

- **Read-only by default**: discovery and scheduled checkups never modify files.
- **No capability loss**: every load-bearing rule and trigger must be accounted for before trimming or merging.
- **Reversible**: snapshots go to `~/.zerobloat/backups/`; retired items move to `~/.zerobloat/quarantine/` with a restore manifest.
- **Protected dirs untouched**: `.system`, `builtin/skills`, `.orca-skill-digests`, `.git`, and `node_modules` are always skipped.
- **Privacy gate**: pattern-based detection masks secrets, hardcoded home paths, and LAN IPs before any Git push (note: pattern checks do not replace full security auditing).

## Layout

```text
skills/zerobloat/
  SKILL.md                 # Thin trigger-first entry point (≤80 lines)
  scripts/scan.mjs         # Zero-dependency read-only full-machine scanner
  references/
    discover.md            # Orca-style full-machine agent map
    slim.md                # Lossless decluttering & quarantine workflow
    absorb.md              # Incremental-only ingestion gate
    sync.md                # Private GitHub vault & multi-agent projection
    triggers.md            # Intent, event & read-only scheduled checkups
```

## Credits & License

Multi-agent paths, workflows, and detection ideas draw inspiration from:
- [vercel-labs/skills](https://github.com/vercel-labs/skills) (MIT) — agent registry & universal `~/.agents/skills` conventions
- [dyoshikawa/rulesync](https://github.com/dyoshikawa/rulesync) (MIT) — cross-tool rule file locations
- [Trkzi-Omar/prune-skills](https://github.com/Trkzi-Omar/prune-skills) (MIT) — read-first quarantine lifecycle & advisory session-log usage hints
- [aka-luan/doc-cleanup](https://github.com/aka-luan/doc-cleanup) (MIT) — evidence-backed dead-path verification & load-bearing rule preservation
- [xigua-wang/skill-doctor](https://github.com/xigua-wang/skill-doctor) (MIT) — conflict & overlap diagnostics
- [Orca](https://github.com/stablyai/orca) — automatic installed-agent discovery UX

Licensed under [MIT](LICENSE).
