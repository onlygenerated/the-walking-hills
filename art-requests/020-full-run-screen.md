# 020 · Screen: the full run

Status: draft
Type: screen

## Problem
The full run is meant to become the main way to play, but on the title screen it is one small button among the single fights. Between fights there is no sense of how far the party has come, and the end page is a list.

Phil has said that the game should say only what will happen, that text belongs on tap and never over the creatures, and that anything limiting a hero shows on their picture.

Phil said on 2027-01-02: "we shouldn't say in advance what an enemy drops. that should be the surprising dopamine rush after you kill it." No page of the run shows a drop before its creature falls. Request 019 has the reveal.

Resources now stack with counts, and boss pieces and artifacts share six slots. Requests 017 and 019 have Phil's words. Show both the same way here.

## What the player needs to know, and when

| When | Fact |
| --- | --- |
| On the title screen | The full run, and whether one is in progress |
| Between fights | Which of the seven fights is next, and which are bosses |
| Before the giant | Stitch and Caller join, having fled the giant from another land |
| At the end | How far the run got, rounds per fight, and the gear it was played with |

## Values and where they are
`b` is the battle with this plan, `p` is `preview(b)` from `src/combat.ts`, `g` is `b.gear`, and `t` is the run from `src/trip.ts`.

| Value | In the code |
| --- | --- |
| The seven fights | `stops`, `stopName(stop)` and `bosses` |
| Which is next | `t.at`, counted from 0 |
| Finished fights | `t.lengths`, the rounds each took |
| Won or lost | `t.mode` |
| Gear | `t.pieces`, `t.artifacts`, `stacks(t.bag)`, and `carryOf(t.settings).slots` |

## What draws it today
- `src/App.tsx`: the title button. `src/TripView.tsx`: the page before each fight and the end page. Their words are placeholders.
- `src/screen/Creatures.tsx`: Slipped Bank, the fifth fight, shows Glowcap Hollow's background. If request 013's look suits it, paint it one too.

- `src/App.tsx` and `src/styles/gear.css`: a "Test lab" link beside Field notes and Sound, which opens the testing page at `?lab`. It is for Phil, not for players. It can move or shrink, and stays reachable.

Shared files it may touch: `src/App.tsx`.

## Limits
- Everything fits a 360 × 640 phone with touch targets of 44 pixels or more.
- Screen reader text keeps the full details.
- Rules, numbers and item names do not change. Item text lives in `src/items.ts`, so ask Claude Code for a change there.
- `npm run touch` still passes. `tools/touch/trip.mjs` plays a whole run and may need new selectors.
- The single fights and the journey stay on the title screen.

## Done when
- [ ] Phil approved a screenshot of a working version.
- [ ] A player can read each fact above at 360 × 640.
- [ ] `npm test`, `npm run build` and `npm run touch` pass.
- [ ] `Status:` in this file is `done`.
