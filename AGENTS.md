# Shared workflow
Read HANDOFF.md, ROADMAP.md and DECISIONS.md. Fetch origin and check status before editing. Coordinate overlapping files in GitHub Issues. Start from develop and use codex or claude for independent previews. Merge develop into your branch before pushing, preserving other work. Open a PR into develop. Promote tested work to main after owner approval. Never force-push shared branches.
Run npm ci on a fresh checkout, npm test and npm run build. For controls, run npm run touch and inspect the 360 × 640 screenshots. Update HANDOFF.md with changes, checks and unresolved issues. Keep private data out of this public repo.
When telling Phil a PR is ready for review, include a playable preview link or another way to test it, plus brief steps to reach the change.

## Art requests
Requests live in `art-requests/`, one file each. See [art-requests/README.md](art-requests/README.md).

**Claude Code, adding a request:** when a feature needs art, copy `art-requests/TEMPLATE.md` to `art-requests/NNN-short-name.md` with the next free number. Fill in every field so it makes sense without the chat it came from, and keep `Status: todo`. Codex sees it once it is in `develop`. Do not wait for the art to build the feature.

**Codex, "do the next art request":** images are costly, so draft before the final. Read only this section, art-requests/README.md, the request and the references it names. Fetch, merge `origin/develop` into `codex`, and take the lowest-numbered request that is not `done`. Do that one only.
- `Status: todo`: make one small, low-quality sheet of 3 or 4 looks, set `Status: draft`, commit, push and stop. No tests for a draft.
- `Status: draft`: say it is waiting for Phil's choice and stop. Make no image.
- `Status: picked B` (or Phil has just named a look): make one full-size final from it, with one fix round before asking Phil again.

If there is none, say so. If a request is unclear or cannot be met, ask, and leave its status as it is.

**Marking it done:** in the same commit as the final art, set `Status: done`. Open a PR into `develop` and name the request number.
