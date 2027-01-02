# The Walking Hills · vertical slice checks

## What was tested

The production build passed TypeScript and 16 automated rule tests. A Playwright run used touch input at 360 × 640. It checked starting a fresh journey, returning to the title, continuing a save, locks, swaps, undo, reset, six actions, healing, adjacent attacks, cooldowns, refreshing an edited plan, the menu, forced defeat, a crowded five-hit forecast, both upgrade screens, victory and replay. The full seed 101 run used taps and drags for every plan, comparing saved state and forecast to the engine after each commit. It finished in **6 / 8 / 8 turns**. The planner provided the decisions. This is a browser regression check, not a human difficulty study.

The portable file was also exercised in offline Chromium, with size checks at 320 × 568, 360 × 640, 390 × 844 and 1280 × 800. Physical phones, iOS Safari and human listening tests remain unverified. At widths below 360 the entire board scales down, including touch targets.

### Action squares

[Turn one](docs/unplanned.png) has five empty squares. The touch test checks that six options replace them without moving the board. It holds an option, a planned action and a [resting option](docs/resting.png), checking that release leaves details open and that dismissal preserves the saved plan. [Choosing Lunge](docs/planned.png) restores the five squares and shows damage comparisons.

The [second-fight test formation](docs/formation.png) puts a heal, a shield and a boost on Pike, with Cinder locked. Compare [Pike’s six options](docs/formation-expanded.png), [details with boost](docs/formation-detail.png) and [a formation swap](docs/formation-swapped.png). This is a constructed state for layout testing. The regression check cancels the picker with all five actions filled and verifies that the saved turn is unchanged before swapping the first two heroes. The standalone game also passed a cancellation while targeting a shield with a complete plan and a preview of a strike that reactivates a boost.

### Lane visibility

In the [planned turn](docs/formation.png), four faint dividers connect the parts, squares and heroes. Opening [Cinder’s picker](docs/center-lane.png) keeps the center lane and all six choices bright. The touch test checks that Cinder lines up with Saddle and that Pike lines up with Jaw after the swap. It also checks that the shade clears before a second strike or a boost needs a target.

### Lock spacing and action wording

In this [turn five layout](docs/locked.png), Stitch is locked now and Warden will be locked next turn. The labels have six pixels of clearance above the active lane’s bottom rule at 360 × 640, including when [Stitch receives a heal](docs/lock-effect.png). The check also covers the [field notes](docs/guide-action.png) and [camp upgrade](docs/camp1.png) text.

### Action colors

The touch test compares the effect type and ink color on the preview and the planned move or highlighted recipient. [Attacks](docs/planned.png) use gold, [shields](docs/shield.png) blue, [boosts](docs/boost.png) purple and [healing](docs/heal.png) green. With all upgrades equipped, the six choices are each 52 pixels high at 360 × 640, including borders.

### Drag controls and fixed layout

- The layout check verifies the order of the giant’s parts, damage comparison, shared action strip and heroes. It compares the selected hero’s column with the highlighted body part, damage and move after a drag and before every turn is committed.
- On the opening turn, choosing Lunge and tapping Warden kept Pike on the Horn with the giant at 137 projected HP. Dragging Pike onto Warden changed the forecast to 143. Undo restored 137. A fast drag from Pike to Stitch followed by Reset restored both order and choices.
- Tested canceled drags, drops outside the party, locked heroes in both directions, moving into an empty place, targeting support abilities and canceling a pending target. The giant, heroes and action strip kept their positions when selecting another hero or changing a strike.
- The standalone bundle passed touch drag and undo at all four viewport sizes above. A desktop mouse check saved a formation swap and a targeted heal in the previous build. The updated build restored that plan on the same origin and a confirmed restart opened turn one with no actions selected. These offline checks served the HTML through a local Playwright route because the managed Chromium browser blocks direct file URLs.

## Balance

Each strategy played seeds 101 through 150 with the first offered upgrade. Strategies see only the current turn. The controller tries the previous formation and up to one swap, except for the fixed and basic strategies. For each, it starts from the strongest available direct attacks then makes a single pass through the heroes to test alternatives. Basic and match use the first legal choice only. Averages count cleared encounters, so later numbers can reflect a smaller sample.

| Strategy | Fight 1 cleared | Fight 2 cleared | Run wins | Mean turns on clears, by fight |
|---|---:|---:|---:|---|
| Basic, stay put | 0 | 0 | 0 | — |
| Basic, seek openings | 1 | 0 | 0 | 18 / — / — |
| Consider defense, stay put | 50 | 50 | 39 | 7.0 / 8.3 / 12.4 |
| Maximize immediate damage | 50 | 20 | 0 | 6.3 / 8.0 / — |
| Balance damage, health and mobility | 50 | 50 | 50 | 6.4 / 7.1 / 8.7 |
| Prefer exposing Caller to hits | 50 | 50 | 50 | 7.0 / 7.9 / 10.3 |

Five balanced examples, in order of play, were 101 (6/8/8), 102 (7/7/9), 103 (6/7/8), 104 (6/7/10) and 105 (6/7/8). The full ranges were 6–7, 6–8 and 7–20. The third fight can run long. The fixed strategy reached 27 turns on one winning final fight.

## What needs work

- **The safe gap remains exploitable.** Caller fell at least once in all 50 sacrifice runs. They still won but averaged about three more total turns. Empty places deliberately absorb no damage, as specified. A human test should compare decision effort as well as turns. Try more rolls that reward keeping all five active before changing the empty-place rule.
- **Strong moves recur.** Quake, Wildfire and Lunge were the three most selected moves in balanced play. These results predate the change that applies boosts to every part hit. Wide attacks may now be stronger. Another tuning pass should compare these moves against saving them and test less predictable upgrade choices. Winning 39 runs without moving suggests formation changes could matter more.
- **Difficulty is provisional.** The optimizer is strong, but weak basic-only strategies rarely clear the opening. Check first-time comprehension, reluctance to use actions with long cooldowns and the number of taps per turn with human players before adding more difficulty. The 15–25 minute goal has not been timed with people.
- The illustrated poses transition with particles, attack marks, numerical feedback and sound. They are distinct plates, not fully rigged creature animations. All generated artwork should receive a final continuity review before commercial release.

## Skirmishes

Run `npm run balance -- 300 skirmish`. Each player habit fought seeds 101 through 400. They see only the current round. The seed shuffles who stands where and rolls every stance. Careful play weighs every legal plan and formation, which makes it stronger than most people.

### Hollow's Edge, the first fight

| Habit | Wins | Rounds | Share of wins by rounds | HP left on a win, out of 29 | Ran per fight |
|---|---:|---:|---|---:|---:|
| Careful, weighs damage given and taken | 300 / 300 | 2 to 4 | 2: 55%, 3: 34%, 4: 10% | 23.1 | 0.9 |
| Most damage now, ignores hits | 300 / 300 | 2 to 4 | 2: 57%, 3: 41%, 4: 3% | 19.8 | 1.0 |
| Careless, strongest attack and never moves | 295 / 300 | 2 to 6 | 2: 19%, 3: 44%, 4: 27%, 5+: 10% | 14.7 | 0.7 |
| Random legal actions | 231 / 300 | 2 to 17 | mostly 5 to 8 | 9.4 | 0.5 |
| Basic attack only, never moves | 31 / 300 | 4 to 9 | mostly 6 | 3.0 | 0.0 |

### Glowcap Hollow, the second fight

| Habit | Wins | Rounds | Share of wins by rounds | HP left on a win, out of 29 | Ran per fight |
|---|---:|---:|---|---:|---:|
| Careful | 300 / 300 | 2 to 5 | 2: 26%, 3: 28%, 4: 42%, 5: 4% | 19.1 | 1.5 |
| Most damage now | 288 / 300 | 2 to 8 | 2: 29%, 3: 33%, 4: 30%, 5+: 8% | 14.6 | 1.5 |
| Careless | 223 / 300 | 3 to 9 | 3: 13%, 4: 30%, 5: 37%, 6+: 20% | 7.8 | 0.7 |
| Random | 68 / 300 | 3 to 17 | mostly 5 to 11 | 6.9 | 0.5 |
| Basic attack only | 4 / 300 | 3 to 9 | 7 or 8 | 2.0 | 0.1 |

Before stances, careful play won Glowcap Hollow in exactly four rounds every time, and careless play won 227 of 300. The fight is about as hard as it was, with its length now varying. To keep it that way without the beetles' bonus, its creatures gained 2 HP each and hit a little harder.

Cleared lanes are still sometimes idle. The tool prints how often a hero there had nothing useful to do.

### Mossback Wallow, the third fight

The boar has 32 HP, the beetle 16 and the puffcap 22. A tusk swing hits 2 in both lanes and a charge hits 7 in one. Careful play counts a dazed boar as worth 8 HP, since it otherwise sees only one round ahead.

| Habit | Wins | Rounds | Share of wins by rounds | HP left on a win, out of 29 | Charges blocked |
|---|---:|---:|---|---:|---:|
| Careful | 300 / 300 | 3 to 5 | 3: 23%, 4: 64%, 5: 13% | 19.8 | 110 of 277 |
| Most damage now | 287 / 300 | 3 to 10 | 3: 29%, 4: 57%, 5+: 14% | 13.3 | 0 of 323 |
| Careless | 176 / 300 | 3 to 11 | 4: 12%, 5: 27%, 6: 38%, 7+: 21% | 7.5 | 0 of 395 |
| Random | 51 / 300 | 3 to 19 | mostly 8 to 13 | 6.2 | 11 of 766 |
| Basic attack only | 0 / 300 | 4 to 7 | none | none | 0 of 715 |

Careful play met a charge in 68% of fights and blocked one in 37%.

An earlier version had the boar paw for a round, showing where it would charge. Taking that round away with the old numbers, a swing of 4 and 36 boar HP, cut careless wins from 63% to 8% and the most-damage habit from 99% to 57%, because the boar then hit every round.

### Low Boughs, the fourth fight

One vine snake with 50 HP across all three lanes. "Avoids a grab" is careful play that counts a coming squeeze as worth minus 5.

| Habit | Wins | Rounds | Share of wins by rounds | HP left on a win, out of 29 | Coils that held |
|---|---:|---:|---|---:|---:|
| Careful | 300 / 300 | 3 to 4 | 3: 75%, 4: 25% | 17.1 | 267 of 267 |
| Avoids a grab | 300 / 300 | 3 to 4 | 3: 75%, 4: 25% | 16.9 | 139 of 267 |
| Most damage now | 286 / 300 | 3 to 4 | 3: 79%, 4: 21% | 12.8 | 267 of 281 |
| Careless | 225 / 300 | 3 | 3: 100% | 14.7 | 267 of 281 |
| Random | 69 / 300 | 3 to 9 | mostly 4 to 7 | 8.9 | 390 of 610 |
| Basic attack only | 0 / 300 | 4 to 6 | none | none | 383 of 525 |

The careful player takes every grab, but avoiding grabs finishes just as fast for about the same HP. So the hold is not yet a hard choice in simulation.

### Beating Floor, the fifth fight

An orchid with 28 HP between two 11 HP roots, and a third root waiting. "Race" is careful play that also counts each HP off the orchid 3 more. "Cut" counts each root cut as worth 5 more.

| Habit | Wins | Rounds | Share of wins by rounds | HP left on a win, out of 29 | Roots cut | Orchid healed |
|---|---:|---:|---|---:|---:|---:|
| Careful | 300 / 300 | 4 to 5 | 4: 69%, 5: 31% | 17.0 | 2.9 | 2.5 |
| Race | 298 / 300 | 3 to 6 | 3: 22%, 4: 67%, 5: 9%, 6: 1% | 14.5 | 2.1 | 3.1 |
| Cut | 300 / 300 | 4 to 5 | 4: 69%, 5: 31% | 16.8 | 3.0 | 2.5 |
| Most damage now | 264 / 300 | 3 to 6 | 4: 70%, 5: 27%, 6: 3% | 9.6 | 2.8 | 2.1 |
| Careless | 141 / 300 | 4 to 8 | 5: 70%, 6: 19% | 8.0 | 2.9 | 5.1 |
| Random | 8 / 300 | 4 to 17 | mostly 7 to 13 | 4.4 | 2.1 | 14.1 |
| Basic attack only | 0 / 300 | 4 to 11 | none | none | 1.8 | 8.4 |

Careful play cuts nearly every root without being told to, so leaning on roots changes little. Racing is a little faster and costs health.

## Sleeping start

Careful and careless play, 300 fights each, with and without creatures found asleep. No health was changed. `AWAKE=1 npm run balance -- 300 skirmish` gives the numbers without sleep. The tables above are without it.

| Fight | Habit | Wins, awake | Wins, sleep | Rounds, awake | Rounds, sleep | HP left, awake to sleep |
|---|---|---:|---:|---|---|---|
| Hollow’s Edge | Careful | 300 | 300 | 2: 55%, 3: 34%, 4: 10% | 2: 56%, 3: 38%, 4: 6% | 23.1 to 26.1 |
| Hollow’s Edge | Careless | 295 | 298 | 2: 19%, 3: 44%, 4: 27%, 5: 8%, 6: 2% | 2: 22%, 3: 48%, 4: 20%, 5: 8%, 6: 2% | 14.7 to 17.7 |
| Glowcap Hollow | Careful | 300 | 300 | 2: 26%, 3: 28%, 4: 42%, 5: 4% | 2: 51%, 3: 29%, 4: 19%, 5: 2% | 19.1 to 22.4 |
| Glowcap Hollow | Careless | 223 | 248 | 3: 13%, 4: 30%, 5: 37%, 6: 8%, 7: 10%, 8: 1%, 9: 1% | 2: 4%, 3: 21%, 4: 25%, 5: 35%, 6: 5%, 7: 9% | 7.8 to 11.4 |
| Mossback Wallow | Careful | 300 | 300 | 3: 23%, 4: 64%, 5: 13% | 2: 5%, 3: 44%, 4: 44%, 5: 7% | 19.8 to 22.1 |
| Mossback Wallow | Careless | 176 | 226 | 3: 2%, 4: 12%, 5: 27%, 6: 38%, 7: 16%, 8: 3%, 9: 1%, 10: 1% | 3: 4%, 4: 13%, 5: 31%, 6: 35%, 7: 12%, 8: 3%, 9: 1% | 7.5 to 11.3 |
| Low Boughs | Careful | 300 | 300 | 3: 75%, 4: 25% | 2: 29%, 3: 53%, 4: 18% | 17.1 to 20.6 |
| Low Boughs | Careless | 225 | 247 | 3: 100% | 3: 100% | 14.7 to 16.6 |
| Beating Floor | Careful | 300 | 300 | 4: 69%, 5: 31% | 2: 12%, 3: 3%, 4: 71%, 5: 14% | 17.0 to 19.6 |
| Beating Floor | Careless | 141 | 203 | 4: 4%, 5: 70%, 6: 19%, 7: 6%, 8: 1% | 4: 6%, 5: 71%, 6: 18%, 7: 4% | 8.0 to 9.8 |

Every fight gets easier, mostly for careless play. A sleeping orchid takes 2x from everything, so careful play now wins Beating Floor in 2 rounds about 1 time in 8.

## The full run

Simulated, with the default items. See HANDOFF.md for what changed and why. `node --experimental-strip-types tools/lab.mjs 1000 choosy` prints the whole report.

| Fight | Lost there, out of 1000 runs | Rounds to win | Party health left |
|---|---:|---:|---:|
| Hollow’s Edge | 0 | 2.5 | 88% |
| Mossback Wallow | 0 | 4.4 | 74% |
| Glowcap Hollow | 0 | 2.9 | 80% |
| Low Boughs | 34 | 3.9 | 62% |
| Slipped Bank | 0 | 3.7 | 75% |
| Beating Floor | 2 | 5.2 | 65% |
| Longbarrow | 111 | 8.3 | 31% |

This is the player who chooses items well. It won 85%, and one run was unfinished after 60 rounds.
