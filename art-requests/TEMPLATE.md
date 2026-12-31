# NNN · Short title

Status: todo

## Subject
What the picture shows: who or what, pose, framing, and anything that must or must not appear.

## Use in the game
Which screen and moment it is for, what the player needs to read from it, and how large it appears on a 360 × 640 phone. Note any area that gets cropped, faded or covered.

## File
- **Name:** `short-name.png`
- **Goes in:** `src/art/`
- **Size:** width × height in pixels
- **Format:** PNG, opaque or transparent background
- **Hook it up:** what code should use it (start at `src/assets.ts`), or "no, add the file only"

## Look
Match the existing art. Open the closest references before drawing and name them here.

- `src/art/crossing.png`, `turning.png`, `ascent.png`: the giant in each fight, 1672 × 941
- `review/directions/art/expedition.png`: the five heroes, 2172 × 724
- `review/directions/art/mist.png`: the title painting, 1672 × 941
- `review/directions/art/mural.png`: the victory painting, 1672 × 941

Note here what must stay consistent, such as a character's clothes or the giant's markings.

## Done when
- [ ] The file is at the path above, at the size and format above.
- [ ] It sits well beside the references and still reads at its size on a phone.
- [ ] No text, signature or border is painted into it, unless the subject asks.
- [ ] If hooked up: `npm test` and `npm run build` pass, and you have looked at it in the game at 360 × 640.
- [ ] `Status:` in this file is `done`.
