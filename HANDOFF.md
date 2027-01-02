# Current handoff
The three-fight journey and five skirmishes, Hollow's Edge, Glowcap Hollow, Mossback Wallow, Low Boughs and Beating Floor, are playable. Read README.md for controls and build steps, and DECISIONS.md for the lane rule.

Use main for stable play, develop for integration, and codex and claude for previews. The Pages dashboard maps them to /play/, /dev/, /codex/ and /claude/ under the project URL.

## The full run and the 60 items
Branch claude-gear, its own PR after PR 19. Nobody has played it by hand yet. The gear lab, hero builder and monster lab are built. The balance pass (Stage 4 of the overnight brief) comes next.

### Where things are
| File | What it holds |
| --- | --- |
| `src/items.ts` | All 60 items as plain data: text, source, good and bad numbers. `tuned(tuning)` applies changed numbers |
| `src/gear.ts` | The engine: who can spend what, legal targets for boss pieces, artifacts on actions. No screen |
| `src/combat.ts` | `preview` and `resolve` count gear when `b.gear` is there. Without it, every rule is as before |
| `src/trip.ts` | The run: loot, bag, offers, the seven fights and how tough each is. No screen |
| `src/GearSheet.tsx`, `src/TripView.tsx` | Plain placeholders, requests 017 to 020 |
| `tools/trip.mjs` | A quick balance check on whole runs with the lab's player: `node --experimental-strip-types tools/trip.mjs 60`, and `bare` for no gear |

### Running it without a screen
```ts
let t = startTrip(seed, settings)
// t.mode says what is next:
//   ahead: enter(t)            fight: playRound({ ...t, run: { ...t.run, b } })
//   bag: packBag(t, keep)      piece: takePiece(t, id?)
//   artifact: takeArtifact(t, { id, ...artifactHomes(t, id)[n] })   won, lost: done
```
- `settings` takes `off` (items left out), `tuning` (numbers, with `good`, `bad` and `recharge` apart), `roster` (made-up heroes: name, hp, six actions), `party`, `giantParty`, `tough` (all creature health) and starting `bag`, `pieces` and `artifacts`. All of it is plain JSON.
- To plan a round: `options(arrange(b), hero)`, `useOptions(b, id)`, `spend`, `usePiece`, then `preview(b)`. `p.acts` has each strike with its damage and the resources on it, for counting combos.
- Use `kitOf(b)`, `maxOf(b, h)` and `nameOf(b, h)`, never `kits`, `hpMax` or `heroes`, or artifacts and made-up heroes are missed.
- Add an item by adding data. New code is only needed for an effect that no item has yet.

### Settled while building, for Phil to overrule
- **Changed from the list:** Long tail could never work, because an empty lane always fills at once. It now swaps a waiting creature with one in front, and on the giant it uncovers a hidden place.
- **Glow gland** shows, next round, the stance after that one. Showing it while planning would let you look and take it back.
- **Spore sac, Puffcap skin and Petal** do nothing useful against the giant, which has no one beside it and is only felled once.
- **Sinew** picks the lane where it hurts most. **Skull** needs every hit from a creature blocked.
- **Seed pod, Loose heartstring and Empty shell:** any number of ready pieces can be used in one round, once each. Empty shell remembers the last piece across fights. Both pieces any boss can leave are only offered once you own another.
- **Tendril's** second action is a different one, and resources stay with the first.
- **Curled quill** repeats everything, including resources on the action. Long tooth and Moss count for the first hit only.
- **Amber bead** never rests, even with Black sap or Curled quill. That is meant to be a find.
- **Hungry seed** counts bosses and fights from when you take it. **Knotted root** starts the round after a hero falls.
- **Loot:** small creatures carry 1 resource and bosses 2. Creatures that wither still leave theirs. Small fights offer artifacts 1 time in 3, and 2 offers in 3 hold a mixed or cursed one for certain.
- Artifacts can only go on Pike, Warden or Cinder, since the last choice comes before Stitch and Caller join.
- **Slipped Bank** is the new fifth fight: two beetles, a root and a puffcap. It uses Glowcap Hollow's background.
- Creature health grows from 1x in the first fight to 2x at the giant (`toughness` in src/trip.ts). Hits do not grow.

### Balance so far
A first guess only. The simple player wins 53 of 60 runs with gear. Without gear it wins 38 of 60, with some games unfinished after 60 rounds. The giant takes it about 9 rounds and is where most runs end. Its biggest damage from one hero in a round is usually about 80 and once reached 384.

### Checks
142 tests, the build, `npm run touch` with a whole run at 360 x 640, and the single fights' balance output identical to develop.

## The gear lab and hero builder
A testing page at `?lab`, linked as "Test lab" from the title screen. `npm run touch:lab` plays it at 360 x 640, the monster lab included.

| File | What it holds |
| --- | --- |
| `src/lab/player.ts` | The simulated player, the only place that decides how a run is played. Its habits are in `habits` |
| `src/lab/record.ts` | Plays one run and notes offers, uses and every strike an item changed |
| `src/lab/report.ts` | Records to report numbers, and the report as text |
| `src/lab/heroes.ts` | What a built hero may hold, and the strength estimate |
| `src/lab/setup.ts`, `store.ts` | The setup as plain JSON, copy and paste, and what is saved in the browser |
| `src/lab/*Tab.tsx`, `Lab.tsx`, `lab.css` | The page. `worker.ts` plays the runs, on up to four threads |

Settled while building:
- Runs use seeds 1 to N every time, so two setups meet the same luck. 200 by default, at most 5000.
- Boss pieces and artifacts are picked at random, so the report compares runs that took one with runs that were offered it and did not. Resources are only loot, so it compares runs that reached the giant with and without each.
- A large combo is one strike changed by 3 or more items, or dealing 3x its usual damage. A runaway is 6x. All three can be changed on the report.
- A built hero needs one shield or heal on self, anyone or everyone with rest 0, so a run can never get stuck. Boost cannot aim at self only.
- Skirmish party is exactly 3 and giant party exactly 5, chosen separately.
- A run still in one fight after 60 rounds counts as unfinished.

For the balance pass:
- The player looks one round ahead. It never uses Resin, Moss, Fiber, Glow gland, Vine twine, Vine, Seed pod or Loose heartstring, whose use comes later or barely shows in its score. Better play for these comes before judging their numbers.
- Over 200 runs with everything on it wins about 90%, which is above "careful play winning most runs without it being certain". About half of runs have a strike of 6x or more, mostly Black sap on a two-lane attack together with Hollow bone or Drinking seed.

## The monster lab and the 20 traits
Two more tabs at `?lab`, Creatures and Fights. Traits exist only on creatures made there: no built-in creature has one, and the real run is unchanged.

| File | What it holds |
| --- | --- |
| `src/creatures.ts` | Every creature as data: `kinds`, `stances`, and the `Creature` type a made-up one fills in |
| `src/foes.ts` | How any creature takes a stance and who it hits. `basics(foe)` and `stanceOf(foe)` read built-in and made-up ones alike, so never use `kinds[foe.kind]` in rules |
| `src/traits.ts` | The 20 traits: text, numbers, and what they do at the end of a round (`endRound`). What they do to a strike or a hit is in `preview` |
| `src/lab/creatures.ts` | What the builder allows, what it warns about, and the strength estimate |
| `src/lab/fights.ts` | Notes and report rows for each fight, creature and trait |
| `src/lab/CreaturesTab.tsx`, `FightsTab.tsx` | The two tabs |

- `Settings.stages` in src/trip.ts replaces the seven fights. `giantHits` scales the giant's hits and `random` hands out items at the start.
- `preview(b).marks` lists everything a trait did: the trait, the creature, the hero and how much. `b.stung`, `foe.ate`, `part.under`, `part.less` and `part.hard` hold what lasts.
- A greedy creature is fed with `throwTo(b, item, creature)` in src/gear.ts.
- To add a trait, add its data, then its effect in `preview` or `endRound`, and a `mark` so the report counts it.

Settled while building, for Phil to overrule:
- **Gets through** means the hero lost health, so Needle's 1 damage also sets off Swallow, Pluck, Sap, Shove and Sting. A shield that covers the whole hit still dazes, even if Needle got past it.
- **Swallow:** one hero at a time. The hero stays in their lane, held there, and still takes the creature's hits. Allies can shield and heal them. Damage from anyone counts toward the 8.
- **Pluck** takes the first resource left in the bag, after this round's spending. It comes back with the loot at the end of the fight, not at once.
- **Shove** goes to the right neighbor, or the left one from the last lane. A held hero is not shoved.
- **Sting** does not stack. It hurts at the start of a round, never takes the last health, and any healing ends it before it hurts. **Thorny hide** never takes the last health either.
- **Simmer** and **Drowsy** count any health lost as being struck. Simmer keeps its growth after a strike. A stance with no hit stays at no hit.
- **Shed:** the round it falls it neither hits nor bursts, and it does not scare anyone. It is weak to everything for the rest of the fight.
- **Split:** the first half stays in its left lane and keeps the loot. The other takes the next open lane, before anyone waiting. Halves do not split again, and a creature that splits lets go of a held hero.
- **Burrow** is a switch like the others. It adds a Burrowed stance with its own chance and hit. Tusk cannot reach it. A strike with Sinew counts as reaching two lanes, here and for Top-heavy, if it starts from a lane it can hit.
- **Shelter** from both sides does not add up. **Harden** uses the strike's own weapon and goes away after a round with no strike.
- **Greedy** still bursts if it falls. Each creature eats once a round.
- **Top-heavy** cannot be knocked over again while it is down, or a party could keep it down for good. **Drowsy** wakes after one round asleep.
- **Skittish herd** includes the ones waiting.
- **Cracks** count strikes, left lane to right, in the same round too. Boss pieces neither crack nor benefit.
- **Dry tinder** spreads after all strikes, and a neighbor's own protection does not reduce it.
- A made-up creature that heals others feeds the heart of the fight. With no heart it heals whoever lacks the most. The built-in root still only feeds the orchid.
- In the run layout the health multiplier belongs to the place, not the fight, so moving a fight keeps the run's growth.
- Made-up creatures have no picture, art request or screen request, because nothing shows them outside the lab. If Phil adopts one, its PR adds both, and a screen for its traits.

The report has a section for each fight, creature and trait. "Leave each trait off in half the runs" gives each trait a win rate with and without it. Item comparisons need 15 fights on either side.

What it does not do: the giant's stances cannot be edited, and a fight cannot be played by hand. The simulated player has only a rough price for what traits leave behind, and it does not set up a shove, choose who gets swallowed, or save a two-lane strike for a burrowed creature.

First look, not tuned: four 24 HP beetles with every protection trait, each off in half the runs, take the party about 10 rounds, and it wins about 4 times in 5. Shelter did the most, because several of them shelter each other. With the weaknesses instead, the same fight takes 2 rounds and nobody loses.

Checks: a copy of each built-in creature plays exactly like the original, and the balance tool and 60 whole runs print the same as before. 240 random sets of fights with random creatures, traits and gear hold to the forecast, and every trait is seen working in them.

## Art still needed
- art-requests/README.md lists the open requests, 007 to 020.
- The giant is painted side-on in all its poses. Its five places run head to tail across the lanes, so facing it forward would break the fight's layout. No request exists; Phil decides.

## Sleeping start
- Creatures in front can be found asleep in round 1 of every skirmish. DECISIONS.md has the rule, `doze` in src/foes.ts the code.
- The placeholder is the usual picture, faded, with "Asleep" as the stance name. Painted poses are in requests 007, 009, 010 and 011.
- No health changed. PLAYTEST.md has the numbers with and without. Phil has not judged it.

## The strangler orchid
- Beating Floor is the fifth skirmish: a root, the orchid (28 HP) and a root, with a third root (11 HP) waiting. DECISIONS.md has the rules, src/foes.ts the stances and src/skirmish.ts the HP.
- The screen is a placeholder (request 012). The art is request 011. The title painting is shorter so the fifth button fits.
- Nobody has played it on a phone. In simulation careful play always wins, and it already cuts the roots on the way. See PLAYTEST.md.
- The intro line has no speaker named.

## The vine snake
- Low Boughs is one vine snake across all three lanes, 50 HP. DECISIONS.md has the rules, src/foes.ts the numbers, src/skirmish.ts the HP. It replaced two snakes and a puffcap, which Phil found confusing. Saves from that version are not loaded.
- In every fight the lanes now leave out "No hit", "Safe", "Miss", "Canceled" and "No target", and a hero who is held or stunned has a placeholder mark on their picture.
- The screen is a placeholder (request 008). The art is request 007, one wide snake.
- Phil wants creatures to face the player, with a sleeping pose. art-requests/README.md has the rule, and requests 009 and 010 redraw the beetle, puffcap and boar.
- Checked with 62 tests, the build, npm run touch at 360 x 640 and the balance tool. Nobody has played this version.
- Built on the codex branch, because PR 17 (painted boar) was open and changes App.tsx, Sprite.tsx and Creatures.tsx. Merge PR 17 first.
- Careful play always wins. Taking or avoiding a grab comes out about the same in simulation.

## Smaller files, on claude
- The board, creatures, styles, tests and touch checks are split into smaller files. AGENTS.md lists who owns which. Nothing changed in the rules or on screen.
- `src/styles/index.css` sets the load order of the styles. Later files override earlier ones, so add to the matching file and keep the order.
- Checked with 51 tests, the build, npm run touch and the balance output. The built CSS is byte-identical, and 117 screenshots at 360 x 640 of the giant fight and all three skirmishes match the old build exactly.

## Creature cards
Request 004 uses Draft A. Tap a creature or its lane for stats. The eye shows spare damage against nerve, gold chevrons mean flight and a down arrow marks an arrival.

## The moss boar
- Mossback Wallow is a third skirmish against a boar that fills two lanes, a beetle and a waiting puffcap. DECISIONS.md has the rules, src/foes.ts the stances and src/skirmish.ts the HP.
- Phil asked for no warning before a charge, so the pawing stance and the 16 damage break are gone. Blocking the charge is the one way to daze the boar.
- Phil approved request 005, Draft A. One bar spans both lanes. Orange marks the current charge target. A full block turns it green and shows the daze. Tap the boar or either lane for the card. Request 006 uses look B for swing, charge and dazed. Both end screens use dazed. From now on, a PR that adds a creature includes its art request (AGENTS.md).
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
