# 004 · Screen: readable skirmish creatures

Status: picked A
Type: screen
[Draft A at 360 × 640](drafts/004-readable-creatures.png)

## Problem
Both skirmishes, Hollow's Edge and Glowcap Hollow, explain creatures in sentences. Phil objected to the "Runs at 5" text over the creatures and to the long line at the bottom that appears when you tap one, such as "Puffcap, standing · Burn 2x · hits 4 · bursts 4 if it falls · runs at 5 spare damage". Make the creatures readable without sentences.

## What Phil agreed would be better
- **Running away:** no text over the creature. A small icon and number by its health bar, only when the planned attack could scare it.
- **Tapping a creature:** a small card in place of the long line, with an icon and a number each for weakness, hit, burst and nerve.
- **Stances:** later, new poses will do most of the work, with a short stance name under the creature. Those poses do not exist yet, so this must work with the current pictures. The stance name is all that tells stances apart for now. Today it already shows in the lane card under each front creature.

## What the player needs to know, and when

| When | Fact |
| --- | --- |
| Always, each creature | Which creature it is, its health, its stance |
| While planning, each creature | Its weakness and its hit this round |
| While planning, if the plan changes it | Health after the attacks, and whether it falls |
| While planning, if the plan fells another creature and so tests this one | The spare damage against its nerve, and whether it runs |
| On tap | Weakness, hit, burst if it falls, nerve |
| While waiting | The same facts, plus whether it steps in after this turn |
| While the turn plays | Damage taken, a burst of spores, a creature running away |

"Planned attack could scare it" means `p.scares` has an entry for that creature, whether or not the spare damage is enough. Before any creature is due to fall, show nothing about nerve. It is on the tap card.

## Values and where they are
`b` is the battle, `p` is `preview(b)` from `src/combat.ts` and `id` is the creature's index.

| Value | In the code |
| --- | --- |
| Creature kind and name | `b.foes[id].kind`, `kinds[kind].name` in `src/foes.ts` |
| Health now, maximum, after attacks | `b.foes[id].hp`, `.max`, `p.foes[id].hp` |
| Stance name | `stanceName(foe)` in `src/lanes.ts` |
| Weakness | `foe.weak` (that weapon does 2x, and `All` means every weapon), or `foe.tough` (that weapon does 1x, the rest 0.5x). `weakText(foe)` writes it out |
| Hit this round | `foe.hit`, which can be 0 |
| Hit or burst aimed at a lane | `p.hits[lane]` |
| Burst if it falls | `foe.burst`, puffcaps only |
| Nerve | `kinds[foe.kind].nerve` |
| Spare damage against nerve | `p.scares`, entries `{ id, spare, nerve, runs }`. Use the largest `spare` if there are two |
| Runs away this turn | `p.foes[id].fled && !b.foes[id].fled` |
| Steps in after this turn | `waitingSpots` in `src/Creatures.tsx` |
| Damage taken while playing | `p.struck[id]` |

## What draws it today
- `src/Creatures.tsx`: the creatures, health bars and the waiting row. Each waiting creature is a small card with three lines of text. Over creatures it puts "Runs at 5", "1 of 5 to run", "Runs away", "Steps in", the damage number and "Spores".
- `src/lanes.ts`: the words. `scareText` writes the text over creatures and `foeText` writes the long line.
- `src/Board.tsx`: the lane cards under the front creatures (stance, weakness, hit and burst), and the `.hint` line at the bottom. Tapping a creature, a waiting creature, or sometimes a lane card puts `foeText` there.
- `src/style.css`: `.foe`, `.waiting`, `.nerve`, `.parts` and `.hint`.

## Limits
- Everything fits a 360 × 640 phone with no overflow, with three creatures in front and others waiting.
- Screen reader text keeps the full details. Today that is `aria-description` on each creature, built from `foeText` and `scareText`.
- A runner is still shown before the player commits.
- `npm run touch` still passes. `tools/touch-skirmish.mjs` reads the current wording (`runs at`, `Waiting`, `.flees .nerve`), so update those checks to read the new screen and keep what they test.
- The giant fight is out of scope. Rules and numbers do not change.
- Icons can be drawn in code. If one needs a painted image, add an art request.

## Done when
- [ ] Phil approved a screenshot of a working version.
- [ ] No sentence is needed to read a creature, in either skirmish, front row or waiting row.
- [ ] Each fact in the table above can be found at 360 × 640.
- [ ] Screen reader text still has the full details.
- [ ] `npm test`, `npm run build` and `npm run touch` pass.
- [ ] `Status:` in this file is `done`.
