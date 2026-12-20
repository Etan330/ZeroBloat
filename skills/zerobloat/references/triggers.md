# Triggers: Intent, Events & Read-Only Periodic Checkups

ZeroBloat does **not** need a background daemon rewriting your files. Use three clean trigger layers — **only read-only checks ever run on a schedule**.

## Layer 1 — Natural Intent (On-Demand)

Because `SKILL.md` uses trigger-focused frontmatter, asking any agent that has ZeroBloat installed loads it automatically:

- **English**: "scan my AI agents", "what skills and rules do I have?", "clean up bloated/duplicate skills", "merge overlapping rules without losing anything", "should I add this article/skill?", "sync my rules across agents via private GitHub", "set up a weekly bloat checkup".
- **中文**: "扫描本机所有 Agent"、"清理臃肿规则/Skill"、"瘦身"、"去重合并，不能打折扣"、"吸收这篇文章/新 Skill"、"同魂"、"同步到私有 GitHub"、"设置定期巡检".

## Layer 2 — Event-Driven Hygiene Moments

Run a quick check whenever entropy usually spikes:

1. **After installing 3+ new skills or plugins** — catch collisions, namespace crowding, and redundant copies early.
2. **After a major model upgrade** — inspect rules that may now be unnecessary bloat, testing carefully before trimming.
3. **When setting up a second machine** — bootstrap from your private GitHub vault (`references/sync.md`).
4. **When an agent starts contradicting itself or ignoring instructions** — check `alwaysOnTokens`, `descriptionOverlaps`, and `deadPaths`.

## Layer 3 — Read-Only Periodic Checkup

Schedule **only** the read-only scanner with `--check --no-project`:
- Exit code `0` = healthy (stay quiet).
- Exit code `1` = scan error (notify the user that the check could not complete).
- Exit code `2` = threshold exceeded (notify the user to trigger `zerobloat` interactively).
- **Hard policy**: scheduled jobs **never** edit, quarantine, delete, or `git push` anything.

Resolve `<node-path>` (`command -v node`) and `<scan-script>` (full path to `skills/zerobloat/scripts/scan.mjs`) before installing any schedule.

### Option A — Antigravity (`/automation`)

Use the `/automation` flow with a weekly cadence (e.g. Monday 09:00 local time):

- **Cron**: `0 9 * * 1`
- **Prompt** (self-contained):
  > Run `node <scan-script> --check --no-project --json` (strictly read-only — do not modify, move, delete, or push any files). If exit code is 0, briefly confirm healthy status and stop. If exit code is 1, report the scan error. If exit code is 2, summarize `alwaysOnTokens`, `checkReasons`, and the top 3 concrete issues with paths, then ask me if I want to run ZeroBloat `slim` interactively.

### Option B — macOS `launchd` (`~/Library/LaunchAgents/io.zerobloat.checkup.plist`)

Show the XML and get approval before writing or running `launchctl load`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>io.zerobloat.checkup</string>
  <key>ProgramArguments</key>
  <array>
    <string>/opt/homebrew/bin/node</string>
    <string>/ABSOLUTE/PATH/TO/skills/zerobloat/scripts/scan.mjs</string>
    <string>--check</string>
    <string>--no-project</string>
  </array>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Weekday</key>
    <integer>1</integer>
    <key>Hour</key>
    <integer>9</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>
  <key>StandardOutPath</key>
  <string>/tmp/zerobloat-checkup.log</string>
  <key>StandardErrorPath</key>
  <string>/tmp/zerobloat-checkup.err.log</string>
</dict>
</plist>
```

Adjust `/opt/homebrew/bin/node` to match `command -v node`. To run biweekly instead, add a small shell guard checking week parity or run weekly (the scan takes milliseconds and uses zero LLM tokens).

### Option C — Linux / macOS `cron`

```cron
# Every Monday at 09:00 — strictly read-only checkup (exit 2 logs bloat warning)
0 9 * * 1 /opt/homebrew/bin/node /ABSOLUTE/PATH/TO/skills/zerobloat/scripts/scan.mjs --check --no-project >> "$HOME/.zerobloat/checkup.log" 2>&1
```

Make sure `$HOME/.zerobloat/` exists before enabling the log redirection, and always ask the user before editing their crontab.

### Option D — Claude Code / Codex Manual Cadence

In tools without a native cron automation, pick a recurring reminder (e.g. Monday morning) and run:
- `node <scan-script> --check --no-project` (terminal, zero tokens), then ask the agent to run `zerobloat` only when it reports `BLOATED`.
