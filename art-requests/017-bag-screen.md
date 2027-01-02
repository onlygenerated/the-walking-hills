# 017 · Screen: the bag and spending a resource

Status: draft
Type: screen

## Problem
In a full run the party carries resources and spends them on a hero’s action, several on one action if they like. Today a **Bag** button opens a plain list that covers the board, so the player cannot see the forecast change while spending, and nothing on the board shows what was spent.

Phil has said that the game should say only what will happen, that text belongs on tap and never over the creatures, and that anything limiting a hero shows on their picture.

Phil said on 2027-01-02, after playing: "the bag should be able to hold unlimited resources, which stack in counts. the other items should have limited individual slots. let's say six of those slots plus unlimited resources. maybe we cap the total stack for each resource." The draft of this screen was made before that, when the bag held 6 single things.

## What the player needs to know, and when

| When | Fact |
| --- | --- |
| While planning | Each resource as one stack with its count |
| On tap | That the party can hold 5 of each |
| While planning | The six slots, shared by boss pieces and artifacts, and how many are in use |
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
| In the bag, less what is planned | `unspent(b)`, and `stacks(...)` in `src/trip.ts` turns it into `{ id, n }` |
| The most of one resource, and the slots | `carryOf(t.settings).stack` and `.slots`. Read them, because the lab can change both |
| What is in the slots | `g.pieces` and `g.artifacts` |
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
- There are 20 kinds of resource and no limit on how many kinds are held, so the stacks may need to scroll. A run finds about 8 resources in all and spends most of them, so there are rarely many at once.
- Pictures come from request 014. Design with plain shapes until they exist.

## Done when
- [ ] Phil approved a screenshot of a working version.
- [ ] A player can read each fact above at 360 × 640.
- [ ] `npm test`, `npm run build` and `npm run touch` pass.
- [ ] `Status:` in this file is `done`.
