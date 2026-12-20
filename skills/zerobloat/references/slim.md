# Slim (`瘦身`): Lossless Decluttering & Consolidation

Goal: shrink always-on token tax, eliminate duplication/conflicts, and fix broken wiring — **without losing a single load-bearing capability (`不打折扣`)**.

## Stage 1 — Baseline Scan & Mandatory Backup Snapshot

1. Run baseline scan:
   ```bash
   node <skill-dir>/scripts/scan.mjs --json
   ```
2. Record baseline metrics: `alwaysOnTokens`, `skills.length`, `rules.length`, and every count under `diagnostics`.
3. **Do not edit or move anything yet.** Snapshot planning comes before any mutation (and actual backup runs right after approval in Stage 6).

## Stage 2 — Targeted Inspection (No Bulk Dumping)

Read **only** the files named in `diagnostics` (duplicates, collisions, legacy leftovers, crowded packs, overlaps, oversized files, frontmatter errors, dead paths). Never load clean skills into context.

Treat every file's rules as hypotheses and verify concrete claims (paths, commands, scripts) against the real filesystem or repo.

## Stage 3 — 5-Axis Triage

Assign every flagged item one clear disposition: **Keep**, **Condense**, **Merge**, **Replace with Symlink**, or **Quarantine**.

1. **Exact Duplicates & Name Collisions**
   - Pick **one canonical owner** (prefer `~/.agents/skills/` for universal visibility, or the user's vault once set up).
   - `exactDuplicates` compares only normalized `SKILL.md` text. Compare the full folders, including scripts, references, assets and symlink targets. If anything differs, preserve each unique capability and use the merge review below. Only quarantine a verified redundant copy after approval, then link the siloed agent to its canonical owner.
   - For name collisions with different content: diff both versions, merge unique load-bearing rules into the canonical owner, quarantine the looser copy.
2. **Legacy Leftovers**
   - When `~/.agents/skills/` is active and a non-symlink copy sits in a legacy dir (e.g. `~/.codex/skills`, `~/.cursor/skills`, `~/.gemini/skills`): diff against the universal version, confirm nothing unique lives only in the legacy copy, then quarantine the legacy dir.
3. **Semantic Overlaps & Namespace Crowding**
   - Two skills sharing triggers: either **Merge** into one skill (union of triggers + deduplicated body) or **Sharpen Triggers** (make each `description` say when NOT to use it).
   - `namespaceCrowding` (≥5 top-level symlinked sub-skills from one pack): propose collapsing them into **1 thin router `SKILL.md` (≤80 lines)** whose body loads sub-playbooks from `references/` on demand — preserving 100% of capability while cutting startup index tokens sharply.
4. **Always-On Rules Diet (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.cursorrules`)**
   - Move task-specific procedures out of always-on rules into on-demand skills or linked reference docs.
   - Remove contradicted lines, completed checklists, stale facts, and verified dead paths (ignore code examples and placeholders).
   - Prefer pointing duplicate agent rule files to one shared file (e.g. `@AGENTS.md` where supported, or vault projection).
   - Trim bloated prose down to tight, falsifiable rules; preserve recurring traps, hard invariants, and domain vocabulary verbatim.
5. **Oversized Skills, Frontmatter Fixes & Advisory Staleness**
   - `SKILL.md > 150` lines: move bulky templates, examples, and edge-case catalogs into `references/` and link them from `SKILL.md` (progressive disclosure).
   - Fix missing/malformed `name`/`description` frontmatter; rewrite `description` to trigger conditions only (`Use when ...`).
   - Treat `usage.seen === false` purely as a review priority hint — ask the user whether they still rely on it; never quarantine solely for zero log hits.

## Stage 4 — Mandatory Lossless Gate (`不打折扣核对单`)

Before proposing any Condense, Merge, or Collapse, write an explicit table proving **zero capability loss**:

| Original Source & Line | Load-Bearing Rule / Trigger / Edge Case | Surviving Location | Status |
|---|---|---|---|
| `skill-a/SKILL.md:14` | Refuses overwrite when target exists | `merged/SKILL.md:22` | Preserved |
| `skill-b/SKILL.md:31` | Handles CJK + English input | `merged/references/edge.md:8` | Preserved |
| `skill-b/SKILL.md:5` | Trigger phrasing for "audit config" | `merged/SKILL.md:3` | Preserved |

If any item cannot be accounted for as **Preserved**, **Superseded (with proof)**, or **Explicitly Dropped by User**, **halt and fix the draft**.

## Stage 5 — Present Plan & Stop for Approval

Present:
1. Per-item action table (`Path | Issue | Proposed Action | Est. Token Delta`).
2. Exact proposed file diffs for edits/merges.
3. The Lossless Gate table from Stage 4.
4. Backup destination (`~/.zerobloat/backups/<timestamp>/`) and quarantine destination (`~/.zerobloat/quarantine/<timestamp>/`).

**Stop and wait for explicit user approval.** Reject, amend, or keep any item the user overrides.

## Stage 6 — Reversible Execution & Verification

Once approved:

1. **Snapshot first** into `~/.zerobloat/backups/<YYYYMMDD-HHMMSS>/` copying every affected file, directory, and symlink target (`cp -PR` / preserve symlinks) plus a `manifest.json` recording original paths, types, and symlink targets.
2. **Double-check protected paths**: never touch `.system`, `builtin/skills`, `.orca-skill-digests`, `.git`, or `node_modules`.
3. **Quarantine retired items (never `rm -rf`)**: move them into `~/.zerobloat/quarantine/<YYYYMMDD-HHMMSS>/` recording `originalPath`, `type`, and `symlinkTarget` in `manifest.json` (for symlinks, record the target string in the manifest before unlinking so the real target stays intact).
4. **Apply approved edits/merges** and re-check any factual path references immediately before writing.
5. **Re-run the scanner** (`node <skill-dir>/scripts/scan.mjs --json`) and present the **Before vs After Scorecard** (always-on tokens, unique skills, duplicates, collisions, dead paths, broken symlinks).
6. **Print exact undo commands** for both restoring quarantined items and rolling back the backup snapshot. Remind the user to observe normal work for ~7 days before ever permanently purging quarantined items.
