# Overnight build

Target the original BRIEF.md with the Living Field Guide art in review/directions, using Ridgeline. Keep the porcelain concept separate. No deployment.

- [x] Deterministic example turn, free editing, automated rule checks
- [x] Seeded runs, four postures, five kits, upgrades, saves
- [x] Art progression, motion, audio, field guide and accessibility
- [x] Simulations, touch regression, tuning, build, documentation and portable game

Resume by reading BRIEF.md, this file, git status and the latest tests. Follow through each remaining checkpoint.
Stage 1 passed eight combat checks and a Chromium touch swap in the practice scene. Next replace the single-turn harness with the run controller.

User steering: different new illustrations each fight, from faded field guide to legible psychedelic mural. After all game work, deliver three separate new design mockups and sample art with giant vs tiny protagonist scale. Leave the porcelain study out of the build.

Engine checkpoint: npm test passes all 12 tests including seeded turns, cooldowns, both support targets and upgrades. Each kit now includes renewable non-attack options even when hidden.

Stage 2 and 3 passed the full seed 101 touch replay in 6, 8 and 8 turns including both camps. The offline game also fits 320, 360, 390 and desktop widths. Final check to run after giving Embers an always-available single attack. Remaining tasks are the final report, game package and three additional art studies.
Game verified and packaged. See README.md, PLAYTEST.md and docs for results. Additional art directions remain independent of this build.

- [x] Separate follow-up studies completed after packaging the game. Open review/scale/Art-review.html to compare The Weather Office, Lantern Tide and Fault Lines. Verified all views at 360 and 1200 pixels in Chromium. Each includes a full turn, selected Pike, a storefront tile and full-size art. The game retains the field-guide progression.

- [x] Playtest revision. Heroes move only by drag. A steady board keeps small portraits and six actions visible. The notched bar shows forecast HP and stripes for planned damage. Production build and 16 tests passed. Seed 101 completed via touch in 6, 8 and 8 turns. Standalone offline and mouse checks passed. See PLAYTEST.md.

- [x] Moved the action buttons between the party and the giant, with planned moves above each hero. Highlighted the matching body part. Checked alignment on the full 6/8/8 touch replay. All 16 rule tests, offline viewport checks and desktop mouse checks passed.

- [x] Removed basic attack previews from unplanned heroes. Gold shows planned damage and green shows targets or support. Verified switch, undo, reset, dual targets, 16 rule tests, offline viewports and seed 101 touch replay in 6/8/8 turns.

- [x] Removed Practice and moved the example turn into the rule tests. Fresh journeys start on turn one. Verified that the previous build’s saved plan resumes, the 16 tests pass, and the touch replay wins in 6/8/8 turns. Optional future idea from playtesting is a first-play sequence highlighting the next step during the first round.

- [x] Matched action colors and symbols across buttons, targeting, preview, planned moves and camp descriptions. Verified rendered colors, 44 pixel action heights with all upgrades, offline sizes, 16 rules tests and a full 6/8/8 touch replay.

- [x] Replaced the named action grid with five aligned squares and a shared six-icon picker. Hold a planned or available action for details, including actions still resting. Incoming effects are independent marks below the hero. Cancel preserves a fully planned turn, and drops only work in the formation. Verified with 16 rule tests, a seed 101 touch victory in 6/8/8 turns, four offline viewport sizes, mouse and keyboard checks, and a previous-version save.

- [x] Added faint vertical rules between lanes. Opening the six choices dims the board around the picker and the hero’s current lane. Targeting restores the full board. Verified center and edge lanes, swapping, all three fights in 6/8/8 turns, four offline viewport sizes and all 16 rule tests.

- [x] Reserved space below NOW and NEXT, used action throughout player-facing text, and kept the battle header behind the field notes. Checked the turn-five Stitch layout with and without healing, guide and camp text, 16 rule tests and four offline viewport sizes.
