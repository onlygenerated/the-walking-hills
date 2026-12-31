# Shared workflow
Read HANDOFF.md, ROADMAP.md and DECISIONS.md. Fetch origin and check status before editing. Coordinate overlapping files in GitHub Issues. Start from develop and use codex or claude for independent previews. Merge develop into your branch before pushing, preserving other work. Open a PR into develop. Promote tested work to main after owner approval. Never force-push shared branches.
Run npm ci on a fresh checkout, npm test and npm run build. For controls, run npm run touch and inspect the 360 × 640 screenshots. Update HANDOFF.md with changes, checks and unresolved issues. Keep private data out of this public repo.

## Art requests
Requests live in `art-requests/`, one file each. See [art-requests/README.md](art-requests/README.md).

**Claude Code, adding a request:** when a feature needs art, copy `art-requests/TEMPLATE.md` to `art-requests/NNN-short-name.md` with the next free number. Fill in every field so it makes sense without the chat it came from, and keep `Status: todo`. Codex sees it once it is in `develop`. Do not wait for the art to build the feature.

**Codex, "do the next art request":** fetch, merge `origin/develop` into `codex`, and take the lowest-numbered file with `Status: todo`. Do that one only. Read the request and open its references, make the art, and check every item under "Done when". If none is waiting, say so. If the request is unclear or cannot be met, ask, and leave it `todo`.

**Marking it done:** in the same commit as the art, change `Status: todo` to `Status: done`. Open a PR into `develop` and name the request number.
