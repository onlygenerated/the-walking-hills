# The Walking Hills

[Shared handoff](HANDOFF.md) · [Roadmap](ROADMAP.md) · [Design decisions](DECISIONS.md)
A single-player, portrait tactics game. Five travelers face Longbarrow, a living hillside. Fight three times, choosing a replacement action after each of the first two encounters. The illustrations progress from a faded botanical plate to a bright jungle mural. One run ends in victory or a party wipe.

## Play

Open the downloaded **Walking-Hills.html** in a current browser. It contains its own artwork, fonts, sound generator and code. If your mobile file viewer blocks scripts, use the Vite build served over HTTP. Storage on local files is browser-dependent. Keep using the same browser and location for saves.

1. Choose **Begin journey** to start on turn one with all five heroes at full health and no moves chosen. If you already have a saved expedition, **Continue journey** restores your turn.
2. Tap the **+** or planned action above a hero. Six icons replace the five action squares in the same space. Tap an icon to choose it. For a targeted action, tap the highlighted recipient. For a double strike, tap the second, neighboring place. Its direction travels with the attacker. Cancel returns to your previous plan.
3. Hold an icon for about half a second to inspect a planned action or one of the six choices. On desktop you can also right-click or press **I** with the square focused. Close with **×**, a tap outside or **Escape**. Each square shows the effect and base power. The smaller number on a planned attack includes bonuses. A sandglass shows full turns of rest after use. On a resting action, T5 means ready on turn 5.
4. Drag a hero by the portrait, name or health area onto another hero or a gap. Release outside the party to cancel. Tapping never moves anyone. Finish or cancel a pending target selection before moving. The notched bar shows projected HP out of maximum. Stripes mark the damage planned this turn. Tap the bar for current HP. Tap a part to inspect the hit.
5. Gold marks attacks, blue shields, purple boosts and green healing. The number below a hero shows projected HP. A signed number shows the net change. The effects each hero receives appear together under their health. Tap the hero to compare their planned attack across the five places. NOW holds a hero this turn and NEXT forecasts a lock. Fully absorbing the hit prevents the lock.
6. Allies keep their targets through swaps. Warden needs a neighbor. A hidden place allows support only. An unlisted weapon does normal damage. A guarded weapon does zero. Boost adds attack power to every hit before each part’s multiplier is applied.
7. Revise until all living heroes have valid choices. Reset restores the opening formation and plan. Commit resolves healing, protection and boosts, then attacks, then retaliation if the giant survived. Tap to skip playback. Nothing rerolls on refresh. Continue journey restores the last saved state.
8. The menu offers field notes, sound, quick playback and restart. Sound is optional and off by default. Replay seed repeats the starting conditions. A new run replaces the previous one.

## Skirmish

Five skirmishes are on the title screen for Pike, Warden and Cinder. **Hollow's Edge** has one glow beetle and two puffcaps. **Glowcap Hollow** is harder, with two of each. **Mossback Wallow** has a moss boar that fills two lanes, a beetle and a puffcap. **Low Boughs** has one great vine snake across all three lanes. **Beating Floor** has a strangler orchid that its feeding roots keep healing. Each saves separately from the journey. The controls are the same, with these rules on top.

- You only hit the lane in front, and a creature only hits the hero in front of it. Extra creatures wait behind the front row and step into the first lane that opens. They act from the next turn.
- A cleared lane is safe and has nothing to attack. Shield, heal, boost, strike two lanes or swap. If a hero falls, their lane closes.
- Each creature takes a stance every round, which sets its hit and weakness. Tap one for details. A puffcap bursts on the hero in front when it falls.
- The vine snake lashes its left and right lanes for 6, or coils the middle one for 6. A coil that takes any health holds that hero in place and squeezes them for 8 next round.
- The moss boar never runs. Each round it tusk swings for 2 in both lanes or charges one of them for 7. Block all 7 and it is dazed next round, when it does no harm and takes 2x from everything.
- Damage past a creature's last HP can scare off the next one waiting, or the weakest in front. Beetles run at 3 spare damage, puffcaps at 5. The forecast shows who will run.

## Full run

**Full run** on the title screen is seven fights in a row, with everyone healed between them: Hollow's Edge, Mossback Wallow, Glowcap Hollow, Low Boughs, Slipped Bank, Beating Floor and Longbarrow. Stitch and Caller join for the last. Losing a fight ends the run.

- Beaten creatures sometimes leave a resource behind, and bosses always do. Scared ones take it with them. The bag holds any number of resources, up to five of each. Boss pieces and artifacts share six slots, and a new one can be swapped in when they are full.
- Tap **Bag** in a fight to spend a resource on a planned action, use a boss piece or read your artifacts. The forecast counts all of it.
- Each boss leaves a choice of its pieces, then a choice of artifacts. Some small fights offer artifacts too.

## Test lab

**Test lab** on the title screen is a testing page, not part of the game. Switch items on and off, change their numbers, build heroes, then let runs play themselves and read the report. Setups copy and paste as text, and everything saved stays in that browser.

## Source and verification

Use Node 24 and npm. In the project directory run these commands.

```sh
npm ci
npm run dev
```

The development URL appears in the terminal. No account, API key or backend is needed.

```sh
npm test
npm run build
npm run balance -- 50
npm run balance -- 300 skirmish
npm run touch
npm run portable
npm run offline
```

- The test suite covers preview, commit, kit legality, roll constraints, knockouts, stuns, cooldowns, upgrades and replay. See [the playtest report](PLAYTEST.md) for balance results.
- The touch suite uses the built dist, starts a local server on port 4278 and writes screenshots to reports. Install Chromium with `npx playwright install chromium` if necessary or set CHROME_PATH. Run portable after build. The portable exporter needs ImageMagick's convert command with WebP support. The offline check uses the generated file and Chromium.
- npm run touch plays the journey and all five skirmishes. The checks are in tools/touch, one file per fight. Set PORT to run tools/touch.mjs and tools/touch-skirmish.mjs side by side.
- src/foes.ts holds the creature stances and nerves, src/skirmish.ts the five skirmishes, and src/screen/Creatures.tsx draws them.
- src/combat.ts contains the pure plan operations, preview and resolution. src/run.ts owns the seed, postures, fight progression and offers. src/faces.ts contains 30 actions and 15 upgrades. src/App.tsx and src/Board.tsx handle persistence, transitions and planning. src/screen holds the parts of the board and its wording, and src/styles the matching styles. src/ActionStrip.tsx handles action squares, the six choices and hold details. src/sound.ts creates an original ambient score and sound effects with Web Audio.
- Original concept art and the twelve posture illustrations were made with image generation for this project. The application imports only the field-guide assets. The portable file includes the React, scheduler and font license notices.
