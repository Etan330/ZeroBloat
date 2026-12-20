# Discover: Full-Machine Agent & Bloat Map

Use this playbook on first run, when the user asks "what AI agents/rules/skills are installed?", or before starting `slim` or `sync`. It is **100% read-only**.

## 1. Run the Scanner

```bash
node <skill-dir>/scripts/scan.mjs --json
```

- Pass `--no-project` for a global-only machine view. With `--home <dir>`, the scanner ignores agent-specific environment overrides and skips system probes unless you add `--probe-system`. Linked skills and rules may resolve outside the selected home.
- Use `--vault-only <dir>` for isolated vault checks. The older `--vault <dir>` includes machine discovery and can surface unrelated findings.
- Treat a lone `project` signal as evidence of a project configuration. A project with only `.agents/skills` identifies the shared hub. Check installation separately before projecting files.
- Do **not** read every `SKILL.md` or rule file into context during discovery — rely on the scanner's structured JSON so discovery stays fast and token-cheap.
- The scanner uses 3-signal detection inspired by Orca: **config footprint**, **CLI binary on `PATH`**, and **macOS `.app` bundle** across 40+ agents (plus `orca` itself as an orchestrator).

## 2. Present the Installed Agents Map

Summarize `detectedAgents` in a tight table:

| Agent | Category | Signals | Skills Mode | Active | Legacy | Rules |
|---|---|---|---|---:|---:|---:|
| Claude Code (`claude-code`) | primary | `config+cli+app` | siloed | … | … | … |
| Codex (`codex`) | primary | `config+cli` | universal | … | … | … |
| … | … | … | … | … | … | … |

Explain the architecture in 2–4 plain bullets:
- **Universal hub (`~/.agents/skills`)**: agents marked `universal` (e.g. Codex, Cursor, Windsurf, OpenCode, Gemini CLI, GitHub Copilot, Antigravity CLI) share one directory automatically.
- **Siloed agents**: agents marked `siloed` (e.g. Claude Code, Antigravity IDE, Trae, Trae CN, OpenClaw, Continue, CodeBuddy, Lingma, Hermes Agent) read their own directory and need symlinks or copies to stay in sync.
- **Orchestrators**: if `orca` is detected, note it separately (`.orca-skill-digests` is protected and skipped).
- **Protected skipped**: report `protectedSkipped` so the user knows `.system`, `builtin/skills`, and managed digests were left untouched.

## 3. Surface the Bloat Scorecard

Report `alwaysOnTokens` vs `tokenBudget`, broken down into `rules` + `skillIndex`. This inventory estimate uses about one token per CJK character and one per four other characters. Actual loading depends on the client.

Then list objective diagnostic counts (only non-zero categories, highest impact first):
- `nameCollisions` / `exactDuplicates` — different files with the same name or identical normalized `SKILL.md` text. A pair can appear in both lists. Other folder contents are not compared.
- `legacyLeftovers` — old copies still sitting in legacy dirs while `~/.agents/skills` is active
- `namespaceCrowding` — ≥5 top-level skill symlinks resolving inside one parent pack directory (inflating startup context)
- `descriptionOverlaps` — EN/CJK trigger collisions between differently named skills
- `oversized` — `SKILL.md > 150` lines, rule file `> 120` lines, or description `> 500` chars
- `frontmatterIssues` / `brokenSymlinks` / `deadPaths` — broken wiring or stale path references
- `privacyAlerts` — masked hits for secrets, hardcoded home paths, or LAN IPs (never print raw values)

Explain that `usageMeta` counts are advisory. Never propose deletion solely from zero hits. Reports can contain local paths, so redact them before sharing.

## 4. Pick Top 3 Highest-Leverage Actions & Stop

Highlight up to 3 concrete, highest-payoff next steps (for example: collapse a crowded pack, resolve a collision, deduplicate legacy copies, or trim the biggest rule file). Then **stop and ask the user** which path to take next:
- **Slim (`references/slim.md`)** — clean up the flagged items losslessly
- **Sync (`references/sync.md`)** — put the clean setup under a private GitHub vault
- **Triggers (`references/triggers.md`)** — add a read-only weekly/biweekly checkup
