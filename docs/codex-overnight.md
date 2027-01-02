# Codex: morning drafts

For one timed run, while Phil is asleep. Work from top to bottom. **Drafts only, never finals. Push drafts to the `codex` branch. Merge nothing into `develop`, `main` or `claude`.**

**Where it stands.** A run at 06:39 UTC on 2027-01-02 pushed a draft for all 12 jobs below, and each waits for Phil's choice. If this list is read again, the skip rule covers every one of them. When nothing is left to draft, check that `art-requests/drafts/README.md` on `codex` still lists all 12, say so and stop.

Nobody can answer questions during this run. If a job is unclear or blocked, write one line about it in the summary and go on to the next job.

## Set up
1. `git fetch origin`, then check out `codex` and merge `origin/develop` into it.
2. Read the requests from the `claude` branch, because the newest (014 to 020) are only there: `git show origin/claude:art-requests/014-resources.md`. Read [art-requests/README.md](../art-requests/README.md) the same way. To see a picture or file a request names that is not on `codex`, use a second folder: `git worktree add --detach ../hills-claude origin/claude`.
3. Do not merge `claude` into `codex`.

## Rules for this run
- A waiting draft normally holds the queue. **For this run only, it does not.** Finish a draft, then start the next job.
- Skip a job if `art-requests/drafts/` on `codex` already has a picture with its number.
- **Art request:** one small, low-quality sheet, as its "Draft size" says. One image per request, no second try unless the file is unusable.
- **Screen request:** generate no image. Build a quick working version in the `../hills-claude` folder, take one screenshot at 360 × 640, and save the code change beside it as a patch: `git -C ../hills-claude diff --output="$PWD/art-requests/drafts/NNN-short-name.patch"`. Then reset that folder before the next job. Push no code. Add the commit the patch was made from (`git -C ../hills-claude rev-parse --short HEAD`) to its line in the summary, because `claude` keeps moving.
- Save every draft as `art-requests/drafts/NNN-short-name.png`, with the letters the request asks for painted on or beside each look.
- Leave the `Status:` lines alone. Claude Code sets them to `draft` on `claude`, where most of these files are changing. A `draft` status does not stop a job here, only a picture on `codex` does.
- The numbers in the item tables of 014 to 016 may still change a little on `claude`. They do not affect a draft.
- Commit and push to `codex` after each job, so a run cut short loses nothing. No PR, no tests, no HANDOFF.md update.
- If your allowance is running low, finish the job in hand, write the summary and stop.

## Jobs, most useful first
For 017 to 020, tap **Full run** on the title screen to reach the screen. Use plain shapes where the item pictures will go.

| Order | Request | Draft to make |
| --- | --- | --- |
| 1 | [007](../art-requests/007-vine-snake.md) Vine snake | One sheet, looks A, B, C |
| 2 | [011](../art-requests/011-strangler-orchid.md) Strangler orchid and roots | One sheet, looks A, B, C |
| 3 | [013](../art-requests/013-skirmish-backgrounds.md) Four fight backgrounds | One sheet, looks A, B, C |
| 4 | [014](../art-requests/014-resources.md) The run's items | One sheet, looks A, B, C. It sets the look for 015 and 016, which get no draft |
| 5 | [009](../art-requests/009-facing-beetle-puffcap.md) Beetle and puffcap, facing the player | One sheet, one version, A |
| 6 | [010](../art-requests/010-facing-moss-boar.md) Moss boar, facing the player | One sheet, one version, A |
| 7 | [017](../art-requests/017-bag-screen.md) Screen: the bag and spending a resource | One screenshot, A, and its patch |
| 8 | [019](../art-requests/019-loot-screen.md) Screen: loot, and choosing what to take | One screenshot, A, and its patch |
| 9 | [018](../art-requests/018-boss-pieces-screen.md) Screen: using boss pieces | One screenshot, A, and its patch |
| 10 | [020](../art-requests/020-full-run-screen.md) Screen: the full run | One screenshot, A, and its patch |
| 11 | [012](../art-requests/012-orchid-healing-screen.md) Screen: the orchid being fed | One screenshot, A, and its patch |
| 12 | [008](../art-requests/008-vine-snake-screen.md) Screen: the vine snake | One screenshot, A, and its patch |

## Finish with a summary
Write `art-requests/drafts/README.md` on `codex`, update it after each job, and repeat it as your last message. Keep it short:

- Ready for Phil to pick: one line each, with the request number, a link to the picture and the letters to choose from.
- Not done: the request number and why.
- Nothing else. Phil then answers with a number and a letter, such as "007 B".
