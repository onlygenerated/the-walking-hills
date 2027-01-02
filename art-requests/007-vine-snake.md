# 007 · The vine snake

Status: draft

## Subject
The one great vine snake of Low Boughs, painted in four poses on one sheet. It is wide enough to fill all three lanes, and it passes for hanging vines until it moves. Its body should read as bark, leaf and vine, and its eyes are what give it away. The fight's intro line is "One of the vines lets go of its branch, and it has eyes."

It faces the player, as if looking down at the heroes below it (see [the art rules](README.md#how-creatures-are-drawn)), with its head in the middle of the picture. Each pose is the whole snake, with no branch, ground, plants or shadow behind it. It is the same animal every time.

| Pose | Shape | What the player should read |
| --- | --- | --- |
| Lash (`lash`) | Body swept out to the far left and far right, the middle clear below its head | It hits the two outer lanes. The middle is safe |
| Coil (`coil`) | Reared up in the middle, head drawn back, aimed at the player | It is about to strike straight ahead and grab |
| Squeeze (`squeeze`) | Wound tight in the middle around an empty space where a hero would be | It has someone and is crushing them |
| Asleep (`asleep`) | Hanging still in long straight loops, eyes shut | Easily taken for vines |

Tell the poses apart by outline and height.

## Lane names
Each lane names the part of the snake pictured in it (Phil, 2027-01-02, quoted in request 008). So every pose needs something to see in all three lanes, centered at about 14%, 50% and 86% of the width. This replaces "the coil and squeeze stay near 50%" below: keep the head and the strike in the middle, and spread the coils at the base out to the sides.

| Pose | Left | Middle | Right |
| --- | --- | --- | --- |
| Lash | Left whip | Head | Right whip |
| Coil | Coils | Head | Tail |
| Squeeze | Left coil | Head | Right coil |
| Asleep | Left loop | Head | Right loop |

## Use in the game
Skirmish screen in Low Boughs. One picture spans all three lanes: on a 360 × 640 phone it is drawn at 333 × 74, above one wide health bar, and its middle sits over the middle lane. The lane centers fall at about 14%, 50% and 86% of the picture's width, so the lash ends at 14% and 86% and the coil and squeeze stay near 50%. When a hero falls the lanes close up, but the picture stays the same size. It also shows at 300 px wide on the end screen.

The game adds a soft yellow glow when a hero faces it, and fades and tilts it when it is about to fall.

The background is a dark green and teal forest full of hanging vines. A moving snake must stand out against it, so give it a light edge or a yellower green than the background. It should also sit beside the other painted creatures.

## File
- **Name:** `vine-snake.png`
- **Goes in:** `src/art/`
- **Draft size:** one sheet of 3 looks, labelled A, B and C, each showing all four poses, so one choice covers all of them. Low quality, 1024 × 1536 or the closest the image tool offers.
- **Final size:** 1620 × 1440 pixels
- **Format:** PNG, transparent background
- **Hook it up:** yes, see below

### Layout of the final sheet
Four cells of 1620 × 360 stacked top to bottom. Each matches the 324 × 72 view box of the placeholder.

| Cell | Pixels down | Pose | Stance |
| --- | --- | --- | --- |
| 1 | 0 to 359 | Lash | `lash` |
| 2 | 360 to 719 | Coil | `coil` |
| 3 | 720 to 1079 | Squeeze | `squeeze` |
| 4 | 1080 to 1439 | Asleep | `asleep` |

Center each pose in its cell with at least 10 transparent pixels on every side. Nothing crosses from one cell into another.

### Hooking it up
- Export it in `src/assets.ts`.
- In `src/screen/Sprite.tsx`, replace the vine placeholder. Keep the `<svg>` with its `sprite vine` class and `viewBox="0 0 324 72"`, and draw the whole sheet inside it as an `<image>` 324 wide and 288 tall, at `y="0"`, `y="-72"`, `y="-144"` or `y="-216"` for the stance, including `asleep`. `Sprite` is already told the stance. Take out the fade `Sprite` puts on a sleeping snake, which is the stand-in for this pose.
- The end screen in `src/App.tsx` passes no stance and gets the coil.

## Look
Keep to look C from the Glowcap Hollow creatures: character through silhouette, markings and posture, with no cute faces and no strict realism.

Open these before drawing.

- `src/art/hollow-creatures.png` and `src/art/moss-boar.png`: the other painted creatures
- `src/art/glowcap-hollow.png`: the background and light

## Done when
- [ ] The file is at the path above, at the final size and format above, laid out as above.
- [ ] It follows the look Phil picked from the draft sheet.
- [ ] It faces the player, fills the three lanes and sits well beside the references at its size on a phone.
- [ ] The four poses can be told apart at game size without reading a label.
- [ ] No text, signature or border is painted into it.
- [ ] `npm test`, `npm run build` and `npm run touch` pass, and you have looked at it in the game at 360 × 640 in all four poses and on the end screen. In about 1 new Low Boughs fight in 3, the snake starts asleep.
- [ ] `Status:` in this file is `done`.
