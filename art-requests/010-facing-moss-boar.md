# 010 · The moss boar, facing the player

Status: draft

## Subject
New art for the moss boar, one pose per stance and one asleep, on one sheet. It replaces `src/art/moss-boar.png` from request 006. It faces the player (see [the art rules](README.md#how-creatures-are-drawn)). It is the same animal: charcoal coat, ochre spirals, layered moss and tusks.

Each is the whole body, with no ground, plants, loose spores or shadow behind it.

| Pose | Shape | What the player should read |
| --- | --- | --- |
| Tusk swing (`swing`) | Close to today's: feet planted, head low and turned, tusks sweeping wide | It hits both of its lanes |
| Charge (`charge`) | Coming straight at the player, head down, tusks first | It is about to run at someone |
| Dazed (`dazed`) | Close to today's: legs splayed, head hanging | It is harmless this round |
| Asleep | Lying down, eyes shut | It has not noticed you |

The charge must not suggest which of its two lanes it runs down. The screen marks that on the lane.

## Lane names
The boar fills two lanes, and each names the part pictured in it (Phil, 2027-01-02, quoted in request 008): swing "Tusks / Flank", charge "Tusks / Haunch", dazed and asleep "Head / Flank". So the head stays on the left and the body on the right. A charge drawn head-on, as on the first draft sheet, would not match. If a picked look needs other names, ask Claude Code to change them in `src/creatures.ts`.

## Use in the game
As request 006: the picture is drawn at about 154 × 74 above one wide health bar, and on the end screen in the dazed pose.

## File
- **Name:** `moss-boar.png`, replacing the current one
- **Goes in:** `src/art/`
- **Draft size:** the look is already picked, so do not make several looks. Make one low-quality sheet showing one version of all four poses, 1024 × 1024 or the closest the image tool offers, for Phil to approve. Set `Status: draft` as usual, and label it A.
- **Final size:** 1500 × 2880 pixels
- **Format:** PNG, transparent background
- **Hook it up:** yes, see below

### Layout of the final sheet
Four cells of 1500 × 720 stacked top to bottom. Each matches the 150 × 72 view box.

| Cell | Pixels down | Pose |
| --- | --- | --- |
| 1 | 0 to 719 | Tusk swing |
| 2 | 720 to 1439 | Charge |
| 3 | 1440 to 2159 | Dazed |
| 4 | 2160 to 2879 | Asleep |

Center each pose in its cell with at least 20 transparent pixels on every side. Nothing crosses from one cell into another.

### Hooking it up
In `src/screen/Sprite.tsx`, keep the `<svg>` with its `sprite boar` class and `viewBox="0 0 150 72"`, and make the `<image>` 150 wide and 288 tall. The `y` values for the three stances stay the same, and the `asleep` stance uses `y="-216"`. Any creature can be asleep during a fight's first round. Take out the fade `Sprite` puts on a sleeping boar, which is the stand-in for this pose.

## Look
Keep look B, which Phil picked in request 006. Open `src/art/moss-boar.png`, `src/art/hollow-creatures.png` and `src/art/glowcap-hollow.png`.

## Done when
- [ ] The file is at the path above, at the final size and format above, laid out as above.
- [ ] Phil approved the draft sheet and the final follows it.
- [ ] It faces the player and reads as the same boar as before.
- [ ] All four poses, asleep included, can be told apart at game size without reading a label.
- [ ] No text, signature or border is painted into it.
- [ ] `npm test`, `npm run build` and `npm run touch` pass, and you have looked at it in the game at 360 × 640.
- [ ] `Status:` in this file is `done`.
