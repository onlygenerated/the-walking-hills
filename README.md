# The Walking Hills

A single-player, portrait tactics game. Five travelers face Longbarrow, a living hillside. Fight three times, choosing a replacement face after each of the first two encounters. The illustrations progress from a faded botanical plate to a bright jungle mural. One run ends in victory or a party wipe.

## Play

Open the downloaded **Walking-Hills.html** in a current browser. It contains its own artwork, fonts, sound generator and code. If your mobile file viewer blocks scripts, use the Vite build served over HTTP. Storage on local files is browser-dependent. Keep using the same browser and location for saves.

1. Start with **Practice a turn**. Tap Pike or Warden to inspect their actions. Drag Pike onto Warden to swap them. The giant's forecast changes from 18 to 25 HP. Warden takes the stun instead. Undo and try dragging Pike onto Stitch. Practice is separate from a saved journey.
2. In **Begin journey**, tap a hero and pick one of six faces between the giant and the party. The row directly above the heroes shows their planned moves. Your selection stays on that hero until you pick another. A sandglass shows full turns of rest after use. For a targeted face, tap the highlighted recipient. For a double strike, tap the second, neighboring place. Its direction travels with the attacker.
3. Drag a hero by the portrait, name or health area onto another hero or a gap. Release outside the party to cancel. Tapping never moves anyone. Finish or cancel a pending target selection before moving. The notched bar shows projected HP out of maximum. Stripes mark the damage planned this turn. Tap the bar for current HP. Tap a part to inspect the hit. The gold damage comparison appears only when the selected hero has a planned attack. Green shows targets or support. Before choosing, you see the hero’s name above their actions. A lock on the strip indicates an occupied, immovable spot. NOW holds a hero this turn, NEXT forecasts a lock. Fully absorbing the hit prevents the lock.
4. Allies keep their targets through swaps. Warden needs a neighbor. A hidden place allows support only. An unlisted weapon does normal damage. A guarded weapon does zero. Boost adds to the primary strike before the multiplier. The neighboring strike uses its own multiplier without a second boost.
5. Revise until all living heroes have valid choices. Reset restores the opening formation and plan. Commit resolves healing, protection and boosts, then attacks, then retaliation if the giant survived. Tap to skip playback. Nothing rerolls on refresh. Continue journey restores the last saved state.
6. The menu offers field notes, sound, quick playback and restart. Sound is optional and off by default. Replay seed repeats the starting conditions. A new run replaces the previous one.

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
npm run touch
npm run portable
npm run offline
```

- The test suite covers preview, commit, kit legality, roll constraints, knockouts, stuns, cooldowns, upgrades and replay. See [the playtest report](PLAYTEST.md) for balance results.
- The touch suite uses the built dist, starts a local server on port 4278 and writes screenshots to reports. Install Chromium with `npx playwright install chromium` if necessary or set CHROME_PATH. Run portable after build. The portable exporter needs ImageMagick's convert command with WebP support. The offline check uses the generated file and Chromium.
- src/combat.ts contains the pure plan operations, preview and resolution. src/run.ts owns the seed, postures, fight progression and offers. src/faces.ts contains 30 faces and 15 upgrades. src/App.tsx and src/Board.tsx handle persistence, transitions and planning. src/sound.ts creates an original ambient score and sound effects with Web Audio.
- Original concept art and the twelve posture illustrations were made with image generation for this project. The application imports only the field-guide assets. The portable file includes the React, scheduler and font license notices.
