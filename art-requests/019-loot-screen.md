# 019 · Screen: loot, and choosing what to take

Status: draft
Type: screen

## Problem
A creature's drop is a surprise. Phil said on 2027-01-02: "we shouldn't say in advance what an enemy drops. that should be the surprising dopamine rush after you kill it." The draft of this screen made before that shows loot ahead of a fight, so take that part out.

When a creature falls in a full run, the player should get that rush. Afterwards they may have to leave things behind, then choose a boss piece and an artifact. These are plain lists of text today.

Phil has said that the game should say only what will happen, that text belongs on tap and never over the creatures, and that anything limiting a hero shows on their picture.

## What the player needs to know, and when

| When | Fact |
| --- | --- |
| Before a fight | Which creatures wait there. Never what they drop |
| The moment a creature falls | What it dropped, as a reveal. It joins the bag when the fight ends |
| After the fight | Everything found, on the first page that follows |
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
| What a fallen creature dropped | `dropsOf(foe)` in `src/trip.ts`, empty until it falls and for one that ran |
| What the last fight left | `t.found` |
| Bag and its room | `t.bag`, `bagRoom(t)` |
| On offer | `t.offers` |
| Where an artifact can go | `artifactHomes(t, id)` |
| Good, mixed or cursed | `temper` on the item |
| The choices | `enter`, `packBag`, `takePiece` and `takeArtifact` in `src/trip.ts` |

## What draws it today
- `src/TripView.tsx`: every page. `src/styles/gear.css`: its styles.
- The reveal is a placeholder: a "Dropped:" line in the hint at the bottom of the board, made in `src/App.tsx`.
- `lootAhead(t)` is for the test lab's report. No player screen reads it.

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
