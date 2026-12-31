# Five ways to read a turn

Open Walking-Hills-five-layouts.html in a browser. It works offline. Compare all shows the same plan across the five designs. Select any design to try it. The prototypes use the game’s preview and plan logic and keep all edits in memory. Commit ends the example and shows its outcome. These studies do not read or write a saved journey.

## What to try

1. Start on Stacked effects. Pike uses Thrust. Warden uses Hold fast to shield both Warden and Pike for 3. Stitch heals Pike for 3 and Caller adds 2 to Pike’s strike. Cinder uses Flare.
2. Pike starts at 4 HP. Healing brings her to 7. Three shield absorb all but one of the Horn’s four damage, leaving her at 6 and locked next turn. The boost increases her four-power Thrust to six before the Horn doubles it. Cinder adds six for a party total of 18, leaving Longbarrow at 24 of 157.
3. Drag Pike onto Warden. Longbarrow now keeps 30 HP. Pike ends at 7, free to move. Warden takes the lock. Change layouts without resetting the plan to compare how each explains that outcome.
4. Try No choices. Pick an action and see where the preview appears. Original turn reproduces the plan from section 6 of the brief. These are alternate plans for a single mid-fight turn. They do not change how a new game opens.

## Files

Each lettered PNG contains one 360 × 640 composition at double resolution. The four wider sheets use actual size. A is Field plate, B is Match ledger, C is Lifelines, D is Close-up and E is Opposite banks.

The design source lives in review/quiet. From this repository run node review/quiet/build.mjs to bundle the offline study. The build expects the existing npm dependencies, fonts, art and ImageMagick. The verification and rendering scripts use Chromium and Playwright. The main application does not import this directory.
