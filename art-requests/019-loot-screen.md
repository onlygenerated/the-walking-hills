# 019 · Screen: loot, and choosing what to take

Status: draft
Type: screen

## Problem
Before each fight of a full run the player sees what the creatures carry. Afterwards they may have to leave things behind, then choose a boss piece and an artifact. These are plain lists of text today.

Phil has said that the game should say only what will happen, that text belongs on tap and never over the creatures, and that anything limiting a hero shows on their picture.

## What the player needs to know, and when

| When | Fact |
| --- | --- |
| Before a fight | Which creatures wait there, and what each carries |
| Before a fight | That a creature scared off takes its loot with it |
| Before a fight | What the party already has |
| When the bag is too full | How many to leave, and what each one is worth keeping for |
| After a boss | Up to 3 of its pieces, and how long each rests |
| After a boss, and some small fights | Up to 3 artifacts, and which are mixed or cursed |
| Choosing an artifact | Where it can go: the party, a hero or one action |
| Always | That taking none is allowed |

## Values and where they are
`b` is the battle with this plan, `p` is `preview(b)` from `src/combat.ts`, `g` is `b.gear`, and `t` is the run from `src/trip.ts`.

| Value | In the code |
| --- | --- |
| An item's name and text | `tuned(t.settings.tuning)[id].name`, `itemText(...)` |
| Which page | `t.mode`: `ahead`, `bag`, `piece` or `artifact` |
| Creatures and their loot | `lootAhead(t)` |
| What the last fight left | `t.found` |
| Bag and its room | `t.bag`, `bagRoom(t)` |
| On offer | `t.offers` |
| Where an artifact can go | `artifactHomes(t, id)` |
| Good, mixed or cursed | `temper` on the item |
| The choices | `enter`, `packBag`, `takePiece` and `takeArtifact` in `src/trip.ts` |

## What draws it today
- `src/TripView.tsx`: every page. `src/styles/gear.css`: its styles.
- Nothing says yet that a runner takes its loot with it.

Shared files it may touch: `src/App.tsx`.

## Limits
- Everything fits a 360 × 640 phone with touch targets of 44 pixels or more.
- Screen reader text keeps the full details.
- Rules, numbers and item names do not change. Item text lives in `src/items.ts`, so ask Claude Code for a change there.
- `npm run touch` still passes. `tools/touch/trip.mjs` plays a whole run and may need new selectors.
- An artifact can have up to 18 places to go. The list scrolls today.
- Pictures come from requests 014 to 016.

## Done when
- [ ] Phil approved a screenshot of a working version.
- [ ] A player can read each fact above at 360 × 640.
- [ ] `npm test`, `npm run build` and `npm run touch` pass.
- [ ] `Status:` in this file is `done`.
