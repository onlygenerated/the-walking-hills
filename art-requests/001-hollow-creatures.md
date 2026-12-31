# 001 · Glowcap Hollow creatures

Status: picked C

## Subject
The two creatures of the Glowcap Hollow fight, painted together on one sheet. Each is one creature, whole body, with no ground, plants, spores in the air or shadow behind it.

- **Glow beetle:** seen from the side and facing left. A heavy, rounded beetle about as large as a dog, with a dark teal shell and warm yellow lights along its back. It looks harmless alone but should look right standing beside a second one.
- **Puffcap:** seen from the front. A squat walking mushroom with a swollen clay-red cap, pale pores and a thick bone-colored stem. The cap should look full of spores and ready to burst. The current placeholder has a smiling face, which is optional.

## Use in the game
Skirmish screen, in the front row and in the waiting row behind it, and on the end screen. About 104 × 74 on a 360 × 640 phone in front, and 40 × 30 while waiting. A health bar sits right below a creature in front. The game fades and tilts the picture when a creature is about to fall, and adds a soft glow around the one the selected hero faces.

The player needs to know at a glance which creature is which. Glow beetles hit harder together, and a puffcap bursts on the hero in front when it falls. Keep the two outlines clearly different: the beetle low and round, the puffcap upright under its cap. Two of the same creature can stand side by side.

## File
- **Name:** `hollow-creatures.png`
- **Goes in:** `src/art/`
- **Draft size:** one sheet of 3 or 4 looks, low quality, 1024 × 1024 or the closest the image tool offers. Each look is a row with its beetle on the left and its puffcap on the right, labelled A, B, C or D, so one choice covers both.
- **Final size:** 2000 × 720 pixels
- **Format:** PNG, transparent background
- **Hook it up:** in `src/assets.ts`, then replace both drawings in `Sprite` in `src/Creatures.tsx`.

### Layout of the final sheet
Two equal cells of 1000 × 720 side by side, as the five heroes share `expedition.png`.

| Cell | Pixels across | Creature |
| --- | --- | --- |
| Left | 0 to 999 | Glow beetle |
| Right | 1000 to 1999 | Puffcap |

Center each creature in its cell, filling most of it, with at least 20 transparent pixels on every side. Nothing crosses the middle.

### Cropping in the game
Keep the `<svg>` in `Sprite` with its `sprite` class and `viewBox="0 0 100 72"`, and draw the whole sheet inside it as an `<image>` 200 wide and 72 tall, at `x="0"` for the beetle and `x="-100"` for the puffcap. The view box then shows one cell. The CSS sizes stay as they are:

- **Front row and end screen, 104 × 74:** the cell shows at about 103 × 74.
- **Waiting row, 40 × 30:** the cell shows at 40 × 29, centered. It is the same crop, scaled down, not a second picture.

## Look
Phil chose C. Give creatures character through silhouette, markings and posture. Avoid cute faces and strict realism.
Match the existing art. Open these before drawing.

- `docs/skirmish.png`: the screen with the current placeholder drawings
- `src/art/crossing.png`: the field-guide style and light of the first fight, 1672 × 941
- `review/directions/art/expedition.png`: the five heroes, 2172 × 724

Paint the two creatures in the same style and light. Two beetles appear in the same fight with different weaknesses, but they share one picture, and so do the two puffcaps. The game shows the weakness as text. Both creatures must stand out against a dark teal forest, and so must the beetle's warm yellow lights.

## Done when
- [ ] The file is at the path above, at the final size and format above, laid out as above.
- [ ] It follows the look Phil picked from the draft sheet.
- [ ] It sits well beside the references and still reads at its size on a phone.
- [ ] The beetle and the puffcap can be told apart at 40 × 30.
- [ ] No text, signature or border is painted into it.
- [ ] `npm test`, `npm run build` and `npm run touch:skirmish` pass, and you have looked at it in the game at 360 × 640, in both rows and on the end screen.
- [ ] `Status:` in this file is `done`.

Request 002, the puffcap, is now part of this one. Do not reuse its number.
