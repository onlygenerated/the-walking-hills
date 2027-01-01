# 005 · Screen: the moss boar

Status: todo
Type: screen

## Problem
Mossback Wallow, the third skirmish, has a boar that fills two lanes and is beaten by answering its charge. Its screen is the plainest that lets Phil test it: a drawn placeholder, a short line over the boar such as "12 of 16 to daze", "Charge 7 next" on the aimed lane card and a long line on tap. Phil has not asked for any particular look. In 004 Phil objected to text over creatures and to long lines of explanation, and both are used here only until this request is done. Do 004 first. The boar should read the same way as the other creatures.

## What the player needs to know, and when

| When | Fact |
| --- | --- |
| Always | The boar fills two lanes and is one creature with one health bar |
| Always | Its stance: tusk swing, pawing, charge or dazed |
| While planning a swing | It hits 4 in both of its lanes, it is weak to Burn, and it paws next |
| While planning while it paws | Which lane it has aimed at, that it will charge 7 down it next round, damage so far out of 16, and whether this plan will daze it |
| While planning a charge | Which lane takes the 7, how much of it that hero's shields cover, and whether this plan will daze it |
| While planning a dazed round | It does not hit and every weapon does 2x |
| What comes next | Swing leads to pawing. Pawing leads to a charge, or to dazed after 16 damage. A charge leads to dazed if fully blocked. Otherwise a charge or a daze leads to a swing or pawing, not known in advance |
| On tap | The same facts. It has no nerve, so it never runs |

Damage counts after weakness. A two-lane attack counts once for each boar lane it reaches.

## Values and where they are
`b` is the battle, `p` is `preview(b)` from `src/combat.ts` and `id` is the boar's index.

| Value | In the code |
| --- | --- |
| Is it the boar | `b.foes[id].kind === 'boar'`. Its `kinds` entry has no `nerve` |
| Stance | `b.foes[id].stance`: `swing`, `paw`, `charge` or `dazed`. Numbers are in `src/foes.ts` |
| Lanes it fills | `b.front` repeats its id |
| Aimed lane, while pawing or charging | `aimedLane(foe, b.front, id)` in `src/foes.ts` |
| Damage toward 16 | `p.struck[id]` and `breakAt` |
| Shields in the aimed lane | `p.shield[b.plan.order[lane]]` and `foe.hit` |
| Stance it will have next round, when settled by this plan | `p.settled[id]`: `dazed`, `charge` or missing |
| Hit per lane | `p.hits[lane]` |

## What draws it today
- `src/Creatures.tsx`: the placeholder boar in `Sprite`, the wider `.foe.wide` button and the line over it.
- `src/lanes.ts`: `dazeText` writes the line over the boar and `foeText` the long line on tap.
- `src/Board.tsx`: `laneThreat` writes "Charge 7 next" and "Charge stopped".
- `src/App.tsx`: the third skirmish button, the way on from Glowcap Hollow and the boar's end screen.
- `src/style.css`: `.foe.wide`, and a shorter title painting to make room for the third button.

The field notes do not mention the boar yet.

## Limits
- Everything fits a 360 × 640 phone with no overflow.
- Screen reader text keeps the full details.
- `npm run touch` still passes. It reads "Will be dazed" over the boar.
- The draft for 004 assumes every creature has a nerve. The boar has none.
- Rules and numbers do not change. The boar's painted art is a separate request that is not written yet.

## Done when
- [ ] Phil approved a screenshot of a working version.
- [ ] A player can read each fact above at 360 × 640.
- [ ] `npm test`, `npm run build` and `npm run touch` pass.
- [ ] `Status:` in this file is `done`.
