# 009 · Glow beetle and puffcap, facing the player

Status: draft

## Subject
New art for the beetle and the puffcap, one pose per stance and one asleep, painted together on one sheet. They replace `src/art/hollow-creatures.png`. Both face the player (see [the art rules](README.md#how-creatures-are-drawn)). The beetle is redrawn from the front. The puffcap already faces the player. They are the same two creatures as today.

Each is the whole body, with no ground, plants, loose spores or shadow behind it.

| Creature | Pose | Shape |
| --- | --- | --- |
| Beetle | Watchful (`watchful`) | Standing square, head up |
| Beetle | Shelled up (`shelled`) | Pulled in under its shell, a low dome |
| Beetle | Biting lunge (`lunge`) | Reared forward at the player, jaws open |
| Beetle | Asleep | Flat, legs tucked, lights dim |
| Puffcap | Standing (`standing`) | Upright under its cap |
| Puffcap | Swelling (`swelling`) | Cap blown large and round |
| Puffcap | Slumped (`slumped`) | Sagging, cap drooped to one side |
| Puffcap | Asleep | Sunk down on its stem, cap over its face |

Tell poses apart by outline and height.

## Use in the game
As request 001: both skirmish rows and the end screens, about 104 × 74 in front and 40 × 30 while waiting, above a health bar.

## File
- **Name:** `hollow-creatures.png`, replacing the current one
- **Goes in:** `src/art/`
- **Draft size:** the look is already picked, so do not make several looks. Make one low-quality sheet showing one version of all eight poses, 1024 × 1024 or the closest the image tool offers, for Phil to approve. Set `Status: draft` as usual, and label it A.
- **Final size:** 2000 × 2880 pixels
- **Format:** PNG, transparent background
- **Hook it up:** yes, see below

### Layout of the final sheet
Cells of 1000 × 720 in two columns and four rows. Each matches the 100 × 72 view box.

| Row | Pixels down | Left (0 to 999) | Right (1000 to 1999) |
| --- | --- | --- | --- |
| 1 | 0 to 719 | `watchful` | `standing` |
| 2 | 720 to 1439 | `shelled` | `swelling` |
| 3 | 1440 to 2159 | `lunge` | `slumped` |
| 4 | 2160 to 2879 | Beetle `asleep` | Puffcap `asleep` |

Center each pose in its cell with at least 20 transparent pixels on every side. Nothing crosses from one cell into another.

### Hooking it up
In `src/screen/Sprite.tsx`, keep the `<svg>`, its `sprite` class and `viewBox="0 0 100 72"`, and the current CSS sizes, so the layout does not move. Draw the whole sheet as an `<image>` 200 wide and 288 tall, at `x="0"` for the beetle or `x="-100"` for the puffcap, and `y="0"`, `y="-72"`, `y="-144"` or `y="-216"` for the row. Row 4 is the `asleep` stance, which any creature can be in during a fight's first round. Take out the fade `Sprite` puts on a sleeping beetle or puffcap, which is the stand-in for these poses. The end screens can keep row 1.

## Look
Keep look C, which Phil picked: character through silhouette, markings and posture, with no cute faces and no strict realism. Open `src/art/hollow-creatures.png`, `src/art/moss-boar.png` and `src/art/glowcap-hollow.png`.

## Done when
- [ ] The file is at the path above, at the final size and format above, laid out as above.
- [ ] Phil approved the draft sheet and the final follows it.
- [ ] Both face the player and read as the same two creatures as before.
- [ ] A sleeping beetle and puffcap in a fight's first round show the new asleep poses.
- [ ] The stances can be told apart in the front row without reading a label, and beetle from puffcap at 40 × 30.
- [ ] No text, signature or border is painted into it.
- [ ] `npm test`, `npm run build` and `npm run touch` pass, and you have looked at it in the game at 360 × 640.
- [ ] `Status:` in this file is `done`.
