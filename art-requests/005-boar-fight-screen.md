# 005 · Screen: the moss boar

Status: picked A
Type: screen
[Draft A at 360 × 640](drafts/005-boar-fight-screen.png)

## Problem
Mossback Wallow, the third skirmish, has a boar that fills two lanes. Its screen is the plainest that lets Phil test it: a drawn placeholder, "Blocked · dazed" on the lane card and the creature card from 004 on tap. Phil has not asked for any particular look.

On 2027-01-01 Phil said of this fight: "let's not telegraph the next charge, it gets cluttered to communicate" and "the runs at x text is still annoying how it just sits above the character instead of part of the UI". Request 004 answered the second, and the boar already uses its cards with no text floating above it. Keep it that way.

## What the player needs to know, and when

| When | Fact |
| --- | --- |
| Always | The boar fills two lanes and is one creature with one health bar |
| Always | Its stance this round: tusk swing, charge or dazed |
| While planning a swing | It hits 2 in both of its lanes and is weak to Burn |
| While planning a charge | Which lane takes the 7, and that it is weak to Pierce |
| While planning a charge | Whether this plan blocks all of it, which leaves the boar dazed next round |
| While planning a dazed round | It does not hit and every weapon does 2x |
| On tap | The same facts. It has no nerve, so it never runs |
| Before the first charge | That blocking all 7 leaves it dazed. The card from 004 does not say this today |

Do not show or hint at what the boar will do next round, except that a blocked charge leaves it dazed.

## Values and where they are
`b` is the battle, `p` is `preview(b)` from `src/combat.ts` and `id` is the boar's index.

| Value | In the code |
| --- | --- |
| Is it the boar | `b.foes[id].kind === 'boar'`. Its `kinds` entry has no `nerve` |
| Stance | `b.foes[id].stance`: `swing`, `charge` or `dazed`. Numbers are in `src/foes.ts` |
| Lanes it fills | `b.front` repeats its id |
| Charged lane | `aimedLane(foe, b.front, id)` in `src/foes.ts` |
| This plan blocks the charge | `p.settled[id] === 'dazed'` |
| Shields in that lane | `p.shield[b.plan.order[lane]]` and `foe.hit` |
| Hit per lane | `p.hits[lane]` |

## What draws it today
- `src/screen/Sprite.tsx`: the placeholder boar. `src/screen/Creatures.tsx`: the wider `.foe.wide` button.
- `src/screen/CreatureCard.tsx` is what opens on tap. It leaves out nerve for the boar.
- `src/screen/words.ts`: `foeText` writes the screen reader text, which does say that blocking dazes it.
- `src/screen/words.ts`: `laneThreat` writes "Blocked · dazed".
- `src/App.tsx`: the third skirmish button, the way on from Glowcap Hollow and the boar's end screen.
- `src/styles/skirmish.css`: `.foe.wide`. `src/styles/skirmish-pages.css`: a shorter title painting to make room for the third button.

The field notes do not mention the boar yet.

Shared files it may touch: `src/App.tsx`, `src/Board.tsx` and `tools/touch/boar.mjs`. See [File owners](../AGENTS.md#file-owners).

## Limits
- Everything fits a 360 × 640 phone with no overflow.
- Screen reader text keeps the full details.
- `npm run touch` still passes. It reads "Blocked · dazed" on the lane card.
- The boar has no nerve, so its card keeps leaving that entry out.
- Rules and numbers do not change. The boar's painted art is a separate request that is not written yet.

## Done when
- [ ] Phil approved a screenshot of a working version.
- [ ] A player can read each fact above at 360 × 640.
- [ ] `npm test`, `npm run build` and `npm run touch` pass.
- [ ] `Status:` in this file is `done`.
