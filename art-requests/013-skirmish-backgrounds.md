# 013 · Backgrounds for four skirmishes

Status: draft

## Subject
One background each for Hollow's Edge, Mossback Wallow, Low Boughs and Beating Floor. All four show Glowcap Hollow's picture today. They are one group: same painter's hand, same light, each a different place in the same forest. No creatures, people or giant in any of them.

| Fight | File | The place |
| --- | --- | --- |
| Hollow's Edge, the first fight | `hollow-edge.png` | The way into the hollow. Thinner trees and more evening light than Glowcap Hollow, with something glowing further in |
| Mossback Wallow | `mossback-wallow.png` | A churned mud wallow among mossy banks and rubbed tree trunks |
| Low Boughs | `low-boughs.png` | Heavy boughs hanging low with long vines, which a vine snake can pass for. Keep the middle vines thinner than the snake |
| Beating Floor | `beating-floor.png` | A forest floor of swollen roots that reads as slowly pulsing, with no face or heart shape |

## Use in the game
Background for the top of the skirmish screen, 360 × 220 on a 360 × 640 phone, cropped to cover. A dark header covers the top 76 pixels. Waiting creatures sit in small dark boxes from 62 to 110 pixels down, and front creatures stand along the bottom with white text on health bars. Keep the middle and bottom calm and fairly dark so those read clearly. The end screen shows the same picture about 360 × 148, so the middle band matters most.

## File
- **Names:** the four above
- **Goes in:** `src/art/`
- **Draft size:** one sheet of 3 looks as rows, labelled A, B and C, each row showing all four places in the 360 × 220 shape, so one choice covers all of them. Low quality, 1536 × 1024 or the closest the image tool offers.
- **Final size:** 1440 × 880 pixels each, matching `glowcap-hollow.png`
- **Format:** PNG, opaque
- **Hook it up:** yes, see below

Making the four finals is four images. Phil's one pick covers them all.

### Hooking it up
- Export each in `src/assets.ts` with its own style, beside `hollowStyle`. Glowcap Hollow keeps today's picture.
- The board needs to know which fight it is: pass the fight id (`r.kind`) from `src/App.tsx` through `src/Board.tsx` to `src/screen/Creatures.tsx`.
- Use the same style on the fight's end screen in `src/App.tsx`.

`src/App.tsx` and `src/Board.tsx` are shared files, so check the open PRs first. See [File owners](../AGENTS.md#file-owners).

## Look
Match `src/art/glowcap-hollow.png` for size, light, depth and calm areas. Open it first, then `src/art/hollow-creatures.png` and `src/art/moss-boar.png`, which must stand out against these.

## Done when
- [ ] The four files are at the paths above, at the final size and format above.
- [ ] They follow the look Phil picked from the draft sheet.
- [ ] Each fight and its end screen show their own picture, and Glowcap Hollow is unchanged.
- [ ] Creatures, health bars and waiting boxes read clearly on all four at 360 × 640.
- [ ] No text, signature or border is painted into them.
- [ ] `npm test`, `npm run build` and `npm run touch` pass.
- [ ] `Status:` in this file is `done`.
