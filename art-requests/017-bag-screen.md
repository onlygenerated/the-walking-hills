# 017 · Screen: the bag and spending a resource

Status: draft
Type: screen

## Problem
In a full run the party carries resources and spends them on a hero’s action, several on one action if they like. Today a **Bag** button opens a plain list that covers the board, so the player cannot see the forecast change while spending, and nothing on the board shows what was spent.

Phil has said that the game should say only what will happen, that text belongs on tap and never over the creatures, and that anything limiting a hero shows on their picture.

## What the player needs to know, and when

| When | Fact |
| --- | --- |
| While planning | What is in the bag, and how many of each |
| While planning | Which planned actions a resource fits |
| While planning | Which resources are on which action, and how to take them back |
| While planning | The forecast changing as each one is added |
| On tap | What the resource does, the harm included for a mixed one |
| After a Glow gland | The stance that creature takes after this round |

## Values and where they are
`b` is the battle with this plan, `p` is `preview(b)` from `src/combat.ts`, `g` is `b.gear`, and `t` is the run from `src/trip.ts`.

| Value | In the code |
| --- | --- |
| An item's name and text | `itemOf(g, id).name`, `itemText(itemOf(g, id))` |
| In the bag, less what is planned | `unspent(b)` |
| Spent this round | `b.plan.spends`, a list of `{ id, hero }` |
| Whether it fits an action | `fits(id, face)` |
| Add one, take one back | `spend(b, id, hero)`, `unspend(b, index)` |
| Good, mixed or cursed | `itemOf(g, id).temper` |
| What a Glow gland shows | the `seen` lines passed to `Board` |

## What draws it today
- `src/GearSheet.tsx`: the whole sheet. `src/Board.tsx`: the Bag button and the count beside it.
- `src/styles/gear.css`: its styles.

Shared files it may touch: `src/Board.tsx`.

## Limits
- Everything fits a 360 × 640 phone with touch targets of 44 pixels or more.
- Screen reader text keeps the full details.
- Rules, numbers and item names do not change. Item text lives in `src/items.ts`, so ask Claude Code for a change there.
- `npm run touch` still passes. `tools/touch/trip.mjs` plays a whole run and may need new selectors.
- The bag holds 6, or 9 with Seed pouch.
- Pictures come from request 014. Design with plain shapes until they exist.

## Done when
- [ ] Phil approved a screenshot of a working version.
- [ ] A player can read each fact above at 360 × 640.
- [ ] `npm test`, `npm run build` and `npm run touch` pass.
- [ ] `Status:` in this file is `done`.
