# 008 · Screen: the vine snake

Status: draft
Type: screen

## Problem
Low Boughs, the fourth skirmish, is one vine snake across all three lanes that can hold a hero. Its screen is the plainest that lets Phil test it: a drawn placeholder, a vine loop or stars over a hero who cannot move, and blank lines where nothing happens.

Phil said on 2027-01-02, after playing an earlier version: "anytime a monster is dealing damage to someone outside the lane it's confusing", "we only need to tell them what will happen" and "if something does happen to a hero that affects their available moves, like a grabbing or holding or stunning, we should have some light visual effect on the character graphic itself. it can be placeholder for now, but a vine loop around the character graphic would be great for this." He has also said he dislikes text over the creatures and long explanations on screen.

Phil said on 2027-01-02: "when fighting enemies that take up multiple lanes, the top of each lane should refer to where on the body that hero is attacking, rather than the name of the entire stance. I'm not sure we need to show the name of the stance, but if we do it should be in a way that it's associated with the whole enemy, not just one lane." This goes for every wide creature. The lanes now name body parts, and the stance name is only on the creature's card.

## What the player needs to know, and when

| When | Fact |
| --- | --- |
| Always | The snake is one creature across all lanes, with one health bar |
| Always | In each lane, the body part that hero faces, and the weakness |
| On tapping it | Its stance: lash, coil or squeeze. If a screen shows it elsewhere, it belongs to the whole snake |
| First round, sometimes | It is asleep: it does nothing this round and every weapon does 2x |
| While planning a lash | It hits 6 in the left and right lanes |
| While planning a coil | It hits 6 in the middle lane |
| While planning a coil | Only if this plan leaves that hero held: they will be held |
| While a hero is held | On their picture: a vine loop. They cannot change lanes |
| While planning a squeeze | The held hero takes 8, and every weapon does 2x |
| While a hero is stunned, in the giant fight | On their picture: a mark. Fainter while the plan only leads there |

Say only what will happen, here and in every fight. Nothing reports "no hit", "safe", "miss" or "no hold". Anything that limits a hero's moves shows on their picture. Screen reader text keeps the full details.

## Values and where they are
`b` is the battle, `p` is `preview(b)` from `src/combat.ts` and `id` is the snake's index.

| Value | In the code |
| --- | --- |
| Is it a snake | `b.foes[id].kind === 'vine'` |
| Body part in a lane | `partName(b.foes[id], b.front, id, lane)` in `src/foes.ts`. Names are in `src/creatures.ts`, and change with the stance |
| Stance | `b.foes[id].stance`: `lash`, `coil`, `squeeze` or `asleep`. Numbers are in `src/foes.ts` |
| Lanes it hits | `hitOn(foe, b.front, id, lane)` in `src/foes.ts`, and `p.hits[lane]` after this plan |
| This plan leads to a hold | `p.locked[hero]` |
| Held or stunned now | `b.locked[hero]` |

## What draws it today
- `src/screen/Sprite.tsx`: the placeholder snake. `src/styles/skirmish.css`: `.foe.vine`.
- `src/screen/Bind.tsx`: the placeholder vine loop and stun stars, placed by `src/screen/HeroRow.tsx`. `src/styles/heroes.css`: `.bind`.
- `src/screen/words.ts`: `laneThreat` adds "holds", and `quiet` blanks the lines that report nothing.
- `src/screen/LaneRow.tsx`: keeps the blank lines' height and gives screen readers the words.
- `src/screen/CreatureCard.tsx`: "Lanes 1 + 3", "Grabs lane 2" and "Held hero".
- `src/screen/messages.ts`: the intro line.
- `src/App.tsx`: the fourth skirmish button and the end screen. Its words are placeholders.
- `src/Board.tsx`: shows the intro line in the hint on turn 1.
- `src/styles/skirmish-pages.css`: the title buttons are now two by two.

The field notes do not mention the snake.

Shared files it may touch: `src/App.tsx`, `src/Board.tsx` and `tools/touch/boughs.mjs`. See [File owners](../AGENTS.md#file-owners).

## Art for the hero marks
The vine loop and stun stars can be drawn in code or painted; Phil has only asked for a light effect on the hero's picture. If painted art is wanted, it is part of this request: draft the two marks together on one small sheet for Phil to pick, then deliver `src/art/hero-marks.png`, 880 × 700 pixels on a transparent background, with the vine loop in the left 440 × 700 and the stun stars in the right, each matching the 44 × 70 view box in `src/screen/Bind.tsx`.

## Limits
- Everything fits a 360 × 640 phone with no overflow, and rows do not jump when a line is blank.
- The loop and the stun mark do not cover the hero's HP.
- `npm run touch` still passes. It reads the lane numbers, the card words and `.bind`.
- Rules and numbers do not change. The painted art is request 007.

## Done when
- [ ] Phil approved a screenshot of a working version.
- [ ] A player can read each fact above at 360 × 640.
- [ ] `npm test`, `npm run build` and `npm run touch` pass.
- [ ] `Status:` in this file is `done`.
