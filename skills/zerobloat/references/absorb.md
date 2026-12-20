# Absorb (`吸收`): Incremental-Only Ingestion

Goal: evaluate a new article, URL, gist, or competing skill and fold in **only net-new, non-redundant value** — so learning never makes the environment bloat again.

## 1. Extract Atomic Candidate Rules

Ingest the source (URL, pasted text, local file, or 1–N candidate `SKILL.md` files). Before comparing, strip:
- Narratives, anecdotes, hype, and marketing claims
- Persona role-play ("You are a world-class X")
- Generic basics modern models already follow without prompting

Rewrite what remains as a numbered list of **atomic, actionable, falsifiable rules** (one behavior per bullet).

## 2. Locate Overlapping Existing Assets

Run the scanner to get the current index without loading everything:

```bash
node <skill-dir>/scripts/scan.mjs --json
```

Match the candidate's domain and keywords against `skills[].name`, `skills[].description`, and `rules[].paths`. Read **only the top 2–4 closest existing files** (not the whole library).

## 3. Build the Claim-by-Claim Delta Table

Evaluate every extracted candidate rule honestly against existing files:

| # | Candidate Rule | Already Covered By | Conflicts With | Net-New Value |
|---|---|---|---|---|
| 1 | Verify claims against repo files | `doc-rules/SKILL.md:12` | — | None (duplicate) |
| 2 | Check `lstat` before `realpath` on symlinks | — | — | High (prevents loop) |
| 3 | Always write verbose summaries | `AGENTS.md:4` ("keep concise") | Direct conflict | Negative (reject) |

Do not inflate value. If a rule is vague or redundant, mark **None**.

## 4. 4-Way Verdict Gate

Choose the **smallest** action justified by the delta table:

| Verdict | When to Use | Action |
|---|---|---|
| **Reject** | Zero net-new value (or conflicts with a stronger rule) | Tell the user why in 2 lines; write nothing |
| **Incremental Patch** *(preferred)* | 1–5 genuinely new bullets belong inside an existing skill or rule | Edit the existing file; keep `SKILL.md` lean (push detail to `references/` if >80–150 lines) |
| **Supersede** | Candidate strictly replaces an existing overlapping skill/rule | Run the **Lossless Gate** from `references/slim.md`, draft the replacement, quarantine the old one (never hard-delete) |
| **Create New** | Genuinely uncovered domain with recurring reuse value | Draft a tight SDO-compliant skill (`name`, trigger-only `description`, concise body, optional `references/`). Check `scan.mjs` afterwards to confirm zero trigger overlap |

If the candidate came from an external repo, check its license first: compatible license (`MIT`, `Apache-2.0`, `BSD`, `ISC`) may be adapted with credit; **no license = learn ideas only, never copy text**.

## 5. Optional Real-Task Check

For high-stakes or conflicting rules, propose a quick side-by-side test on 1–2 of the user's real tasks (with the rule vs without it) before committing it permanently.

## 6. Confirm, Apply & Loop Into Sync

1. Show the Delta Table, chosen Verdict, and exact proposed diff (plus backup path).
2. **Stop for explicit user confirmation.**
3. After approval: snapshot affected files to `~/.zerobloat/backups/<timestamp>/`, apply the edit (prefer editing the canonical Vault copy if `~/.zerobloat/vault/` exists), and re-run `node <skill-dir>/scripts/scan.mjs --json` to verify zero new collisions, overlaps, or oversized warnings.
4. If the user maintains a private GitHub vault (`references/sync.md`), offer to run the desensitization gate and sync the update.
