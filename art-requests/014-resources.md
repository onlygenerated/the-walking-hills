# 014 · Resources, 20 small pictures

Status: draft

## Subject
The resources a party collects from small creatures and spends on one action in a full run. One sheet of 20 small pictures, each a single object found in the forest, painted by the same hand as the creatures. No hands, people, labels, frames or glow, and no ground or shadow behind it.
Each comes off a creature or out of the ground, in a size that fits in a palm.

| Row | Column | Item | Picture | What it does |
| --- | --- | --- | --- | --- |
| 1 | 1 | Resin (`resin`) | A drop of amber tree gum | If the strike hits a weak spot, the action rests 0. |
| 1 | 2 | Spore sac (`sporeSac`) | A swollen papery pouch, one side split | Spare damage also hits the lanes beside it. |
| 1 | 3 | Bone (`bone`) | One short knuckled bone | Every strike after this one deals +2 this round, left lane to right. |
| 1 | 4 | Moss (`moss`) | A torn clump of moss | Shield this hero has left over is added to their next strike. |
| 1 | 5 | Sinew (`sinew`) | A hank of pale cord, frayed at one end | The strike also hits one more lane beside it for 0.5x. |
| 2 | 1 | Fiber (`fiber`) | A twist of plant strands | This hero can change lanes this round while held. A strike deals +1. |
| 2 | 2 | Heartwood (`heartwood`) | A dense dark wedge of wood with rings | The shield gives +2. What is left carries to next round. |
| 2 | 3 | Chipped stone (`chippedStone`) | A blunt stone with flakes off it | The strike also counts as Crush. |
| 2 | 4 | Thorn (`thorn`) | One long curved thorn | The strike also counts as Pierce. |
| 2 | 5 | Fire sap (`fireSap`) | A blistered red-orange bead of sap on bark | The strike also counts as Burn. |
| 3 | 1 | Glow gland (`glowGland`) | A soft round gland with light inside | Next round you also see the stance after it, for the creature it hits. |
| 3 | 2 | Petal (`petal`) | One fleshy pink petal | If the strike fells something, this hero heals 5. |
| 3 | 3 | Nectar (`nectar`) | A cupped leaf holding thick gold liquid | The boost gives +3. |
| 3 | 4 | Root tip (`rootTip`) | A pale root end with fine hairs | This hero heals for 0.5x the damage dealt. |
| 3 | 5 | Vine twine (`vineTwine`) | A neat coil of green vine | The creature it hits keeps its stance next round. |
| 4 | 1 | Puffcap skin (`puffcapSkin`) | A flat, leathery, spotted scrap | Spare damage counts 3x for scaring. |
| 4 | 2 | Tusk chip (`tuskChip`) | A sharp splinter of ivory | The strike deals +6. |
| 4 | 3 | Black sap (`blackSap`) | Tar-dark sap running off a twig | The strike deals 2x. The action rests 3 extra rounds. Seed pod cannot keep it. **Mixed.** |
| 4 | 4 | Blister moss (`blisterMoss`) | Moss covered in angry red blisters | The strike deals +6. This hero loses 2 health. **Mixed.** |
| 4 | 5 | Sleep pollen (`sleepPollen`) | A small heap of pale dust on a leaf | The creature it hits is asleep next round. The strike deals 0x. **Mixed.** |

Mixed and cursed items do harm as well as good. Let the object itself look a little wrong, such as a blister or a crack, and leave any badge or color code to the screen request.

## Use in the game
The bag, the loot shown before a fight, and the action a resource is spent on. Each is shown as small as 40 × 40 on a 360 × 640 phone, on cream paper or a dark panel, so tell them apart by outline first and color second.

## File
- **Name:** `gear-resources.png`
- **Goes in:** `src/art/`
- **Draft size:** one sheet of 3 looks, labelled A, B and C, each showing the same six items from the table: the first three and the last three. Low quality, 1024 × 1024 or the closest the image tool offers. One choice covers this sheet and the ones in 015 and 016.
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
