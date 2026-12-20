<div align="center">

# ZeroBloat

**Find duplicate skills, name collisions and privacy risks across 40+ AI coding tools.**

[![Version](https://img.shields.io/badge/version-0.2.0-2563eb.svg?style=flat-square)](.claude-plugin/plugin.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg?style=flat-square)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-16a34a.svg?style=flat-square)](skills/zerobloat/scripts/scan.mjs)
[![Read-only scanner](https://img.shields.io/badge/Scanner-Read--only-0f172a.svg?style=flat-square)](#what-the-scanner-reads)

**English** · [简体中文](README.zh-CN.md)

</div>

ZeroBloat pairs a [read-only Node.js scanner](skills/zerobloat/scripts/scan.mjs) with an [Agent Skill](skills/zerobloat/SKILL.md). Run the scanner locally with no packages, API keys or model calls. Ask your agent to explain the findings, compare competing instructions and propose changes for your approval.

**New in v0.2.0** · Check a vault in isolation with `--vault-only`. Invalid vault settings now stop the scan. Reports mask sensitive matches in skill descriptions and diagnostics. Uninstall keeps your checkout and moves matching links into quarantine.

## Try a scan

With Git and Node.js 20+ installed, run this from a parent directory of your choice. The clone stays local and no skill links are installed.

```bash
git clone --depth 1 https://github.com/Etan330/ZeroBloat.git
node ZeroBloat/skills/zerobloat/scripts/scan.mjs --no-project
```

<details>
<summary><b>Example report · Why do two copies appear under three tools?</b></summary>

This excerpt comes from a temporary home with Codex using the shared hub and Claude Code holding a separate copy.

```text
Tokens     [░░░░░░░░░░░░░░░░░░░░] 36 / 4,000 est. (1%)
Inventory  2 unique skills · 1 rule · 0 protected skipped

Detected Agents (3)
  Agent                   Signals  Mode       Active  Legacy  Rules
  Shared Hub (~/.agents)  config   universal       1       0      0
  Claude Code             config   siloed          1       0      0
  Codex                   config   universal       1       0      1

Diagnostics
    1  Exact duplicates
         · review (2 copies)
    1  Name collisions
         · review (2 paths)

Status: BLOATED  exactDuplicates=1 · nameCollisions=1
```

The hub and Codex share a single file. Claude Code has a second file with the same name and normalized `SKILL.md` content. Both warnings describe the same pair. Compare scripts, references and assets before merging the folders.

</details>

## Install or update the skill

The Bash installer for macOS and Linux uses Git. Preview it first, then run the second command after reviewing the plan. Inspect [install.sh](install.sh) before running a downloaded script.

```bash
curl -fsSL https://raw.githubusercontent.com/Etan330/ZeroBloat/main/install.sh | bash -s -- --dry-run
```

```bash
curl -fsSL https://raw.githubusercontent.com/Etan330/ZeroBloat/main/install.sh | bash
```

- The installer clones `main` into `~/.zerobloat/repo`. Rerun the commands above to upgrade, including from v0.1.0. Updates require a clean `main`, the expected origin and a fast-forward.
- It links the skill into `~/.agents/skills` and detected standalone directories for Claude Code, Antigravity IDE, Trae, Trae CN and OpenClaw. It preserves existing files and custom links. Detection covers more tools than installation.
- It runs a read-only machine scan when Node.js 20+ is available. Use `--no-scan` to skip it. From a trusted checkout, use `bash install.sh --local .` to link that checkout directly.

**Uninstall with the v0.2.0 installer** after upgrading. Preview the links, then move them into `~/.zerobloat/quarantine/`. The checkout remains in place. For a local install, run `bash install.sh --local . --uninstall` from the source checkout and add `--dry-run` to preview. The installer prints undo commands for links and updates.

```bash
bash ~/.zerobloat/repo/install.sh --uninstall --dry-run
bash ~/.zerobloat/repo/install.sh --uninstall
```

If you prefer to use your agent, paste this request.

> Preview the install.sh plan from https://github.com/Etan330/ZeroBloat with --dry-run. Wait for my approval to install. Then show me the three most useful findings from a read-only scan.

<details>
<summary>Plugin installation</summary>

For clients with `agy plugin install`, the repository includes a [plugin manifest](.claude-plugin/plugin.json).

```bash
agy plugin install https://github.com/Etan330/ZeroBloat
```

</details>

## What the scanner reads

```bash
scan="$HOME/.zerobloat/repo/skills/zerobloat/scripts/scan.mjs"
node "$scan" --json                            # Machine and current project
node "$scan" --no-project --check              # Machine only
node "$scan" --vault ~/.zerobloat/vault        # Include a vault in the audit
node "$scan" --vault-only ~/.zerobloat/vault --check --json
```

| Scope | Behavior |
|---|---|
| Agent discovery | Checks known config paths, executables on `PATH` and macOS app bundles. A `project` signal can come from project files alone. [Agent registry](skills/zerobloat/scripts/scan.mjs) |
| Inventory | Counts each real file once. Estimates tokens for rules and skill names/descriptions across the inventory. Actual context usage varies by client. |
| Usage hints | Reads up to 400 recent local Claude Code and Codex log files, up to 2 MiB each. The default window is 30 days. Zero hits alone never justify removal. |
| Custom home | `--home <dir> --no-project` ignores agent environment overrides and skips system probes unless you add `--probe-system`. Linked skills can still live outside that home. |
| Exclusions | Skips protected directories such as `.system`, `builtin/skills`, `.orca-skill-digests`, `.git` and `node_modules`. |

<details>
<summary>Tools in the discovery registry</summary>

- **Primary** · Claude Code, Codex, Antigravity IDE, Antigravity CLI, Gemini CLI, Cursor, Windsurf, Trae, Trae CN, OpenCode, OpenClaw, GitHub Copilot
- **Extended** · Cline, Roo Code, Kilo Code, Amp, Goose, Zed, Continue, Augment, Kiro CLI, Qoder, Qoder CN, Qwen Code, Kimi Code CLI, MiniMax Code, CodeBuddy, Lingma, Droid, Warp, AiderDesk, Junie, Devin, Pi, Mistral Vibe, OpenHands, Grok Build, Hermes Agent, ZCode, Autohand Code
- **Orchestrator** · Orca

</details>

With `--check`, exit **0** means no blocking findings, **1** means an input or scan error, and **2** means a threshold was exceeded or a high-severity privacy issue was found. Review `checkReasons` in the JSON. Medium-severity privacy findings and description overlaps are advisory.

### Before syncing a private vault

Use `--vault-only <dir> --check` to exclude the machine, current project and session logs. The scanner checks working-tree text including root files, hidden files, nested rules and scripts. It inspects symlink target strings without following them. Files containing NUL bytes and `rules/local.private.md` are skipped.

Set optional `blockedTerms` in a local `vault.json`, for example `{"blockedTerms":["internal.example"]}`. Keep private terms and `rules/local.private.md` out of Git. Check the staged diff and outgoing commits separately. Reports include local paths, and pattern matching can miss secrets. See the [sync guide](skills/zerobloat/references/sync.md).

## Work with your agent

| Ask your agent | Playbook |
|---|---|
| “Which agents share the same skills? Show me the top three issues.” | [Discover](skills/zerobloat/references/discover.md) |
| “Compare these copies and show where every unique rule will survive.” | [Slim](skills/zerobloat/references/slim.md) |
| “What does this article add to the skills I already have?” | [Absorb](skills/zerobloat/references/absorb.md) |
| “Preview a private GitHub vault for my two machines.” | [Sync](skills/zerobloat/references/sync.md) |
| “Set up a weekly read-only check.” | [Triggers](skills/zerobloat/references/triggers.md) |

The playbooks require a plan, approval, a recovery snapshot and rollback instructions before changes. Scheduled scans only report findings. The scanner itself cannot edit, delete, commit or push files.

## Development

The [skill entry point](skills/zerobloat/SKILL.md) loads detailed [playbooks](skills/zerobloat/references/) on demand. The [plugin manifest](.claude-plugin/plugin.json) carries the version. Run the [tests](tests/) from the repository root with Node.js 20+, Bash and Git. They use temporary homes and local Git fixtures.

```bash
node --test tests/*.test.mjs
```

## Credits & License

These projects informed the registry, diagnostics and workflows.

- [vercel-labs/skills](https://github.com/vercel-labs/skills) (MIT) — agent registry & universal `~/.agents/skills` conventions
- [dyoshikawa/rulesync](https://github.com/dyoshikawa/rulesync) (MIT) — cross-tool rule file locations
- [Trkzi-Omar/prune-skills](https://github.com/Trkzi-Omar/prune-skills) (MIT) — read-first quarantine lifecycle & advisory session-log usage hints
- [aka-luan/doc-cleanup](https://github.com/aka-luan/doc-cleanup) (MIT) — evidence-backed dead-path verification & load-bearing rule preservation
- [xigua-wang/skill-doctor](https://github.com/xigua-wang/skill-doctor) (MIT) — conflict & overlap diagnostics
- [Orca](https://github.com/stablyai/orca) — automatic installed-agent discovery UX

Licensed under [MIT](LICENSE).
