# 016 · Artifacts, 20 small pictures

Status: todo

## Subject
The lasting finds of a full run. Each is worn by a hero, tied to one action or carried by the whole party. One sheet of 20 small pictures, each a single object found in the forest, painted by the same hand as the creatures. No hands, people, labels, frames or glow, and no ground or shadow behind it.
These have been kept a long time: worn smooth, tied with cord or threaded. They read as rarer than resources through craft, not sparkle.

| Row | Column | Item | Picture | What it does |
| --- | --- | --- | --- | --- |
| 1 | 1 | Curled quill (`curledQuill`) | A quill curled into a loop | The action happens 2 times, once a fight. |
| 1 | 2 | Bog pearl (`bogPearl`) | A dull green pearl in mud | Boosts on the action count 2x. |
| 1 | 3 | Amber bead (`amberBead`) | A polished amber bead with a hole | The action never rests. It is 1 weaker. **Mixed.** |
| 1 | 4 | Split stone (`splitStone`) | A round stone split in two halves | The strike hits two lanes instead of one. It is 2 weaker. **Mixed.** |
| 1 | 5 | Growth ring (`growthRing`) | A slice of trunk with clear rings | The action gains +1 each time it is used, until the fight ends. |
| 2 | 1 | Beetle wing (`beetleWing`) | One iridescent wing case | The action gets +2 if this hero changed lanes this round. |
| 2 | 2 | Hooked claw (`hookedClaw`) | A black hooked claw | Weak spots take 3x from the strike. |
| 2 | 3 | Dry husk (`dryHusk`) | A brittle seed husk | The action gets +3 while this hero is at half health or less. |
| 2 | 4 | Thick bark (`thickBark`) | A slab of deep ridged bark | +5 maximum health. |
| 2 | 5 | Antler (`antler`) | A forked shed antler | Their shield actions also give 1 shield to each neighbor. |
| 3 | 1 | Deep root (`deepRoot`) | A straight taproot, long and thick | Their strikes deal +2 if they stayed in their lane. |
| 3 | 2 | Long tooth (`longTooth`) | One very long yellow tooth | Their first strike each fight deals 1.5x. |
| 3 | 3 | Packed moss (`packedMoss`) | A dense square brick of moss | Unused shield carries to next round for 0.5x. |
| 3 | 4 | Soft step (`softStep`) | A sole woven from grass | Creatures start a fight asleep 1 time in 2. |
| 3 | 5 | Stampede (`stampede`) | A clod of earth full of hoof prints | Creatures run from 3 less spare damage. |
| 4 | 1 | Seed pouch (`seedPouch`) | A bulging stitched pouch of seeds | The bag holds 3 more. Each fight gives 1 extra resource. |
| 4 | 2 | Wasp nest (`waspNest`) | A grey paper nest, one wasp on it | Every strike deals +3. Every hero loses 1 health each round. **Cursed.** |
| 4 | 3 | Hollow bone (`hollowBone`) | A long bone, broken to show it is empty | Every strike deals +2. Maximum health is 0.6x. **Cursed.** |
| 4 | 4 | Hungry seed (`hungrySeed`) | A seed split like a mouth | Each boss beaten gives every strike +1. Each fight costs every hero 1 maximum health. **Cursed.** |
| 4 | 5 | Knotted root (`knottedRoot`) | Roots tied in a hard black knot | Once a hero has fallen, each other hero’s strike deals 2x, once a fight. Healing works 0.5x. **Cursed.** |

Mixed and cursed items do harm as well as good. Let the object itself look a little wrong, such as a blister or a crack, and leave any badge or color code to the screen request.

## Use in the game
The choice after a boss, beside the action or hero it was put on, and the run’s end page. Each is shown as small as 40 × 40 on a 360 × 640 phone, on cream paper or a dark panel, so tell them apart by outline first and color second.

## File
- **Name:** `gear-artifacts.png`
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
