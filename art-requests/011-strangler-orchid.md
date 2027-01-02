# 011 · The strangler orchid and its feeding roots

Status: draft

## Subject
The two creatures of Beating Floor, the fifth skirmish, on one sheet. A strangler orchid is rooted in the middle of a forest floor that beats like a slow pulse. Its feeding roots rise out of the floor beside it and keep it alive: when it dies, they wither. The fight's intro line is "Feel that through your boots? That is a pulse. Slow, and very big."

Both face the player, as if looking up or down at the heroes (see [the art rules](README.md#how-creatures-are-drawn)). The orchid reads as a living flower with a stem and vines, not a person or a mouth full of teeth. The root has no face of its own beyond what lets it face forward, such as the way it bends and opens toward the player. Each pose is the whole creature, with no ground, plants or shadow behind it. It is the same orchid and the same root every time.

| Pose | Creature | Shape | What the player should read |
| --- | --- | --- | --- |
| Vine lash (`vineLash`) | Orchid | Two long vines swung out wide and high, flower narrowed | It hits hard |
| In bloom (`bloom`) | Orchid | Flower wide open, vines tucked in | It is showing its soft middle and gives off something that stings |
| Asleep (`asleep`) | Orchid | Flower closed into a drooping bud, vines slack | Nothing is coming |
| Feeding (`feeding`) | Root | Arched over with its tip buried in the floor, swollen along its length | It is drawing something up for the orchid |
| Thorned (`thorned`) | Root | Reared straight up, bristling with thorns | It is about to strike |
| Asleep (`asleep`) | Root | Lying in a low loose loop, thorns flat | Nothing is coming, and it is feeding nothing |

Tell the poses apart by outline and height. Each creature's asleep pose is clearly its lowest.

## Use in the game
Skirmish screen in Beating Floor. Each creature takes one of three lanes and is drawn at about 104 × 74 on a 360 × 640 phone, above its health bar. A waiting creature is drawn at 40 × 30. Both also show on the end screen.

The game adds a soft yellow glow when a hero faces it, and fades and tilts it when it is about to fall.

The background is a dark green and teal forest (request 013 gives this fight its own). The orchid and roots must stand out against it.

## File
- **Name:** `orchid-roots.png`
- **Goes in:** `src/art/`
- **Draft size:** one sheet of 3 looks, labelled A, B and C, each showing all six poses, so one choice covers all of them. Low quality, 1536 × 1024 or the closest the image tool offers.
- **Final size:** 1200 × 576 pixels
- **Format:** PNG, transparent background
- **Hook it up:** yes, see below

### Layout of the final sheet
Six cells of 400 × 288, three across and two down. Each matches the 100 × 72 view box of the placeholders.

| | Left, 0 to 399 | Middle, 400 to 799 | Right, 800 to 1199 |
| --- | --- | --- | --- |
| Top, 0 to 287 | Orchid, vine lash | Orchid, in bloom | Orchid, asleep |
| Bottom, 288 to 575 | Root, feeding | Root, thorned | Root, asleep |

Center each pose in its cell with at least 10 transparent pixels on every side. Nothing crosses from one cell into another.

### Hooking it up
- Export it in `src/assets.ts`.
- In `src/screen/Sprite.tsx`, replace the orchid and root placeholders. Keep each `<svg>` with its `sprite orchid` or `sprite root` class and `viewBox="0 0 100 72"`, and draw the whole sheet inside it as an `<image>` 300 wide and 144 tall, at `x="0"`, `x="-100"` or `x="-200"` and `y="0"` or `y="-72"`. `Sprite` is already told the stance, including `asleep`. Take out the fade `Sprite` puts on a sleeping orchid or root, which is the stand-in for those poses.
- The end screen in `src/App.tsx` passes no stance and gets the first pose of each row.

## Look
Keep to look C from the Glowcap Hollow creatures: character through silhouette, markings and posture, with no cute faces and no strict realism.

Open these before drawing.

- `src/art/hollow-creatures.png` and `src/art/moss-boar.png`: the other painted creatures
- `src/art/glowcap-hollow.png`: the background and light

## Done when
- [ ] The file is at the path above, at the final size and format above, laid out as above.
- [ ] It follows the look Phil picked from the draft sheet.
- [ ] Both creatures face the player and sit well beside the references at their size on a phone.
- [ ] All six poses can be told apart at game size without reading a label.
- [ ] No text, signature or border is painted into it.
- [ ] `npm test`, `npm run build` and `npm run touch` pass, and you have looked at it in the game at 360 × 640 in every pose and on the end screen.
- [ ] `Status:` in this file is `done`.
