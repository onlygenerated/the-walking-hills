# Current handoff
The three-fight journey and the first skirmish, Glowcap Hollow, are playable. Read README.md for controls and build steps, and DECISIONS.md for the lane rule.

Use main for stable play, develop for integration, and codex and claude for previews. The Pages dashboard maps them to /play/, /dev/, /codex/ and /claude/ under the project URL.

## Latest change, on claude
- A fight now sets its own party and enemies. `plan.order` holds the hero in each lane, so its length is the lane count. `foes`, `front` and `queue` hold a skirmish's creatures, who faces which lane and who waits. An enemy can fill several lanes.
- Longbarrow is treated as one enemy in all five lanes. Its saves keep their old shape, so journeys in progress still load.
- Skirmish is a second button on the title screen. It saves under its own key and never touches the journey.
- Creature rules and numbers live in src/foes.ts and src/skirmish.ts.

## Preview publishing
- Skipped publish runs (pull request checks, failed checks) no longer share the publish queue, so they cannot cancel a waiting publish.
- GitHub reads this workflow from main, so the fix does nothing until pages.yml reaches main.

## For the final art
Request 001 in art-requests/ covers both creatures on one sheet, and request 003 covers the background. Placeholder drawings are in src/Creatures.tsx. Replace `Sprite` (100 x 72 box, also used at 40 x 30 in the waiting row) and the `backdrop` drawing (360 x 220, the top 76 pixels sit under the header). Everything else in the scene is text and health bars.

## Checks
- 32 rule tests and the production build pass. The original 16 tests are unchanged.
- npm run touch passes at 360 x 640 for the journey and the skirmish, with no overflow. It compares each skirmish turn on screen with the rules, and plays a win and a loss.
- The journey balance output is identical before and after the change. See PLAYTEST.md for skirmish numbers.

## Unresolved
- Nobody has played the skirmish on a real phone yet.
- Careful play wins every time in four turns. Judge difficulty with people before changing numbers.
- On the last turn, heroes in cleared lanes often have nothing useful to do. PLAYTEST.md has a suggested fix if it bothers players.
- The older balance table in PLAYTEST.md predates the change that applies boosts to every part.
