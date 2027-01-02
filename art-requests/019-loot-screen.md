# 019 · Screen: loot, and taking or swapping

Status: draft
Type: screen

## Problem
A creature's drop is a surprise. Phil said on 2027-01-02: "we shouldn't say in advance what an enemy drops. that should be the surprising dopamine rush after you kill it." The draft of this screen made before that shows loot ahead of a fight, so take that part out.

When a creature falls in a full run, the player should get that rush, when there is a drop: a small creature drops something 1 time in 3, a boss always does. After the fight they may choose a boss piece and an artifact. These are plain lists of text today.

Phil said on 2027-01-02, after playing: "it's especially strange to ask the player which loot they want to leave instead of which to take" and "it's unclear to me so far what happens when there is not room in the bag and they are offered new loot. do they have the option to drop or swap out?" So no page asks what to leave any more, and the draft's page for that should go. Resources always go in the bag. Boss pieces and artifacts share six slots. When all are full and a new one is offered, the player swaps one out for it or keeps what they have.

Phil has said that the game should say only what will happen, that text belongs on tap and never over the creatures, and that anything limiting a hero shows on their picture.

## What the player needs to know, and when

| When | Fact |
| --- | --- |
| Before a fight | Which creatures wait there. Never what they drop |
| The moment a creature falls | What it dropped, as a reveal. It joins the bag when the fight ends |
| After the fight | Everything found, on the first page that follows |
| Before a fight | What the party already has |
| After the fight, rarely | A resource that stayed behind, because the party already has 5 of it |
| After a boss | Up to 3 of its pieces, and how long each rests |
| After a boss, and some small fights | Up to 3 artifacts, and which are mixed or cursed |
| Choosing an artifact | Where it can go: the party, a hero or one action |
| With all six slots full | That taking it means giving one up, and what the new one and each of the six do, so they can be compared |
| Always | That taking none, or keeping all six, is allowed |

## Values and where they are
`b` is the battle with this plan, `p` is `preview(b)` from `src/combat.ts`, `g` is `b.gear`, and `t` is the run from `src/trip.ts`.

| Value | In the code |
| --- | --- |
| An item's name and text | `tuned(t.settings.tuning)[id].name`, `itemText(...)` |
| Which page | `t.mode`: `ahead`, `piece` or `artifact` |
| What a fallen creature dropped | `dropsOf(foe)` in `src/trip.ts`, empty until it falls and for one that ran |
| What the last fight left, and what stayed behind | `t.found`, `t.tooMany` |
| Resources as stacks, and the most of each | `stacks(t.bag)`, `carryOf(t.settings).stack` |
| What is in the slots, how many there are, whether all are full | `slotted(t)`, `carryOf(t.settings).slots`, `isFull(t)` |
| On offer | `t.offers` |
| Where an artifact can go | `artifactHomes(t, id)` |
| Good, mixed or cursed | `temper` on the item |
| The choices | `enter`, `takePiece(t, id, out)` and `takeArtifact(t, pick, out)` in `src/trip.ts`. `out` is the one given up, needed when `isFull(t)` and refused otherwise |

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
- An artifact can have up to 18 places to go. With six full slots, the same page also holds six things to give up. The list scrolls today.
- Pictures come from requests 014 to 016.

## Done when
- [ ] Phil approved a screenshot of a working version.
- [ ] A player can read each fact above at 360 × 640.
- [ ] `npm test`, `npm run build` and `npm run touch` pass.
- [ ] `Status:` in this file is `done`.
