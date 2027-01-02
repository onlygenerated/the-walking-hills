# 006 · The moss boar

Status: picked B

## Subject
The moss boar of Mossback Wallow, painted in its three stances on one sheet. It is a heavy old wild boar with living moss grown over its back in uneven clumps. The moss should look like a separate living thing riding on the boar, because the end screen says "The boar lies still. Its moss keeps moving."

Each pose is the whole body, seen from the side and facing left like the glow beetle, with no ground, plants, loose spores or shadow behind it. It is the same animal every time: same size, tusks and moss.

| Stance | Pose | What the player should read |
| --- | --- | --- |
| Tusk swing (`swing`) | Feet planted, head low and turned, tusks sweeping wide | It hits both of its lanes |
| Charge (`charge`) | Body stretched forward, head down, weight on the front legs | It is about to run at someone |
| Dazed (`dazed`) | Legs splayed, head hanging | It is harmless this round |

The charge pose must not suggest which of its two lanes it runs down. The screen already marks that on the lane itself.

## Use in the game
Skirmish screen in Mossback Wallow. The pose follows the boar's stance for the current round. The boar fills two lanes and is never in the waiting row. Its button is 226 px wide on a 360 x 640 phone, but the picture is drawn at 154 x 74, above one wide health bar (`.foe.wide` in `src/styles/skirmish.css`). It also shows at 154 px wide on the end screen, in the dazed pose.

The game adds a soft yellow glow when the selected hero faces it, and fades and tilts it when it is about to fall.

The background is a dark green and teal forest, where green moss can disappear. Give the moss a light edge or a lighter, yellower green.

## File
- **Name:** `moss-boar.png`
- **Goes in:** `src/art/`
- **Draft size:** one sheet of 3 looks as rows, labelled A, B and C, each row showing all three poses, so one choice covers all of them. Low quality, 1024 x 1024 or the closest the image tool offers.
- **Final size:** 1500 x 2160 pixels
- **Format:** PNG, transparent background
- **Hook it up:** yes, see below

### Layout of the final sheet
Three cells of 1500 x 720 stacked top to bottom. Each matches the 150 x 72 view box of the placeholder.

| Cell | Pixels down | Pose |
| --- | --- | --- |
| Top | 0 to 719 | Tusk swing |
| Middle | 720 to 1439 | Charge |
| Bottom | 1440 to 2159 | Dazed |

Center each pose in its cell, filling most of it, with at least 20 transparent pixels on every side. Nothing crosses from one cell into another.

### Hooking it up
- Export it in `src/assets.ts`.
- In `src/screen/Sprite.tsx`, replace the placeholder. Keep the `<svg>` with its `sprite boar` class and `viewBox="0 0 150 72"`, and draw the whole sheet inside it as an `<image>` 150 wide and 216 tall, at `y="0"`, `y="-72"` or `y="-144"` for the stance.
- `Sprite` is only told the kind today. Pass it the stance from `src/screen/Creatures.tsx`, and the dazed stance from the end screen in `src/App.tsx`.

`src/App.tsx` is a shared file, so check the open PRs first. See [File owners](../AGENTS.md#file-owners).

## Look
Phil chose B for the charcoal coat, ochre spirals and layered moss.
Phil chose look C for the Glowcap Hollow creatures: character through silhouette, markings and posture, with no cute faces and no strict realism. Keep to that. Both of those creatures glow, so keep glow off the boar.

Open these before drawing.

- `src/art/hollow-creatures.png`: the closest reference
- `src/art/glowcap-hollow.png`: the background and light
- `art-requests/drafts/005-boar-fight-screen.png`: how the boar sits on the screen, with today's placeholder

## Done when
- [ ] The file is at the path above, at the final size and format above, laid out as above.
- [ ] It follows the look Phil picked from the draft sheet.
- [ ] It sits well beside the references and still reads at its size on a phone.
- [ ] The three stances can be told apart at game size without reading a label.
- [ ] No text, signature or border is painted into it.
- [ ] `npm test`, `npm run build` and `npm run touch` pass, and you have looked at it in the game at 360 x 640, in all three stances and on the end screen.
- [ ] `Status:` in this file is `done`.
