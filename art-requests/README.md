# Art requests

One file per request. Claude Code writes them and Codex makes the art: a cheap draft first, then one final once Phil has picked a look. See [AGENTS.md](../AGENTS.md#art-requests) for the short version.

- **Name:** `NNN-short-name.md`, such as `001-title-banner.md`. Take the next free number. Numbers are never reused or changed.
- **Order:** the lowest number goes first.
- **Status:** the first line under the title, one of the four below.
- **Next:** the lowest-numbered request that is not `done`.

## Status

| Status | Meaning | What "do the next art request" does |
| --- | --- | --- |
| `todo` | Not started. | Makes the draft sheet, then stops. |
| `draft` | A draft sheet is waiting for Phil's choice. | Says a draft is waiting, names the request and the sheet, and stops. |
| `picked B` | Phil chose look B, and the final is not delivered. | Makes the final from look B. |
| `done` | The art is delivered. | Moves to the next number. |

A waiting draft holds the queue, so no later request starts until Phil has chosen. Phil can still ask for a request by number.

To list what is not finished:

```sh
grep '^Status: \(todo\|draft\|picked\)' art-requests/[0-9]*.md
```

## Spending less

Making images uses far more of Codex's allowance than other work, so make as few and as small as the job allows.

1. **Draft first.** Make one small, low-quality sheet with 3 or 4 looks side by side, labelled A, B, C and D. It is one image, never a separate image per look. Save it as `art-requests/drafts/NNN-short-name.png`, set `Status: draft`, commit and push to `codex`, and show it to Phil.
2. **Phil picks.** Stop after the draft. Do not start the final until Phil names a look. When Phil does, change the status to `picked` and the letter.
3. **One final.** Make a single full-size image from the chosen look. You get one fix round. If it still misses something under "Done when", show Phil and ask before making another image, and leave the status at `picked`.
4. **Group small things.** Put all the creatures for one fight on one sheet, in one request, the way the five heroes share `expedition.png`.
5. **Stay narrow.** Open only AGENTS.md, this file, the request and the references it names. This replaces the reading list at the top of AGENTS.md. A draft needs no `npm ci`, tests, build or HANDOFF.md update. Run the checks once the final art is hooked up.
6. **Lighter model.** Use a smaller model for resizing, cropping and hooking art into the game. If you cannot switch models yourself, say so to Phil before that step.

The image tool may not follow a size or quality request exactly. Check the size of each file it returns, and do not make a new image only to get a smaller draft.

Start each request from [TEMPLATE.md](TEMPLATE.md).
