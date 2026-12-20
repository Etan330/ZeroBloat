# AGENTS.md

This repository ships **ZeroBloat**, a deep Agent Skill (`skills/zerobloat/`) with one zero-dependency read-only scanner (`skills/zerobloat/scripts/scan.mjs`), a native installer (`install.sh`), and a plugin manifest (`.claude-plugin/plugin.json`), covering the closed loop: `discover` → `slim` → `absorb` → `sync` → `triggers`.

## Maintainer rules

- Keep `skills/zerobloat/SKILL.md` ≤80 lines with pure trigger-condition frontmatter (no workflow summary, no persona role-play). Move depth into `references/`.
- Keep `skills/zerobloat/scripts/scan.mjs` strictly **read-only** and **zero-dependency** (Node.js ESM built-ins only).
- Never mutate, delete, or push user files without showing a diff/plan, getting explicit confirmation, creating a backup/quarantine snapshot, and printing rollback steps.
- Never copy code or text from repos without a compatible license; credit MIT inspirations in `README.md`.
- Keep all verification tests isolated in temp directories (`os.tmpdir()`); never touch the real home directory.
- Commits use Conventional Commits in English.
