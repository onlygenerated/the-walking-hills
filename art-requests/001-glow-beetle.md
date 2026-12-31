# 001 · Glow beetle

Status: todo

## Subject
One glow beetle, whole body, seen from the side and facing left. A heavy, rounded beetle about as large as a dog, with a dark teal shell and warm yellow lights along its back. It looks harmless alone but should look right standing beside a second one. No ground, plants or shadow behind it.

## Use in the game
Skirmish screen, in the front row and in the waiting row behind it. About 104 × 74 on a 360 × 640 phone in front, and 40 × 30 while waiting. A health bar sits right below it. The game fades and tilts the picture when the creature is about to fall, and adds a soft glow around the one the selected hero faces. The player needs to know at a glance that it is the beetle, because beetles hit harder together.

## File
- **Name:** `glow-beetle.png`
- **Goes in:** `src/art/`
- **Size:** 1000 × 720 pixels
- **Format:** PNG, transparent background
- **Hook it up:** in `src/assets.ts`, then replace the `beetle` drawing in `Sprite` in `src/Creatures.tsx`. Keep the `sprite` class and its size, since the end screen uses it too.

## Look
Match the existing art. Open these before drawing.

- `docs/skirmish.png`: the screen with the current placeholder drawings
- `src/art/crossing.png`: the field-guide style and light of the first fight, 1672 × 941
- `review/directions/art/expedition.png`: the five heroes, 2172 × 724

Two beetles appear in the same fight with different weaknesses, but they share this picture. The game shows the weakness as text. The warm yellow lights must stand out against a dark teal forest.

## Done when
- [ ] The file is at the path above, at the size and format above.
- [ ] It sits well beside the references and still reads at its size on a phone.
- [ ] No text, signature or border is painted into it.
- [ ] `npm test`, `npm run build` and `npm run touch:skirmish` pass, and you have looked at it in the game at 360 × 640.
- [ ] It can still be told apart from the other creature at 40 × 30.
- [ ] `Status:` in this file is `done`.
