# 015 · Boss pieces, 20 small pictures

Status: todo

## Subject
The pieces taken from the boar (first 6), the vine snake (next 6) and the strangler orchid (next 6), and two that any boss can leave. One sheet of 20 small pictures, each a single object found in the forest, painted by the same hand as the creatures. No hands, people, labels, frames or glow, and no ground or shadow behind it.
Each group shares the colors of its boss. These are bigger than a resource and look like part of an animal or plant that was alive a moment ago.

| Row | Column | Item | Picture | What it does |
| --- | --- | --- | --- | --- |
| 1 | 1 | Tusk (`tusk`) | A whole curved boar tusk | Deals 6 Pierce to one lane. |
| 1 | 2 | Mossy hide (`mossyHide`) | A folded hide with moss growing on it | Every hero gets 2 shield. |
| 1 | 3 | Hoof (`hoof`) | A cracked boar hoof | Two creatures trade lanes. Every creature hits for 1 less this round. |
| 1 | 4 | Skull (`skull`) | A heavy boar skull, seen from the front | A creature whose hit is fully blocked is dazed next round. |
| 1 | 5 | Bristle (`bristle`) | A bundle of stiff black bristles | The damage one hero takes is dealt back to their attacker for 2x. |
| 2 | 1 | Hot blood (`hotBlood`) | A hollow gourd of steaming red | Every strike deals +2 this round. Shields give 0x. **Mixed.** |
| 2 | 2 | Vine (`vine`) | A thick living vine, tied in a loop | One creature keeps its stance next round. |
| 2 | 3 | Shed skin (`shedSkin`) | A whole papery snake skin | One hero takes 0x damage this round. |
| 2 | 4 | Fang (`fang`) | One long hollow fang | One creature loses 3 health at the end of every round this fight. |
| 2 | 5 | Slit eye (`slitEye`) | A yellow eye with a slit pupil | Choose what one creature is weak to this round. |
| 3 | 1 | Long tail (`longTail`) | The tapering end of a vine snake | A waiting creature trades places with one in front and hits for 0x this round. |
| 3 | 2 | Tight coil (`tightCoil`) | A knot of snake wound around nothing | One creature hits for 0x this round. The hero facing it cannot act for 1 round after. **Mixed.** |
| 3 | 3 | Root (`root`) | A fat feeding root, cut clean | One hero heals for the damage they deal. |
| 3 | 4 | Bloom (`bloom`) | The open orchid flower | One creature is asleep next round. |
| 3 | 5 | Seed pod (`seedPod`) | A ribbed pod, half open, seeds inside | Resources spent this round stay in the bag. |
| 4 | 1 | Tendril (`tendril`) | A curling tendril, reaching | One hero uses a second action this round. |
| 4 | 2 | Pollen (`pollen`) | A puff of thick yellow pollen | Every creature hits for 2 less this round. |
| 4 | 3 | Drinking seed (`drinkingSeed`) | A dark seed with a thirsty little mouth of roots | One hero loses 3 health. Another hero’s strikes deal 2x. Works once a fight. **Mixed.** |
| 4 | 4 | Empty shell (`emptyShell`) | A beetle shell with nothing in it | Repeats the last boss piece used. |
| 4 | 5 | Loose heartstring (`looseHeartstring`) | A red cord, still twitching, loose at both ends | Every other boss piece is ready now. Every creature heals 3. **Mixed.** |

Mixed and cursed items do harm as well as good. Let the object itself look a little wrong, such as a blister or a crack, and leave any badge or color code to the screen request.

## Use in the game
The choice after a boss, and the row of pieces a party can use in a fight, ready or resting. Each is shown as small as 40 × 40 on a 360 × 640 phone, on cream paper or a dark panel, so tell them apart by outline first and color second.

## File
- **Name:** `gear-boss-pieces.png`
- **Goes in:** `src/art/`
- **Draft size:** no draft. It uses the look Phil picks for [014](014-resources.md), so wait for that and copy its letter here.
- **Final size:** 1000 × 800 pixels, five columns and four rows of 200 × 200 cells, in the order above
- **Format:** PNG, transparent background
- **Hook it up:** yes. Export it in `src/assets.ts` and draw it beside the item's name wherever `src/GearSheet.tsx` and `src/TripView.tsx` show one, or in their replacements from requests 017 to 020. The cell comes from the item's `code` in `src/items.ts`: number 1 is top left, counting across.

Center each object in its cell with at least 12 transparent pixels on every side. Nothing crosses from one cell into another.

## Look
Keep to look C from the Glowcap Hollow creatures: character through silhouette and markings, no cute faces, no strict realism. Open `src/art/hollow-creatures.png` and `src/art/moss-boar.png` first.

## Done when
- [ ] The file is at the path above, at the final size and format above, laid out as above.
- [ ] It follows the look Phil picked.
- [ ] All 20 can be told apart at 40 × 40.
- [ ] No text, signature or border is painted into it.
- [ ] `npm test`, `npm run build` and `npm run touch` pass, and you have looked at it in the game at 360 × 640.
- [ ] `Status:` in this file is `done`.
