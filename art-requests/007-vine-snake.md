# 007 · The vine snake

Status: todo

## Subject
The vine snake of Low Boughs, painted in four poses on one sheet. It is a snake that passes for one more hanging vine until it moves. Its body should read as bark, leaf and vine, and its eyes are what give it away. The fight's intro line is "One of the vines lets go of its branch, and it has eyes."

It faces the player, as if looking down at the heroes below it (see [the art rules](README.md#how-creatures-are-drawn)). Each pose is the whole snake, hanging from the top of its cell, with no branch, ground, plants or shadow behind it. It is the same animal every time.

| Pose | Shape | What the player should read |
| --- | --- | --- |
| Lash (`lash`) | Body swept out to both sides, stretched wide and flat, head facing the player | It hits the heroes beside it and not the one in front |
| Coil (`coil`) | Wound tight and rising, head drawn back, aimed at the player | It is about to strike straight ahead and grab |
| Squeeze (`squeeze`) | Wrapped in tight loops around empty space where a hero would be, head low | It has someone and is crushing them |
| Asleep (no stance yet) | Hanging still and straight, eyes shut | Easily taken for one more vine |

Tell the poses apart by outline and height: wide, tall and wound, thick knot, thin line.

## Use in the game
Skirmish screen in Low Boughs. Two vine snakes can stand side by side in different poses. The picture is about 104 × 74 on a 360 × 640 phone, above a health bar, and also shows on the end screen. The game adds a soft yellow glow when the selected hero faces it, and fades and tilts it when it is about to fall.

The background is a dark green and teal forest full of hanging vines. A moving snake must stand out against it, so give it a light edge or a yellower green than the background. It should also sit beside the other painted creatures.

## File
- **Name:** `vine-snake.png`
- **Goes in:** `src/art/`
- **Draft size:** one sheet of 3 looks as rows, labelled A, B and C, each row showing all four poses, so one choice covers all of them. Low quality, 1024 × 1024 or the closest the image tool offers.
- **Final size:** 1000 × 2880 pixels
- **Format:** PNG, transparent background
- **Hook it up:** yes, see below

### Layout of the final sheet
Four cells of 1000 × 720 stacked top to bottom. Each matches the 100 × 72 view box of the placeholder.

| Cell | Pixels down | Pose | Stance |
| --- | --- | --- | --- |
| 1 | 0 to 719 | Lash | `lash` |
| 2 | 720 to 1439 | Coil | `coil` |
| 3 | 1440 to 2159 | Squeeze | `squeeze` |
| 4 | 2160 to 2879 | Asleep | none yet, do not hook up |

Center each pose in its cell with at least 20 transparent pixels on every side. Nothing crosses from one cell into another.

### Hooking it up
- Export it in `src/assets.ts`.
- In `src/screen/Sprite.tsx`, replace the vine placeholder. Keep the `<svg>` with its `sprite vine` class and `viewBox="0 0 100 72"`, and draw the whole sheet inside it as an `<image>` 100 wide and 288 tall, at `y="0"`, `y="-72"` or `y="-144"` for the stance. `Sprite` is already told the stance.
- The end screen in `src/App.tsx` passes no stance. Use the asleep cell there only if it reads as fallen, otherwise the coil.

## Look
Keep to look C from the Glowcap Hollow creatures: character through silhouette, markings and posture, with no cute faces and no strict realism.

Open these before drawing.

- `src/art/hollow-creatures.png` and `src/art/moss-boar.png`: the other painted creatures
- `src/art/glowcap-hollow.png`: the background and light

## Done when
- [ ] The file is at the path above, at the final size and format above, laid out as above.
- [ ] It follows the look Phil picked from the draft sheet.
- [ ] It faces the player and sits well beside the references at its size on a phone.
- [ ] The four poses can be told apart at game size without reading a label.
- [ ] No text, signature or border is painted into it.
- [ ] `npm test`, `npm run build` and `npm run touch` pass, and you have looked at it in the game at 360 × 640 in all three stances and on the end screen.
- [ ] `Status:` in this file is `done`.
