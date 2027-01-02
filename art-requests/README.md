# Art and screen requests

One file per request. Claude Code writes them and Codex does them: a cheap draft first, then one final once Phil has picked a look. Art and screen requests share one queue, so "do the next art job" (or "request") covers both. A PR that adds a new creature also adds its art request. Codex opens one PR, with the finished work; a draft is only pushed to `codex`. See [AGENTS.md](../AGENTS.md#art-and-screen-requests) for the short version.

- **Name:** `NNN-short-name.md`, such as `001-title-banner.md`. Take the next free number. Numbers are never reused or changed.
- **Order:** the lowest number goes first.
- **Status:** the first line under the title, one of the four below.
- **Next:** the lowest-numbered request that is not `done`.

## Open requests
In queue order. Update this table when a request is added or its status changes. The status line in each file is the one that counts.

| Number | What it is | Status | Phil still picks a look? |
| --- | --- | --- | --- |
| [007](007-vine-snake.md) | Painted vine snake, four poses | [draft](https://github.com/onlygenerated/the-walking-hills/blob/codex/art-requests/drafts/007-vine-snake.png) | Yes |
| [008](008-vine-snake-screen.md) | Screen: the vine snake and hero marks | [draft](https://github.com/onlygenerated/the-walking-hills/blob/codex/art-requests/drafts/008-vine-snake-screen.png) | Yes, from a screenshot |
| [009](009-facing-beetle-puffcap.md) | Beetle and puffcap facing the player, with sleeping poses | [draft](https://github.com/onlygenerated/the-walking-hills/blob/codex/art-requests/drafts/009-facing-beetle-puffcap.png) | Approves one version |
| [010](010-facing-moss-boar.md) | Moss boar facing the player, with a sleeping pose | [draft](https://github.com/onlygenerated/the-walking-hills/blob/codex/art-requests/drafts/010-facing-moss-boar.png) | Approves one version |
| [011](011-strangler-orchid.md) | Painted orchid and feeding root, sleeping poses included | [draft](https://github.com/onlygenerated/the-walking-hills/blob/codex/art-requests/drafts/011-strangler-orchid.png) | Yes |
| [012](012-orchid-healing-screen.md) | Screen: the orchid being fed | [draft](https://github.com/onlygenerated/the-walking-hills/blob/codex/art-requests/drafts/012-orchid-healing-screen.png) | Yes, from a screenshot |
| [013](013-skirmish-backgrounds.md) | Backgrounds for four skirmishes | [draft](https://github.com/onlygenerated/the-walking-hills/blob/codex/art-requests/drafts/013-skirmish-backgrounds.png) | Yes |
| [014](014-resources.md) | Resources, 20 small pictures | [draft](https://github.com/onlygenerated/the-walking-hills/blob/codex/art-requests/drafts/014-resources.png) | Yes, one look for 014 to 016 |
| [015](015-boss-pieces.md) | Boss pieces, 20 small pictures | todo | Uses 014's look |
| [016](016-artifacts.md) | Artifacts, 20 small pictures | todo | Uses 014's look |
| [017](017-bag-screen.md) | Screen: the bag and spending a resource | [draft](https://github.com/onlygenerated/the-walking-hills/blob/codex/art-requests/drafts/017-bag-screen.png) | Yes, from a screenshot |
| [018](018-boss-pieces-screen.md) | Screen: using boss pieces | [draft](https://github.com/onlygenerated/the-walking-hills/blob/codex/art-requests/drafts/018-boss-pieces-screen.png) | Yes, from a screenshot |
| [019](019-loot-screen.md) | Screen: loot, and choosing what to take | [draft](https://github.com/onlygenerated/the-walking-hills/blob/codex/art-requests/drafts/019-loot-screen.png) | Yes, from a screenshot |
| [020](020-full-run-screen.md) | Screen: the full run | [draft](https://github.com/onlygenerated/the-walking-hills/blob/codex/art-requests/drafts/020-full-run-screen.png) | Yes, from a screenshot |

## Status

| Status | Meaning | What "do the next art request" does |
| --- | --- | --- |
| `todo` | Not started. | Makes the draft sheet, then stops. |
| `draft` | A draft is waiting for Phil's choice. | Says a draft is waiting, names the request and the sheet, and stops. |
| `picked B` | Phil chose look B, and the final is not delivered. | Makes the final from look B. |
| `done` | The art or screen is delivered. | Moves to the next number. |

A waiting draft holds the queue, so no later request starts until Phil has chosen. Phil can still ask for a request by number.

To list what is not finished:

```sh
grep '^Status: \(todo\|draft\|picked\)' art-requests/[0-9]*.md
```

## Screen requests

A screen request covers how the game looks and reads: layout, labels, icons, wording. Start it from [SCREEN-TEMPLATE.md](SCREEN-TEMPLATE.md). It has `Type: screen` under its status and follows the same numbers and statuses, with these differences.

Every screen follows these two:

- Say only what will happen. Leave out lines such as "no hit", "safe" or "no hold". Screen reader text keeps the full details.
- Anything that limits a hero's moves, such as a hold or a stun, shows on their picture.

1. **Draft.** Build a quick working version on `codex` and take a screenshot of it at 360 × 640. Do not generate an image. Save the screenshot as `art-requests/drafts/NNN-short-name.png`, label it A (B for a second option, only if it is worth building), set `Status: draft`, commit and push to `codex`, and show it to Phil. A draft needs no tests or HANDOFF.md update.
2. **Phil picks.** Stop there until Phil approves. Then set `Status: picked A` (or the letter Phil named).
3. **Finish.** Complete the screen, update the tests that read it, run `npm test`, `npm run build` and `npm run touch`, then set `Status: done` and open a PR into `develop`.

Codex may change screen code and the tests that read the screen. Fight rules, creature behavior and balance stay with Claude Code. If a screen needs a value the code does not have, say so and do not change the rules.

## How creatures are drawn

- A creature faces the player, as if looking at the heroes below it. Draw it side-on only when the pose calls for it: resting, looking away or turning.
- Every creature gets one pose per stance, plus a sleeping or resting one, as if the heroes had walked up unnoticed.
- Poses must still be told apart at game size, by outline and height.

## Spending less

These rules are for art requests. Making images uses far more of Codex's allowance than other work, so make as few and as small as the job allows.

1. **Draft first.** Unless the request says otherwise, make one small, low-quality sheet with 3 or 4 looks side by side, labelled A, B, C and D. It is one image, never a separate image per look. Save it as `art-requests/drafts/NNN-short-name.png`, set `Status: draft`, commit and push to `codex`, and show it to Phil.
2. **Phil picks.** Stop after the draft. Do not start the final until Phil names a look. When Phil does, change the status to `picked` and the letter.
3. **One final.** Make a single full-size image from the chosen look. You get one fix round. If it still misses something under "Done when", show Phil and ask before making another image, and leave the status at `picked`.
4. **Group small things.** Put all the creatures for one fight on one sheet, in one request, the way the five heroes share `expedition.png`.
5. **Stay narrow.** Open only AGENTS.md, this file, the request and the references it names. This replaces the reading list at the top of AGENTS.md. A draft needs no `npm ci`, tests, build or HANDOFF.md update. Run the checks once the final art is hooked up.
6. **Lighter model.** Use a smaller model for resizing, cropping and hooking art into the game. If you cannot switch models yourself, say so to Phil before that step.

The image tool may not follow a size or quality request exactly. Check the size of each file it returns, and do not make a new image only to get a smaller draft.

Start each art request from [TEMPLATE.md](TEMPLATE.md).
