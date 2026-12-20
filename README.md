<div align="center">

# ZeroBloat

**Your AI agents aren't getting dumber. They're drowning in stale, colliding rules.**

A deep Agent Skill with one zero-dependency, read-only scanner that turns sprawling rules and skills across **40+ AI agents** into one lean, lossless setup.

[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg?style=flat-square)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-16a34a.svg?style=flat-square)](#repository-layout)
[![Agents Detected](https://img.shields.io/badge/Agents-40%2B-2563eb.svg?style=flat-square)](#orca-inspired-discovery)
[![Read-Only Scanner](https://img.shields.io/badge/Scanner-Read--Only-0f172a.svg?style=flat-square)](#safety-guarantees)
[![SKILL.md](https://img.shields.io/badge/SKILL.md-44%20lines-7c3aed.svg?style=flat-square)](skills/zerobloat/SKILL.md)

**English** · [简体中文](README.zh-CN.md)

</div>

---

```text
ZeroBloat · Full-Machine Agent Audit
────────────────────────────────────────────────────────
Home       /Users/you
Tokens     [████████████████████] 4,620 / 4,000 est. (116%)
Inventory  38 unique skills · 6 rules · 12 protected skipped
           rules=2,940  skillIndex=1,680  logs=84 files/30d

Detected Agents (8)
  Agent                 Signals          Mode       Active  Legacy  Rules
  Shared Hub (~/.agents)  config         universal      31       0      1
  Claude Code           config+cli+app   siloed         29       0      2
  Codex                 config+cli       universal      31       6      1
  Antigravity           config+app       siloed         18       2      1
  Cursor                config+cli+app   universal      31       3      1
  Windsurf              config+app       universal      31       0      1
  OpenCode              config+cli       universal      31       0      1
  Orca (Orchestrator)   config+app       universal       0       0      0

Diagnostics
    2  Exact duplicates
         · release-notes (2 copies)
         · git-hygiene (2 copies)
    1  Name collisions
         · code-review (2 paths)
   11  Legacy leftovers
         · deploy-helper @ ~/.codex/skills/deploy-helper
    1  Namespace crowding
         · 14 links -> ~/packs/content-suite
    3  Description overlaps
         · rule-trim-a <-> rule-trim-b (0.625)
    2  Oversized files/desc
         · huge-guide (skill: 284 > 150)
    1  Broken symlinks
         · old-tool -> ~/missing/old-tool
    2  Dead local paths
         · ~/.claude/CLAUDE.md:19 -> ~/docs/retired.md
    1  Privacy alerts (high=1)
         · [high] Hardcoded user home path (/Us***u/) @ ~/.claude/CLAUDE.md:4

────────────────────────────────────────────────────────
Status: BLOATED  exactDuplicates=2 · nameCollisions=1 · legacyLeftovers=11 · alwaysOnTokens=4620>4000
Next:   Ask your agent to run ZeroBloat slim (read-only first, backup + lossless gate).
Note:   Read-only scan. Session-log usage hints are advisory only.
```

> *Illustrative example output from `scan.mjs` — zero LLM tokens used, zero files touched.*

---

## Why ZeroBloat?

Every week you install another skill, copy another `CLAUDE.md` snippet, or try a new coding agent. Three things quietly break:

1. **Always-on token tax.** Every global rule line and every skill description loads on every session — eating context before you even type a prompt.
2. **Siloed drift & collisions.** Half your agents read `~/.agents/skills`, others read their own folders, legacy copies linger, and conflicting instructions fight each other.
3. **One-way bloat.** Bookmarking a great article or repo usually means dumping another file into your setup. Nothing ever folds net-new insight in and retires the overlap.

ZeroBloat fixes this **from inside the agent you already pay for** — no separate runtime, no extra API keys, no background daemon rewriting your files.

---

## The Closed Loop

```mermaid
flowchart LR
    D["1. Discover<br/>40+ agents, 3 signals"] --> S["2. Slim<br/>Lossless + quarantine"]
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
| **Sync (`同魂`)** | Hosts one canonical vault (`~/.zerobloat/vault/`) in your **private GitHub repo**, gates every push with desensitization, and projects across detected agents (symlink-loop safe, backup before overwrite). | [sync.md](skills/zerobloat/references/sync.md) |
| **Triggers** | Natural intent phrases, event-driven hygiene moments, and strictly **read-only** scheduled checkups (`scan.mjs --check` for Antigravity `/automation`, macOS `launchd`, or `cron`). | [triggers.md](skills/zerobloat/references/triggers.md) |

---

## Quick Install

### Option 1 — One-Line Install + Instant Read-Only Scan *(Recommended)*

```bash
curl -fsSL https://raw.githubusercontent.com/Etan330/ZeroBloat/main/install.sh | bash
```

What this does:
- Clones ZeroBloat into `~/.zerobloat/repo`
- Symlinks `skills/zerobloat` into `~/.agents/skills/zerobloat` and any detected siloed agents *(skips automatically if an agent already shares `~/.agents/skills` — zero symlink loops)*
- Immediately runs the **read-only** `scan.mjs` report so you see your full-machine agent map right away

Add `--dry-run` to preview, `--no-scan` to skip the initial audit, or `--uninstall` to cleanly remove the symlinks and `~/.zerobloat/repo` *(never touches your backups, quarantine, or vault)*.

### Option 2 — Tell Your AI Agent *(No Terminal Needed)*

Paste this into Claude Code, Codex, Antigravity, Cursor, or any coding agent:

```text
Install ZeroBloat from https://github.com/Etan330/ZeroBloat using its install.sh
(show me --dry-run first and wait for my confirmation). Then run ZeroBloat discovery
in read-only mode to show me all installed agents and my bloat scorecard.
```

<details>
<summary><b>Option 3 — Plugin install, manual clone, or standalone scanner</b></summary>

**Plugin install** *(Antigravity / Claude Code compatible `.claude-plugin/plugin.json`)*:

```bash
agy plugin install https://github.com/Etan330/ZeroBloat
```

**Manual clone & link**:

```bash
git clone --depth 1 https://github.com/Etan330/ZeroBloat.git ~/.zerobloat/repo
ln -s ~/.zerobloat/repo/skills/zerobloat ~/.agents/skills/zerobloat
```

**Run the read-only scanner standalone** *(Node.js ≥ 20, zero dependencies)*:

```bash
node ~/.zerobloat/repo/skills/zerobloat/scripts/scan.mjs           # Formatted scorecard
node ~/.zerobloat/repo/skills/zerobloat/scripts/scan.mjs --json    # JSON for agents
node ~/.zerobloat/repo/skills/zerobloat/scripts/scan.mjs --check   # Exit 0 healthy / 2 bloated
node ~/.zerobloat/repo/skills/zerobloat/scripts/scan.mjs --vault ~/.zerobloat/vault --no-project --check
```

</details>

---

## Highlights

### Orca-Inspired Discovery

Instead of guessing one hardcoded path, `scan.mjs` probes **40+ AI coding agents & orchestrators** with three signals — config directories, `PATH` binaries, and macOS `.app` bundles:

- **Universal hub**: `~/.agents/skills`, `~/.agents/AGENTS.md`, `SOUL.md`, `memory.md`
- **Primary agents**: Claude Code, Codex, Antigravity, Antigravity CLI, Gemini CLI, Cursor, Windsurf, Trae, Trae CN, OpenCode, OpenClaw, GitHub Copilot
- **Extended ecosystem (28+)** & **orchestrator**: Cline, Roo Code, Kilo Code, Amp, Goose, Zed, Continue, Augment, Kiro CLI, Qoder, Qoder CN, Qwen Code, Kimi Code CLI, MiniMax Code, CodeBuddy, Lingma, Droid, Warp, AiderDesk, Junie, Devin, Pi, Mistral Vibe, OpenHands, Grok Build, Hermes Agent, ZCode, Autohand Code, plus **Orca**

Symlinks pointing to the same realpath are merged into a single inventory record (zero false duplicate alerts).

### Lossless Slimming (`不打折扣`)

Before condensing, merging, or collapsing any skill pack (e.g., turning 14 top-level sub-skills into 1 thin router + `references/`), ZeroBloat requires an explicit preservation table mapping every load-bearing rule, trigger, and edge case to where it survives. Nothing gets dropped silently.

### Private GitHub Vault (`同魂`)

```text
~/.zerobloat/vault/
├── vault.json              # enabled agents, symlink|copy mode, blockedTerms[]
├── rules/
│   ├── global.md           # synced across agents & machines
│   └── local.private.md    # gitignored — stays strictly on this machine
├── skills/<name>/          # single canonical copy projected everywhere
└── .gitignore
```

Before every commit or push, `scan.mjs --vault ~/.zerobloat/vault --no-project --check` masks and blocks API keys, private key headers, hardcoded `/Users/...` or `/home/...` paths, and your custom `blockedTerms` *(pattern checks catch common plaintext leaks; they do not replace full security auditing)*.

---

## Safety Guarantees

| Invariant | How it's enforced |
|---|---|
| **Read-only by default** | `scan.mjs` contains zero mutating filesystem calls; scheduled checkups only alert (exit `2`). |
| **No capability loss** | Mandatory Lossless Gate table before every trim, merge, or collapse. |
| **Reversible changes** | Snapshots go to `~/.zerobloat/backups/`; retired items move to `~/.zerobloat/quarantine/` with restore manifests. |
| **Protected dirs untouched** | `.system`, `builtin/skills`, `.orca-skill-digests`, `.git`, and `node_modules` are always skipped. |
| **No silent leaks or pushes** | Desensitization gate + explicit human approval before any edit or `git push`. |

---

## Repository Layout

ZeroBloat practices what it preaches — zero runtime dependencies, a 44-line `SKILL.md` entry point, and progressive disclosure into focused playbooks:

```text
ZeroBloat/
├── install.sh                         # Zero-dep, symlink-loop-safe native installer
├── .claude-plugin/plugin.json         # Plugin manifest (Claude Code / Antigravity)
├── skills/zerobloat/
│   ├── SKILL.md                       # Trigger-first router (44 lines, no persona)
│   ├── scripts/scan.mjs               # Zero-dep, read-only 40+ agent scanner
│   └── references/
│       ├── discover.md                # Full-machine agent map & bloat scorecard
│       ├── slim.md                    # Lossless decluttering & quarantine workflow
│       ├── absorb.md                  # Incremental-only ingestion delta gate
│       ├── sync.md                    # Private GitHub vault & loop-safe projection
│       └── triggers.md                # Intent, events & read-only scheduled checkups
├── README.md
├── README.zh-CN.md
└── LICENSE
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
