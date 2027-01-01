# 003 · Glowcap Hollow background

Status: picked B

## Subject
A forest hollow at dusk with tall trunks at the left and right edges, ferns, a few small lights in the air and open, level ground across the bottom third. No creatures, people or giant.

## Use in the game
Background for the top of the skirmish screen, 360 × 220 on a 360 × 640 phone. A dark header covers the top 76 pixels. Waiting creatures sit in small dark boxes from 62 to 110 pixels down, and up to three front creatures stand along the bottom with white text on health bars. Keep the middle and bottom calm and fairly dark so those read clearly.

## File
- **Name:** `glowcap-hollow.png`
- **Goes in:** `src/art/`
- **Draft size:** one sheet of 3 or 4 looks, low quality, 1024 × 1024 or the closest the image tool offers. Label them A, B, C and D, each in the 360 × 220 shape of the scene.
- **Final size:** 1440 × 880 pixels
- **Format:** PNG, opaque
- **Hook it up:** in `src/assets.ts`, then replace the `backdrop` drawing in `src/Creatures.tsx`. The `hollow` style in `src/style.css` also colors the end screen, which can use the same picture.

## Look
Phil chose the mossy arch in B. Keep A, C and D in reserve. Revisit variety and richer jungle colours after playtesting.
Match the existing art. Open these before drawing.

- `docs/skirmish.png`: the screen with the current placeholder drawings
- `src/art/crossing.png`: the field-guide style and light of the first fight, 1672 × 941
- `review/directions/art/expedition.png`: the five heroes, 2172 × 724

Dark teal and moss green, close to the current placeholder. The creatures from request 001 must stand out against it.

## Done when
- [ ] The file is at the path above, at the final size and format above.
- [ ] It follows the look Phil picked from the draft sheet.
- [ ] It sits well beside the references and still reads at its size on a phone.
- [ ] No text, signature or border is painted into it.
- [ ] `npm test`, `npm run build` and `npm run touch:skirmish` pass, and you have looked at it in the game at 360 × 640.
- [ ] `Status:` in this file is `done`.
