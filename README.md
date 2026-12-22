<div align="center">

# ZeroBloat

**Your AI agents aren't getting dumber. They're drowning in stale, colliding rules.**

An **Agent Skill** + zero-dependency, read-only scanner for **Claude Code, Codex, Cursor, Antigravity & 40+ AI coding tools** — discover, slim losslessly, absorb incrementally, and sync via a private GitHub vault.

[![CI](https://github.com/Etan330/ZeroBloat/actions/workflows/test.yml/badge.svg)](https://github.com/Etan330/ZeroBloat/actions/workflows/test.yml)
[![Release](https://img.shields.io/badge/release-v0.2.2-2563eb.svg?style=flat-square)](https://github.com/Etan330/ZeroBloat/releases/tag/v0.2.2)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-45%20lines-7c3aed.svg?style=flat-square)](skills/zerobloat/SKILL.md)
[![Agents Detected](https://img.shields.io/badge/Agents-40%2B-0f172a.svg?style=flat-square)](#orca-inspired-discovery-40-tools)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-16a34a.svg?style=flat-square)](#repository-layout)
[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg?style=flat-square)](LICENSE)

**English** · [简体中文](README.zh-CN.md)

</div>

<p align="center">
  <img src="assets/banner.jpg" alt="ZeroBloat — Agent Skill &amp; Read-Only Scanner for 40+ AI Agents" width="100%">
</p>

```text
ZeroBloat · Full-Machine Agent Audit
────────────────────────────────────────────────────────
Home       /Users/you
Tokens     [████████████████████] 10,269 / 4,000 est. (257%)
Inventory  54 unique skills · 5 rules · 8 protected skipped
           rules=5,206  skillIndex=5,063  logs=52 files/30d

Detected Agents (14)
  Agent                   Signals         Mode       Active  Legacy  Rules
  Shared Hub (~/.agents)  config          universal      54       0      3
  Claude Code             config+cli+app  siloed         54       0      0
  Codex                   config+cli      universal      54       0      1
  Antigravity             config+app      siloed          3       0      1
  Antigravity CLI         config          universal      54       3      0
  Gemini CLI              config          universal      54       0      0
  Cursor                  config          universal      54       0      0
  Trae                    config          siloed          0       0      0
  Trae CN                 config+app      siloed          0       0      0
  OpenCode                config          universal      54       0      0
  OpenClaw                config          siloed          0       0      0
  GitHub Copilot          config          universal      54       0      0
  CodeBuddy               config          siloed          0       0      0
  Orca (Orchestrator)     config+app      universal       0       0      0

Diagnostics
    0  Exact duplicates
    0  Name collisions
    0  Legacy leftovers
    1  Namespace crowding
         · 15 links -> ~/.agents/skills/content-suite/skills
    2  Description overlaps
         · subagent-driven-development <-> using-git-worktrees (0.182)
         · receiving-code-review <-> test-driven-development (0.174)
   48  Oversized files/desc
         · academic-research-suite (skill: 595 > 150)
         · academic-research-suite (description: 911 > 500)
         · agent-browser (skill: 539 > 150)
    0  Frontmatter issues
   52  Broken symlinks
         · work-approval -> ../../.agents/skills/work-approval
         · work-apps -> ../../.agents/skills/work-apps
         · work-attendance -> ../../.agents/skills/work-attendance
    0  Dead local paths
   27  Privacy alerts (high=27)
         · [high] Hardcoded user home path (/Us***u/) @ ~/.agents/skills/frontend-slides/SKILL.md:400
         · [high] Hardcoded user home path (/Us***u/) @ ~/.agents/memory.md:22

────────────────────────────────────────────────────────
Status: BLOATED  brokenSymlinks=52 · namespaceCrowding=1 · oversized=48 · highPrivacyAlerts=27 · alwaysOnTokens=10269>4000
Next:   Review high-severity privacy alerts before sharing or pushing.
Note:   Read-only scan. Session-log usage hints are advisory only.
```

> *Real anonymized output from running `scan.mjs --no-project` on a multi-agent macOS workstation (username and private link names scrubbed) — 0 LLM tokens used, 0 files touched. Reports redact sensitive matches across names, descriptions, paths, and diagnostics.*

---

## Why ZeroBloat?

Every week you install another skill, paste another `CLAUDE.md` rule, or try another coding agent. Three things quietly break:

1. **Always-on token tax.** Global rules and every skill's name/description eat context before you even type a prompt.
2. **Siloed drift & collisions.** Some agents read `~/.agents/skills`, others keep their own folders, legacy copies linger, and conflicting instructions fight each other.
3. **One-way bloat.** Bookmarking a good article or repo usually means dropping in another file. Nothing folds net-new value in and retires the overlap.

ZeroBloat runs **inside the coding agent you already use** — no separate runtime, no extra API keys, no background daemon mutating your files.

---

## The Closed Loop

```mermaid
flowchart LR
    D["1. Discover<br/>40+ tools, 3 signals"] --> S["2. Slim<br/>Lossless + quarantine"]
    S --> A["3. Absorb<br/>Net-new delta only"]
    A --> Y["4. Sync<br/>Private GitHub vault"]
    Y --> T["5. Triggers<br/>Read-only checkups"]
    T -. "drift detected" .-> D
```

| Stage | What happens | Playbook |
|---|---|---|
| **Discover** | Maps every installed agent (`config` + `PATH` CLI + macOS `.app`), separates universal (`~/.agents/skills`) from siloed dirs, and prints the bloat scorecard. | [discover.md](skills/zerobloat/references/discover.md) |
| **Slim (`瘦身`)** | Resolves duplicates, collisions, legacy leftovers, crowded packs, EN/CJK overlaps, dead paths, and oversized rules behind a mandatory **Lossless Gate** (`不打折扣核对单`). Snapshots first; quarantines instead of hard-deleting. | [slim.md](skills/zerobloat/references/slim.md) |
| **Absorb (`吸收`)** | Strips fluff from new articles or competing skills, builds a claim-by-claim delta table against what you already have, and picks the smallest move: **Reject**, **Patch**, **Supersede**, or **Create New**. | [absorb.md](skills/zerobloat/references/absorb.md) |
| **Sync (`同魂`)** | Hosts one canonical vault (`~/.zerobloat/vault/`) in your **private GitHub repo**, gates every push with `--vault-only` desensitization, and projects across detected agents (symlink-loop safe, backup before overwrite). | [sync.md](skills/zerobloat/references/sync.md) |
| **Triggers** | Natural intent phrases, event-driven hygiene moments, and strictly **read-only** scheduled checkups (`scan.mjs --check` for Antigravity `/automation`, macOS `launchd`, or `cron`). | [triggers.md](skills/zerobloat/references/triggers.md) |

---

## Quick Start

### Option 1 — Instant Read-Only Scan *(Zero Install)*

Clone a pinned release tag and run the read-only scanner — creates zero links, touches zero config files *(Node.js 20+)*:

```bash
git clone --depth 1 --branch v0.2.2 https://github.com/Etan330/ZeroBloat.git
node ZeroBloat/skills/zerobloat/scripts/scan.mjs --no-project
```

### Option 2 — Pinned, Reviewable Install (`install.sh`)

Clone release tag `v0.2.2` locally, inspect `install.sh` before executing, preview with `--dry-run`, then install *(macOS Bash 3.2+ and Linux — no `curl | bash`)*:

```bash
git clone --depth 1 --branch v0.2.2 https://github.com/Etan330/ZeroBloat.git ~/.zerobloat/repo
cd ~/.zerobloat/repo
less install.sh                               # Review the script before running
bash install.sh --local . --dry-run           # Preview planned symlinks
bash install.sh --local .                     # Install links & run read-only audit
```

- Links `skills/zerobloat` into `~/.agents/skills` plus detected standalone dirs (Claude Code, Antigravity IDE, Trae, Trae CN, OpenClaw) — skipping dirs that already share the hub, and preserving existing files or custom links.
- Runs the read-only audit right after install *(skip with `--no-scan`)*.
- To upgrade later, check out the next release tag (or review `git diff` between tags) and re-run `bash install.sh --local .`.

**Reversible uninstall** *(moves matching links into `~/.zerobloat/quarantine/`, keeps `~/.zerobloat/repo` and all user files, prints undo commands)*:

```bash
bash ~/.zerobloat/repo/install.sh --local ~/.zerobloat/repo --uninstall --dry-run
bash ~/.zerobloat/repo/install.sh --local ~/.zerobloat/repo --uninstall
```

### Option 3 — Tell Your AI Agent

Paste this into Claude Code, Codex, Antigravity, Cursor, or any coding agent:

```text
Clone release tag v0.2.2 of https://github.com/Etan330/ZeroBloat into ~/.zerobloat/repo.
Summarize install.sh for my review, preview `bash install.sh --local . --dry-run`, and
wait for my approval before installing. Then run a read-only ZeroBloat scan and show me
the three highest-leverage issues to fix.
```

<details>
<summary><b>Option 4 — Plugin install, Skills CLI, or isolated vault check</b></summary>

**Plugin install** *(standard [`.claude-plugin/plugin.json`](.claude-plugin/plugin.json) manifest)*:

```bash
agy plugin install https://github.com/Etan330/ZeroBloat
```

**Optional `skills.sh` CLI install**:

```bash
npx skills add Etan330/ZeroBloat
```

**Isolated vault pre-push scan** *(excludes machine, project, logs, and `rules/local.private.md`)*:

```bash
scan="$HOME/.zerobloat/repo/skills/zerobloat/scripts/scan.mjs"
node "$scan" --json                                              # Machine + current project
node "$scan" --no-project --check                                # Machine only
node "$scan" --vault ~/.zerobloat/vault                          # Include vault in audit
node "$scan" --vault-only ~/.zerobloat/vault --check --json      # Isolated pre-push gate
```

Exit codes with `--check`: **`0`** no blocking findings · **`1`** input/config/scan error · **`2`** threshold exceeded or high-severity privacy finding (see `checkReasons` in JSON; medium-severity privacy alerts and description overlaps are advisory).

</details>

---

## Highlights

### Orca-Inspired Discovery (40+ Tools)

`scan.mjs` probes **40+ AI coding agents & orchestrators** across config directories, `PATH` executables, and macOS `.app` bundles (plus `project`-only signals when repo files alone appear). Symlinks resolving to the same real file are counted once, never falsely flagged as duplicates.

<details>
<summary><b>See all 40+ tools in the discovery registry</b></summary>

- **Primary (12)** · Claude Code, Codex, Antigravity IDE, Antigravity CLI, Gemini CLI, Cursor, Windsurf, Trae, Trae CN, OpenCode, OpenClaw, GitHub Copilot
- **Extended (28)** · Cline, Roo Code, Kilo Code, Amp, Goose, Zed, Continue, Augment, Kiro CLI, Qoder, Qoder CN, Qwen Code, Kimi Code CLI, MiniMax Code, CodeBuddy, Lingma, Droid, Warp, AiderDesk, Junie, Devin, Pi, Mistral Vibe, OpenHands, Grok Build, Hermes Agent, ZCode, Autohand Code
- **Orchestrator** · Orca

</details>

### Lossless Slimming (`不打折扣`)

Before condensing, merging, or collapsing a noisy pack (e.g., 14 top-level sub-skills into 1 thin router + `references/`), ZeroBloat builds an explicit preservation table mapping every load-bearing rule, trigger, and edge case to where it survives. Copies compare normalized `SKILL.md` text — review bundled scripts and references before merging.

### Isolated Private GitHub Vault (`同魂`)

```text
~/.zerobloat/vault/
├── vault.json              # local blockedTerms[] (validates schema; fails closed on invalid JSON)
├── rules/
│   ├── global.md           # synced across agents & machines
│   └── local.private.md    # gitignored — never scanned for push, stays on this machine
├── skills/<name>/          # single canonical copy projected everywhere
└── .gitignore
```

`--vault-only <dir> --check` inspects working-tree text (including root files, dotfiles, nested rules, scripts, and symlink target strings without following links), skips binary/NUL files and `rules/local.private.md`, and redacts matches in descriptions, names, paths, overlap samples, and diagnostics. Pattern checks catch common plaintext leaks only — still inspect your staged diff and outgoing commits separately.

---

## Safety Guarantees

| Invariant | How it's enforced |
|---|---|
| **Read-only by default** | `scan.mjs` has zero mutating `fs` calls (enforced in CI); scheduled checks only report (`0` / `1` / `2`). |
| **No capability loss** | Mandatory Lossless Gate table before every trim, merge, or collapse. |
| **Reversible changes** | Backups go to `~/.zerobloat/backups/`; retired items and uninstalled links move to `~/.zerobloat/quarantine/` with undo commands. |
| **Protected dirs untouched** | `.system`, `builtin/skills`, `.orca-skill-digests`, `.git`, and `node_modules` are skipped across skills, rules, and logs. |
| **Strict isolation & redaction** | `--home` ignores inherited agent env overrides and system probes; `--vault-only` isolates pre-push checks; invalid `vault.json` exits `1`. |
| **Advisory usage hints** | Reads up to 400 recent Claude Code / Codex log files (≤2 MiB each, 30d default); zero hits never justify deletion alone. |

---

## Repository Layout

ZeroBloat practices what it preaches — zero runtime dependencies, a 45-line `SKILL.md`, and isolated regression tests:

```text
ZeroBloat/
├── .github/workflows/test.yml         # CI matrix (Ubuntu + macOS, Node 20 + 22)
├── .claude-plugin/plugin.json         # Plugin manifest (v0.2.2)
├── install.sh                         # Bash 3.2+ safe, reversible native installer
├── skills/zerobloat/
│   ├── SKILL.md                       # Trigger-first router (45 lines, no persona)
│   ├── scripts/scan.mjs               # Zero-dep, read-only 40+ agent scanner
│   └── references/
│       ├── discover.md                # Full-machine agent map & scorecard
│       ├── slim.md                    # Lossless decluttering & quarantine workflow
│       ├── absorb.md                  # Incremental-only ingestion delta gate
│       ├── sync.md                    # Private GitHub vault & loop-safe projection
│       └── triggers.md                # Intent, events & read-only scheduled checkups
└── tests/                             # Isolated temp-dir & local-Git regression tests
```

Run the suite locally (Node.js 20+, Bash, Git — zero packages):

```bash
node --test tests/*.test.mjs
```

## Credits & License

Multi-agent paths, diagnostics, and workflows draw inspiration from:

- [vercel-labs/skills](https://github.com/vercel-labs/skills) (MIT) — agent registry & universal `~/.agents/skills` conventions
- [dyoshikawa/rulesync](https://github.com/dyoshikawa/rulesync) (MIT) — cross-tool rule file locations
- [Trkzi-Omar/prune-skills](https://github.com/Trkzi-Omar/prune-skills) (MIT) — read-first quarantine lifecycle & advisory session-log usage hints
- [aka-luan/doc-cleanup](https://github.com/aka-luan/doc-cleanup) (MIT) — evidence-backed dead-path verification & load-bearing rule preservation
- [xigua-wang/skill-doctor](https://github.com/xigua-wang/skill-doctor) (MIT) — conflict & overlap diagnostics
- [Orca](https://github.com/stablyai/orca) — automatic installed-agent discovery UX

Licensed under [MIT](LICENSE).
