# 002 · Puffcap

Status: todo

## Subject
One puffcap, whole body, seen from the front. A squat walking mushroom with a swollen clay-red cap, pale pores and a thick bone-colored stem. The cap should look full of spores and ready to burst. No spores in the air, ground or shadow. The current placeholder has a smiling face, which is optional.

## Use in the game
Skirmish screen, in the front row and in the waiting row behind it. About 104 × 74 on a 360 × 640 phone in front, and 40 × 30 while waiting. A health bar sits right below it. The game fades and tilts the picture when the creature is about to fall, and adds a soft glow around the one the selected hero faces. The player needs to remember that it bursts on the hero in front when it falls.

## File
- **Name:** `puffcap.png`
- **Goes in:** `src/art/`
- **Size:** 1000 × 720 pixels
- **Format:** PNG, transparent background
- **Hook it up:** in `src/assets.ts`, then replace the `puffcap` drawing in `Sprite` in `src/Creatures.tsx`. Keep the `sprite` class and its size, since the end screen uses it too.

## Look
Match the existing art. Open these before drawing.

- `docs/skirmish.png`: the screen with the current placeholder drawings
- `src/art/crossing.png`: the field-guide style and light of the first fight, 1672 × 941
- `review/directions/art/expedition.png`: the five heroes, 2172 × 724

Keep the outline clearly different from the round, low glow beetle in request 001. Two puffcaps can stand side by side.

## Done when
- [ ] The file is at the path above, at the size and format above.
- [ ] It sits well beside the references and still reads at its size on a phone.
- [ ] No text, signature or border is painted into it.
- [ ] `npm test`, `npm run build` and `npm run touch:skirmish` pass, and you have looked at it in the game at 360 × 640.
- [ ] It can still be told apart from the other creature at 40 × 30.
- [ ] `Status:` in this file is `done`.
