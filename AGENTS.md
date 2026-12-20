# AGENTS.md

You are working on **ZeroBloat**: a living skill library that makes AI agents' rules shorter as models get stronger.

Before any work, read in order:
1. `docs/PROJECT.md` — what we build and why
2. `docs/CONSTITUTION.md` — non-negotiable rules
3. `docs/WORKFLOW.md` — SDD + TDD process
4. The current spec under `specs/`

Hard rules (details in the constitution):
- No production code without an **Approved** spec (SDD).
- No production code without a **failing test first** (TDD).
- Reuse before building; record reuse in `docs/REUSE.md`. No license = do not copy.
- Read-only by default. Any write to user files: diff → confirm → backup → rollback.
- Tests never touch the real home directory.
- Library skills: ≤80 lines, no persona role-play.
- Internal docs in Chinese; code, comments and commits in English (Conventional Commits).
- The owner decides direction and taste. When unsure, ask. Do not expand scope.
