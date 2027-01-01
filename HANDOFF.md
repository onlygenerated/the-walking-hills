# Current handoff
The three-fight journey and three skirmishes, Hollow's Edge, Glowcap Hollow and Mossback Wallow, are playable. Read README.md for controls and build steps, and DECISIONS.md for the lane rule.

Use main for stable play, develop for integration, and codex and claude for previews. The Pages dashboard maps them to /play/, /dev/, /codex/ and /claude/ under the project URL.

## Who does the screens
Codex now owns screens and wording, and Claude Code owns rules, balance and tests. See "Who does what" in AGENTS.md. Screen requests share the art queue; 004 asks for skirmish creatures that read without sentences. Docs only, so no checks were run.

## The moss boar, on claude
- Mossback Wallow is a third skirmish against a boar that fills two lanes, a beetle and a waiting puffcap. DECISIONS.md has the rules, src/foes.ts the stances and src/skirmish.ts the HP.
- Phil asked for no warning before a charge, so the pawing stance and the 16 damage break are gone. Blocking the charge is the one way to daze the boar.
- Screen request 005 asks Codex for the boar's screen. The boar is a drawn placeholder and no art request exists for it.
- Request 004, in PR 11 from codex, replaces the text over creatures with cards and small badges. It and this branch both change Board.tsx, Creatures.tsx, lanes.ts and touch-skirmish.mjs, so whichever merges second has to combine them. Leave the nerve entry out of the boar's card.
- Checked with 51 rule tests, the build and npm run touch at 360 x 640, which plays the boar fight twice. The balance output for the two earlier skirmishes is unchanged.
- Careful play takes 4 rounds about 6 times in 10 and blocks a charge in 37% of fights. Nobody has played it on a phone.

## Earlier change
- Creatures take a stance each round and can be scared off by spare damage. DECISIONS.md has the rules, src/foes.ts the numbers.
- Two skirmishes are on the title screen. Hollow's Edge is the new first fight and leads on to Glowcap Hollow. Each has its own save. Rosters are in src/skirmish.ts.
- Skirmishes saved by older builds are not loaded, because those creatures have no stance. Journey saves are unchanged.
- This branch includes the creature art from PR 6 and the background from PR 8. Every stance uses the same two pictures and a text label.

## Preview publishing
- Skipped publish runs (pull request checks, failed checks) no longer share the publish queue, so they cannot cancel a waiting publish.
- GitHub reads this workflow from main, so the fix does nothing until pages.yml reaches main.

## Glowcap Hollow art
- Request 001 uses look C in `src/art/hollow-creatures.png` in both rows and on the end screen.
- Request 003 uses the mossy arch behind both skirmishes and their end screens. Checked at 360 × 640 with the creatures and stance labels on top. Revisit variations after playtesting.

## Checks
- 39 rule tests and the production build pass.
- npm run touch passes at 360 x 640 for the journey and both skirmishes, with no overflow. It compares every skirmish turn on screen with the rules, including who will run.
- The journey balance output is identical before and after the change. See PLAYTEST.md for skirmish numbers.

## Unresolved
- Nobody has played the stances on a real phone yet. Judge them with people before asking Codex for the four new poses. No art request exists for those.
- Careful play still wins every time.
- Basic attacks alone rarely win even the first fight.
- The older journey balance table in PLAYTEST.md predates the change that applies boosts to every part.
