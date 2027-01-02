# 008 · Screen: the vine snake

Status: todo
Type: screen

## Problem
Low Boughs, the fourth skirmish, has vine snakes that hit beside themselves and can hold a hero. Its screen is the plainest that lets Phil test it: a drawn placeholder, totals on the lane cards and "holds" or "no hold" after a coil's number. Nothing shows which creature a hit on a lane card comes from. Phil has not asked for any particular look. He has said he dislikes text over the creatures and long explanations on screen.

## What the player needs to know, and when

| When | Fact |
| --- | --- |
| Always, each snake | Its stance this round: lash, coil or squeeze |
| While planning a lash | It hits 5 in each lane beside it, although another creature faces that lane or the lane is cleared. It is weak to Crush |
| While planning a lash | The hero in front of it is safe from it |
| While planning a coil | It hits 4 in front and is weak to Burn |
| While planning a coil | Whether this plan stops the hold: the hero there loses no health, or the snake falls or runs |
| After a hold | Which hero is held and cannot change lanes |
| After a hold | That the held hero is about to be squeezed for 6, and that every weapon does 2x to that snake |
| Each lane | The total that reaches it, from every creature |

Do not show or hint at what a snake will do next, except that a hold leads to a squeeze.

## Values and where they are
`b` is the battle, `p` is `preview(b)` from `src/combat.ts` and `id` is a snake's index.

| Value | In the code |
| --- | --- |
| Is it a snake | `b.foes[id].kind === 'vine'` |
| Stance | `b.foes[id].stance`: `lash`, `coil` or `squeeze`. Numbers are in `src/foes.ts` |
| What one creature deals to one lane | `hitOn(foe, b.front, id, lane)` in `src/foes.ts` |
| Total per lane after this plan | `p.hits[lane]` |
| This plan leads to a hold | `p.settled[id] === 'squeeze'`, and `p.locked[hero]` |
| Held now | `b.locked[hero]` with that lane's snake in `squeeze` |

## What draws it today
- `src/screen/Sprite.tsx`: the placeholder snake.
- `src/screen/words.ts`: `laneThreat` writes the totals and "holds" or "no hold". `foeText` writes the screen reader text.
- `src/screen/CreatureCard.tsx`: "Beside it", "Hit + hold" and "Held hero".
- `src/screen/HeroRow.tsx`: the lock, "Next" and "Now".
- `src/screen/messages.ts`: the intro line and the cleared lane message.
- `src/App.tsx`: the fourth skirmish button and the end screen. Its words are placeholders.
- `src/Board.tsx`: shows the intro line in the hint on turn 1.
- `src/styles/skirmish-pages.css`: the title buttons are now two by two.

The field notes do not mention snakes, and still say a cleared lane takes no hit and that beetles and puffcaps are the ones that run. A snake runs at 4.

Shared files it may touch: `src/App.tsx`, `src/Board.tsx` and `tools/touch/boughs.mjs`. See [File owners](../AGENTS.md#file-owners).

## Limits
- Everything fits a 360 × 640 phone with no overflow.
- Screen reader text keeps the full details.
- `npm run touch` still passes. It reads the lane numbers and the card words above.
- Rules and numbers do not change. The painted art is request 007.

## Done when
- [ ] Phil approved a screenshot of a working version.
- [ ] A player can read each fact above at 360 × 640.
- [ ] `npm test`, `npm run build` and `npm run touch` pass.
- [ ] `Status:` in this file is `done`.
