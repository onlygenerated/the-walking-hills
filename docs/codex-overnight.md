# Codex: morning drafts

For one timed run, while Phil is asleep. Work from top to bottom. **Drafts only, never finals. Push drafts to the `codex` branch. Merge nothing into `develop`, `main` or `claude`.**

Nobody can answer questions during this run. If a job is unclear or blocked, write one line about it in the summary and go on to the next job.

## Set up
1. `git fetch origin`, then check out `codex` and merge `origin/develop` into it.
2. Read the requests from the `claude` branch, because the newest are only there: `git show origin/claude:art-requests/011-strangler-orchid.md`. Read [art-requests/README.md](../art-requests/README.md) the same way. To see a picture or file a request names that is not on `codex`, use a second folder: `git worktree add --detach ../hills-claude origin/claude`.
3. Do not merge `claude` into `codex`.

## Rules for this run
- A waiting draft normally holds the queue. **For this run only, it does not.** Finish a draft, then start the next job.
- Skip a job if `art-requests/drafts/` on `codex` already has a picture with its number.
- **Art request:** one small, low-quality sheet, as its "Draft size" says. One image per request, no second try unless the file is unusable.
- **Screen request:** generate no image. Build a quick working version in the `../hills-claude` folder, take one screenshot at 360 × 640, and save the code change beside it as a patch: `git -C ../hills-claude diff --output="$PWD/art-requests/drafts/NNN-short-name.patch"`. Then reset that folder before the next job. Push no code.
- Save every draft as `art-requests/drafts/NNN-short-name.png`, with the letters the request asks for painted on or beside each look.
- Leave the `Status:` lines alone. Most of these files are changing on `claude`. The summary below takes their place.
- Commit and push to `codex` after each job, so a run cut short loses nothing. No PR, no tests, no HANDOFF.md update.
- If your allowance is running low, finish the job in hand, write the summary and stop.

## Jobs, most useful first

| Order | Request | Draft to make |
| --- | --- | --- |
| 1 | [007](../art-requests/007-vine-snake.md) Vine snake | One sheet, looks A, B, C |
| 2 | [011](../art-requests/011-strangler-orchid.md) Strangler orchid and roots | One sheet, looks A, B, C |
| 3 | [013](../art-requests/013-skirmish-backgrounds.md) Four fight backgrounds | One sheet, looks A, B, C |
| 4 | [009](../art-requests/009-facing-beetle-puffcap.md) Beetle and puffcap, facing the player | One sheet, one version, A |
| 5 | [010](../art-requests/010-facing-moss-boar.md) Moss boar, facing the player | One sheet, one version, A |
| 6 | [012](../art-requests/012-orchid-healing-screen.md) Screen: the orchid being fed | One screenshot, A, and its patch |
| 7 | [008](../art-requests/008-vine-snake-screen.md) Screen: the vine snake | One screenshot, A, and its patch |

## Finish with a summary
Write `art-requests/drafts/README.md` on `codex`, update it after each job, and repeat it as your last message. Keep it short:

- Ready for Phil to pick: one line each, with the request number, a link to the picture and the letters to choose from.
- Not done: the request number and why.
- Nothing else. Phil then answers with a number and a letter, such as "007 B".
