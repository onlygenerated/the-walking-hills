# Shared workflow
Read HANDOFF.md, ROADMAP.md and DECISIONS.md. Fetch origin and check status before editing. Check [File owners](#file-owners) before changing a file that is not yours. Start from develop and use codex or claude for independent previews. Merge develop into your branch before pushing, preserving other work. Open a PR into develop. Promote tested work to main after owner approval. Never force-push shared branches.
Run npm ci on a fresh checkout, npm test and npm run build. For controls, run npm run touch and inspect the 360 × 640 screenshots. Update HANDOFF.md with changes, checks and unresolved issues. Keep private data out of this public repo.
When telling Phil a PR is ready for review, include a playable preview link or another way to test it, plus brief steps to reach the change.

## Who does what
- **Codex** owns artwork, screens and how the interface looks and feels: layout, labels, icons, how information is shown, and the wording on screen.
- **Claude Code** owns fight rules, creature behavior, balance and tests.
- **Phil** sets direction, picks looks and approves merges.

When a Claude Code feature needs something new on screen, Claude Code does not design it. It makes the values available, shows them in the plainest way that lets the feature be tested, and adds a screen request for Codex in the same PR. The request says what the player needs to know and when, and leaves the look to Codex. Claude Code can still fix something on screen that is broken.

## File owners
- **Codex:** `src/screen/` (the parts of the board, with labels in `words.ts` and hints and tap messages in `messages.ts`), `src/styles/`, `src/ActionStrip.tsx`, `src/Icon.tsx`, `src/useFormationDrag.ts`, `src/assets.ts` and art. Also `src/GearSheet.tsx`, `src/TripView.tsx` and `src/styles/gear.css`, which hold plain placeholders until requests 017 to 020.
- **Claude Code:** `src/combat.ts`, `src/foes.ts`, `src/creatures.ts`, `src/traits.ts`, `src/faces.ts`, `src/skirmish.ts`, `src/run.ts`, `src/random.ts`, `src/items.ts`, `src/gear.ts`, `src/trip.ts`, `src/lab/` (the testing lab, which Codex may restyle on request), `tests/`, and `tools/` apart from the touch checks.
- **Shared:** `src/Board.tsx`, `src/App.tsx`, the touch checks (`tools/touch.mjs`, `tools/touch-skirmish.mjs`, `tools/touch/`) and anything not listed here. The workflow docs are shared too, but small edits to them do not need to wait.

Rules for both:
- Claude Code puts new values in its own files and adds only a minimal placeholder to a Codex file. Codex does not change rules files. Creature, stance and action names are in rules files, so Codex asks for those changes.
- Name the shared files you touch in the PR, and in the request if there is one. A Claude Code PR also names any Codex file it puts a placeholder in, and that file counts as shared until the PR merges.
- Only one open PR at a time may change a shared file. Check the open PRs first. If one already changes it, wait for it to merge or build on its branch.
- Put something new in its own file when it has its own job, such as one touch check file per fight.

## Art and screen requests
Art and screen requests share one numbered queue in `art-requests/`, one file each. See [art-requests/README.md](art-requests/README.md). A screen request says `Type: screen`.

**Claude Code, adding a request:** a PR that adds a new creature also adds its art request, and is not finished without it. The request never gets its own PR then. Do the same when any other feature needs art: copy `art-requests/TEMPLATE.md` to `art-requests/NNN-short-name.md` with the next free number. Fill in every field so it makes sense without the chat it came from, and keep `Status: todo`. For a screen, copy `art-requests/SCREEN-TEMPLATE.md` instead. Codex sees it once it is in `develop`. Do not wait for the art or the screen design to build the feature.

**Codex, "do the next art job" or "do the next art request":** images are costly, so draft before the final. This covers screen requests too. Read only this section, art-requests/README.md, the request and the references it names. Fetch, merge `origin/develop` into `codex`, and take the lowest-numbered request that is not `done`. Do that one only.
- `Status: todo`, screen request: follow [Screen requests](art-requests/README.md#screen-requests). The draft is a screenshot of a quick working version, not a generated image.
- `Status: todo`, art request: make one small, low-quality sheet of 3 or 4 looks, set `Status: draft`, commit, push to `codex` and stop. No PR and no tests for a draft.
- `Status: draft`: say it is waiting for Phil's choice and stop. Make no image.
- `Status: picked B` (or Phil has just named a look): make one full-size final from it (for a screen, finish the working version), with one fix round before asking Phil again.

If there is none, say so. If a request is unclear or cannot be met, ask, and leave its status as it is.

**Marking it done:** in the same commit as the final art or screen, set `Status: done`. Open one PR into `develop` with the finished art and name the request number.

## Tropes to avoid
Before naming, writing, drawing or designing anything new, read the [game tropes list](https://github.com/onlygenerated/game-experiments/blob/main/docs/game-tropes.md) ([plain text](https://raw.githubusercontent.com/onlygenerated/game-experiments/main/docs/game-tropes.md)). It is the canonical copy, so don't copy it here. If something new matches it, pick something else or say in the PR why this game needs it. Don't rename anything already in the game because of it; Phil decides that.

General guidance for all of Phil's games lives in the [game-experiments docs](https://github.com/onlygenerated/game-experiments/blob/main/docs/README.md) ([plain text](https://raw.githubusercontent.com/onlygenerated/game-experiments/main/docs/README.md)): design, development, mechanics we've tried and lessons from playtests. Read the index, then only the pages your task needs. Link to those pages, don't copy them here. Where they differ from this repo's own files, this repo's files win. When a playtest here teaches something useful for other games, say so in the PR so it can be added to the lessons page there.
