# 018 · Screen: using boss pieces

Status: draft
Type: screen

## Problem
Boss pieces give the party an extra move each round, beside the heroes’ actions, and then recharge. They are in the same plain list as the bag, and their targets are picked from lines of text instead of from the board.

Phil has said that the game should say only what will happen, that text belongs on tap and never over the creatures, and that anything limiting a hero shows on their picture.

Phil said on 2027-01-02: "the other items should have limited individual slots. let's say six of those slots plus unlimited resources." Boss pieces and artifacts share the six.

## What the player needs to know, and when

| When | Fact |
| --- | --- |
| While planning | Which pieces the party has, and which are ready |
| While planning | For a resting one, the turn it is ready |
| While planning | For one with a limit, such as Drinking seed, that it is used up until the next fight |
| While picking | Which lanes, creatures or heroes it can go on |
| While planning | What each planned piece will do, and how to drop it |
| While planning | Creatures that traded places stand where they will be hit |
| On tap | Whether a once-a-fight artifact, such as Curled quill, is used up |
| On tap | What the piece does, the harm included for a mixed one |
| When a hero cannot act next round | On their picture: a mark, fainter while only planned |

## Values and where they are
`b` is the battle with this plan, `p` is `preview(b)` from `src/combat.ts`, `g` is `b.gear`, and `t` is the run from `src/trip.ts`.

| Value | In the code |
| --- | --- |
| An item's name and text | `itemOf(g, id).name`, `itemText(itemOf(g, id))` |
| Pieces owned | `g.pieces`, and `pieceWait(b, id)` for the rounds left. `Infinity` means used up this fight |
| Uses left of a once-a-fight artifact | `unused(g, itemOf(g, id), id + ':' + hero)` in `src/gear.ts` |
| Planned this round | `b.plan.uses` |
| Every legal target | `useOptions(b, id)`. What the fields mean is beside `Use` in `src/gear.ts` |
| Kind of target | `acting(g, { id }).target` |
| Add one, drop one | `usePiece(b, use)`, `dropPiece(b, id)` |
| The board as it will stand | `arrange(b)`, which `Board` already draws |
| A hero who cannot act now, or next round | `g.bound[hero]`, `p.bound[hero]` |

## What draws it today
- `src/GearSheet.tsx`: the list, and `aimed`, which puts a target into words.
- `src/screen/HeroRow.tsx`: reuses the stun stars for a hero who cannot act.

Shared files it may touch: `src/Board.tsx`.

## Limits
- Everything fits a 360 × 640 phone with touch targets of 44 pixels or more.
- Screen reader text keeps the full details.
- Rules, numbers and item names do not change. Item text lives in `src/items.ts`, so ask Claude Code for a change there.
- `npm run touch` still passes. `tools/touch/trip.mjs` plays a whole run and may need new selectors.
- A party has up to 3 pieces in a normal run, in the same six slots as its artifacts. The gear lab can give more.
- Moving creatures drops earlier picks of a lane, by rule.
- Pictures come from request 015.

## Done when
- [ ] Phil approved a screenshot of a working version.
- [ ] A player can read each fact above at 360 × 640.
- [ ] `npm test`, `npm run build` and `npm run touch` pass.
- [ ] `Status:` in this file is `done`.
