# Current handoff
The three-fight journey and five skirmishes, Hollow's Edge, Glowcap Hollow, Mossback Wallow, Low Boughs and Beating Floor, are playable. Read README.md for controls and build steps, and DECISIONS.md for the lane rule.

Use main for stable play, develop for integration, and codex and claude for previews. The Pages dashboard maps them to /play/, /dev/, /codex/ and /claude/ under the project URL.

## Half the loot, and six slots
Phil played the full run and said on 2027-01-02: "we're giving too much loot with each fight, at least with the non boss fights. we should rebalance assuming half the total loot. an enemy does not always drop loot." Also: "the bag should be able to hold unlimited resources, which stack in counts. the other items should have limited individual slots. let's say six of those slots plus unlimited resources. maybe we cap the total stack for each resource." And that it is strange to be asked what to leave instead of what to take. In PR 20.

### The rules, for Phil to overrule
- **Drops:** a small creature drops something 1 time in 3. A boss always drops one resource, and a second half the time. So a small fight can give nothing.
- **Resources stack** and take no slot. The party holds at most 5 of each. One found past that stays behind, and the next page says so.
- **Six slots** are shared by boss pieces and artifacts.
- **With six full**, taking a new one means picking one to give up for it, with both texts on the page, or keeping what you have. Nothing can be dropped at any other time, so a cursed artifact only leaves in a swap.
- **The "leave behind" page is gone.** Nothing asks what to leave.
- **Seed pouch** only gives 1 extra resource a fight now. Its extra bag room means nothing any more, and one resource is worth about twice as much.
- **Empty shell** cannot repeat a piece that was given up.
- **How often boss pieces and artifacts are offered** is unchanged.
- **Creature health is lower to make up for it**, not the loot: Glowcap Hollow 1.9x to 1.8x, Low Boughs 2.1x to 1.9x, Slipped Bank and Beating Floor 2.5x to 2.3x, the giant 1.5x to 1.3x.
- A full run saved before this starts fresh, because its bag had other rules.

All four numbers are `usualCarry` in `src/trip.ts`, and can be changed in the lab under Items, "Loot and slots".

### Results
1000 runs each on seeds 1 to 1000. Before is 682c8d0. Rounds count only runs that were won.

| | Random, before | Random, after | Choosing well, before | Choosing well, after | No gear, before | No gear, after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Wins | 76% | 72% | 85% | 87% | 0.5% | 2.7% |
| Runs with a strike of 6x or more | 35% | 23% | 50% | 32% | 0 | 0 |
| Strikes of 6x or more a run | 0.52 | 0.32 | 0.68 | 0.38 | 0 | 0 |
| Runs with a strike of 10x or more | 7% | 3% | 13% | 6% | 0 | 0 |
| Rounds against the giant | 10.3 | 11.3 | 7.9 | 8.3 | 53.8 | 48.6 |
| Resources found a run | 16.8 | 8.4 | 16.6 | 8.3 | 13.8 | 7.2 |
| Resources spent a run | 14.5 | 7.7 | 13.7 | 7.5 | 0 | 0 |

- **By fight:** the small fights give 0.7 to 0.9 on average, the boss fights 1.6 to 2.7. The first fight gives no resource about half the time, and no artifact choice either about 3 times in 10 (200 runs).
- **Choices:** a run gets about 3 of a boss piece and 4 of an artifact, as before.
- **Slots:** all six fill in 97% of runs, usually around the last boss, and 7 runs in 10 then meet another choice. Choosing well, 4 of 5 of those choices are worth a swap. Against a player who never swaps, swapping wins about as often (88% and 87%, 500 runs) and makes the giant fall half a round sooner.
- **The limit of 5 was never reached** in 3000 runs. At 3, about 1 run in 30 would reach it, and at 2, 1 in 3 (200 runs each).
- **Big strikes are rarer** because fewer resources meet on one strike.
- **Wasp nest** is still on two thirds of the 6x strikes when choosing well, but those fell from 440 to 250 in 1000 runs, so it is unchanged. At +2 in place of +3 its share is 39%, but wins drop 7 points and big strikes fall by another quarter (300 runs).
- **Seed pod, Empty shell and Loose heartstring** are unchanged. A party that starts with Seed pod wins about as often as one that starts with Tusk (200 runs each), because it still keeps whatever is spent.
- `taste` in `src/lab/player.ts` now ranks boss pieces and artifacts in one list, for swaps. The order inside each kind is as before.

## Surprise drops and body parts
Phil asked for both on 2027-01-02. They are on claude-gear, in PR 20.
- A full run no longer says what a creature carries. Its drop shows when it falls, as a "Dropped:" line in the hint, and "Found" is on every page after the fight. Request 019 designs the reveal. The test lab still shows and sets loot.
- The simulated player never read loot ahead, so no balance number changes from this.
- A creature across several lanes names a body part in each, and its stance name is only on its card. Names are `parts` and `poses` in `src/creatures.ts`. No rule or number changed. The monster lab can edit them.

Part names, left to right, for Phil to overrule:

| Stance | Names |
| --- | --- |
| Boar, tusk swing | Tusks, Flank |
| Boar, charge | Tusks, Haunch |
| Boar, dazed or asleep | Head, Flank |
| Snake, lash | Left whip, Head, Right whip |
| Snake, coil | Coils, Head, Tail |
| Snake, squeeze | Left coil, Head, Right coil |
| Snake, asleep | Left loop, Head, Right loop |
| Made-up, 2 or 3 lanes | Head, Tail / Head, Body, Tail |

- The art does not fully match yet. The snake placeholder, and the coil and squeeze in look C, have nothing in the side lanes. Draft 010 draws the charge head-on. Notes are in requests 007 and 010.
- A wide creature squeezed into two lanes shows its two end parts, and in one lane its middle part (the boar, its tusks).

## The full run and the 60 items
Branch claude-gear, its own PR after PR 19. Nobody has played it by hand yet. The gear lab, hero builder, monster lab and balance pass are done, so every stage of the overnight brief is finished.

### Where things are
| File | What it holds |
| --- | --- |
| `src/items.ts` | All 60 items as plain data: text, source, good and bad numbers. `tuned(tuning)` applies changed numbers |
| `src/gear.ts` | The engine: who can spend what, legal targets for boss pieces, artifacts on actions. No screen |
| `src/combat.ts` | `preview` and `resolve` count gear when `b.gear` is there. Without it, every rule is as before |
| `src/trip.ts` | The run: loot, bag, offers, the seven fights and how tough each is. No screen |
| `src/GearSheet.tsx`, `src/TripView.tsx` | Plain placeholders, requests 017 to 020 |
| `tools/lab.mjs` | The lab's report without a browser: `node --experimental-strip-types tools/lab.mjs 1000 choosy`. Habits are in `src/lab/player.ts`. A file with part of a setup as JSON can follow, and `FROM=5001` starts at another seed |

### Running it without a screen
```ts
let t = startTrip(seed, settings)
// t.mode says what is next:
//   ahead: enter(t)            fight: playRound({ ...t, run: { ...t.run, b } })
//   piece: takePiece(t, id?, out?)
//   artifact: takeArtifact(t, { id, ...artifactHomes(t, id)[n] }, out?)   won, lost: done
// out is what to give up, and is needed exactly when isFull(t)
```
- `settings` takes `off` (items left out, in place of the usual ones in `usuallyOff`), `tuning` (numbers, with `good`, `bad` and `recharge` apart), `carry` (drop chances, most of one resource, slots), `roster` (made-up heroes: name, hp, six actions), `party`, `giantParty`, `tough` (all creature health) and starting `bag`, `pieces` and `artifacts`. All of it is plain JSON.
- To plan a round: `options(arrange(b), hero)`, `useOptions(b, id)`, `spend`, `usePiece`, then `preview(b)`. `p.acts` has each strike with its damage and the resources on it, for counting combos.
- Use `kitOf(b)`, `maxOf(b, h)` and `nameOf(b, h)`, never `kits`, `hpMax` or `heroes`, or artifacts and made-up heroes are missed.
- Add an item by adding data. New code is only needed for an effect that no item has yet.

### Settled while building, for Phil to overrule
- **Changed from the list:** Long tail could never work, because an empty lane always fills at once. It now swaps a waiting creature with one in front, which then cannot hit this round, and on the giant it uncovers a hidden place. It is off by default, see the balance pass.
- **Glow gland** shows, next round, the stance after that one. Showing it while planning would let you look and take it back.
- **Spore sac, Puffcap skin and Petal** do nothing useful against the giant, which has no one beside it and is only felled once.
- **Sinew** picks the lane where it hurts most. **Skull** needs every hit from a creature blocked.
- **Seed pod, Loose heartstring and Empty shell:** any number of ready pieces can be used in one round, once each. Empty shell remembers the last piece across fights. Both pieces any boss can leave are only offered once you own another.
- **Tendril's** second action is a different one, and resources stay with the first.
- **Curled quill**, when it works, repeats everything, including resources on the action. Long tooth and Moss count for the first hit only.
- **Amber bead** never rests, even with Black sap. That is meant to be a find.
- **Hungry seed** counts fights from when you take it, and bosses from the one you just beat. **Knotted root** starts the round after a hero falls.
- **Loot:** small creatures carry 1 resource and bosses 2, and how often they drop them is under "Half the loot, and six slots". Creatures that wither still leave theirs. Small fights offer artifacts 1 time in 3, and 2 offers in 3 hold a mixed or cursed one for certain.
- Artifacts can only go on Pike, Warden or Cinder, since the last choice comes before Stitch and Caller join.
- **Slipped Bank** is the new fifth fight: two beetles, a root and a puffcap. It uses Glowcap Hollow's background.
- How tough each fight is: `toughness` and `giantForce` in src/trip.ts. The numbers in the two parts below are from before the loot was halved.
- **Multipliers multiply each other**, as Phil decided: two 2x make 4x, three make 8x (`stack` in src/gear.ts). See the next part for how they are kept rare.

### Rare multipliers, for Phil to overrule
Phil: "we should be true to the stacked multipliers, and just be careful about how many situations they come up in, and limit their frequency of use once obtained, and balance through other means." He also suggested smaller ones, or bigger flat bonuses that stack.

Each number can be changed in the lab. `limit` ("uses a fight") is the new one, and 0 lifts it.
- **Drinking seed:** still 2x, now once a fight. Loose heartstring does not bring it back and Empty shell cannot repeat it.
- **Black sap:** still 2x. Seed pod no longer keeps it. Only the orchid carries it.
- **Curled quill:** happens twice once a fight, no longer weaker or slower to rest. It was every few rounds, and was behind most of the biggest strikes.
- **Knotted root:** still 2x after a hero falls, now for one strike by each other hero a fight. In return healing works 0.5x, not 0x.
- **Hollow bone:** no multiplier any more. Every strike deals +2 instead of 1.5x.
- **Unchanged:** Long tooth (1.5x, a hero's first strike each fight), Hooked claw (3x on weak spots, on one action), Bog pearl.
- **Bigger one-use flat bonuses:** Tusk chip 4 to 6, Nectar 2 to 3, Bone 1 to 2. They go on before the multipliers, so they also make a multiplied strike larger.
- **The giant** has 1.5x health, not 1.6x, because the party lost some steady power.
- A piece any boss can leave is only offered once the party owns another that has no limit.

What was compared, 400 runs each on the same seeds, for the player who chooses well:

| | Wins | Runs with 6x or more | Runs with 10x or more | Rounds against the giant |
| --- | ---: | ---: | ---: | ---: |
| Before, adding up | 85% | 61% | 16% | 8.0 |
| Multiplying, nothing else | 86% | 64% | 25% | 7.2 |
| 1.5x in place of 2x, no limits | 83% | 55% | 14% | 9.0 |
| Limits, 2x kept | 80% | 50% | 14% | 9.3 |
| Limits and 1.5x | 76% | 40% | 8% | 10.8 |
| Limits and bigger flat bonuses, lasting ones too | 85% | 55% | 16% | 8.2 |
| Limits and bigger one-use flat bonuses | 80% | 53% | 14% | 8.4 |

The last one was kept, then the giant's health and Knotted root's healing were eased. Bigger lasting bonuses made big strikes ordinary again, mostly through Wasp nest and Hollow bone.

Before and after, 1000 runs each on seeds 1 to 1000, with the same simulated player. Rounds count only fights that were won:

| | Before | After |
| --- | ---: | ---: |
| Wins, items picked at random | 71% | 76% |
| Wins, choosing well | 85% | 85% |
| Wins, no gear | 0.2% | 0.5% |
| Runs with a strike of 6x or more, at random | 36% | 35% |
| The same, choosing well | 59% | 50% |
| Strikes of 6x or more a run, at random | 0.58 | 0.52 |
| The same, choosing well | 0.82 | 0.68 |
| Runs with a strike of 10x or more, choosing well | 17% | 13% |
| Rounds against the giant, at random | 10.7 | 10.3 |
| The same, choosing well | 8.2 | 7.9 |

- **Pairs behind strikes of 10x or more, choosing well:** before, Curled quill and Split stone, in 99 of them. Now Long tooth and Split stone, in 49, then Black sap with Wasp nest or Drinking seed, 46 each.
- **Biggest strike:** 288 damage both before and after.
- **To watch:** Wasp nest is on two thirds of the 6x strikes. Its +3 is large on a 2-damage jab, so many of those are small in real damage. Unfinished runs, past 60 rounds, went from 1 to 7 in 1000 when picking at random.
- The list of favorites in `src/lab/player.ts` is from the earlier numbers, kept so both columns use the same player.

### The earlier balance pass
From before multipliers multiplied each other again. Its numbers for Curled quill, Hollow bone, Knotted root, Drinking seed and the giant are out of date.

About 30,000 simulated runs. Each change was judged on the same seeds.

| | Before | After |
| --- | ---: | ---: |
| Wins, items picked at random | 87% | 70% |
| Wins, choosing well | not built | 85% |
| Wins, no gear at all | 68% | 1% |
| Runs with a strike of 6x or more, picked at random | 48% | 34% |
| The same, choosing well | not built | 59% |
| Rounds against the giant, choosing well | not built | 8.3 |

The first column used the older, weaker simulated player. The better one alone raised the 87% to about 93% over 200 runs.

- **Where runs end:** the giant ends 8 of 10 lost runs, and Low Boughs nearly all the others. Out of 100 runs by the player who chooses well, 3 end at Low Boughs and 11 at the giant.
- **Health:** 1.1x, 1.5x, 1.9x, 2.1x, 2.5x, 2.5x through the run, then 1.6x for the giant, whose hits are 1.75x. Loot and offer odds are unchanged, except that only the orchid carries Black sap. Every root had it, so a party reached the giant with several.
- **Strongest**, as the gap in win rate between runs that took it and runs that left it: Black sap, Heartwood, Curled quill and Bloom, each about 10 points. Long tooth and Tusk, about 7.
- **Weakest:** Knotted root, 8 points down. Hoof and Seed pod, 7 down. Bristle, Tight coil and Stampede, 6 down. Chance can move each number by 3 to 5 points.
- **Cursed and mixed:** for a player who chooses well, runs win 89% without the four cursed artifacts and 85% with them, which is close to chance. They make the giant fall in 8 rounds instead of 13. Wasp nest comes out ahead, Hollow bone about even, Hungry seed slightly behind and Knotted root clearly behind. With the mixed artifacts gone too, runaway strikes drop to 17% of runs.
- **Runaway strikes** mostly come in the giant fight, from Curled quill and Split stone together on Lunge, or Black sap and Drinking seed with a boost.
- **Off by default: Long tail.** Only the last two small fights after the snake have anyone waiting, so it is used about once a run, and runs that took it won 58% against 77%. Making the creature it brings in miss its hit did not save it.
- **Changed numbers:** Fiber also gives +1. Heartwood 3 to 2, Nectar 3 to 2, Petal 3 to 5, Puffcap skin 2x to 3x. Hoof also takes 1 off every hit. Bristle 2x, recharge 2. Fang 3. Loose heartstring heals 3, recharge 4. Curled quill is 1 weaker and rests 2. Split stone is 2 weaker. Thick bark 5, Long tooth 1.5x, Stampede 3, Wasp nest +3, Hollow bone 0.6x health. Recharge: Skull 4, Shed skin 5, Slit eye 2, Root 4, Seed pod 3, Drinking seed 3, Empty shell 2.

What the monster lab's report says about the built-in creatures:
- In the run nobody loses Hollow's Edge, Mossback Wallow, Glowcap Hollow or Slipped Bank. They cost health, which then heals, so they matter only for loot.
- On their own, without gear, all the skirmishes were won 500 times out of 500. They play exactly as before.
- The vine snake is the most dangerous small fight. Its lash does two thirds of its damage, and Warden takes about half of everything it deals.
- The puffcap's swelling almost never hurts anyone, because the player sees the burst coming and leaves it alone. The root at Slipped Bank has nobody to feed, so half its rounds do nothing.
- Beetles run off in about 4 fights out of 10, the waiting puffcap at Mossback Wallow in 3 out of 4.

Still open, for Phil to judge by playing: the small fights are safe, and a fight against the giant now and then goes past 20 rounds.

### Checks
Every test, the build, `npm run touch` with a whole run at 360 x 640, and the single fights' balance output identical to develop.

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

How the simulated player thinks (`src/lab/player.ts`):
- It plans this round, adds boss pieces and resources that help, then plays its best few plans one round further with made-up luck and keeps the best. It never looks at the run's real luck, except what a Glow gland shows.
- It keeps resources for later fights, spends more freely when it holds more than 4 or has as many of one as it can, and holds nothing back in the last fight.
- "Takes what it is offered" picks items at random, which keeps the comparison of items fair, and puts artifacts where they do most. "Chooses well" picks from the list `taste`, made from the default numbers. With every slot full it gives up the lowest on that list for something higher, and the others give up one at random. After large changes to the numbers, make that list again.
- Where it plays worse than a person: it does not plan a combo over several rounds, pick items that suit what it already has, or save a strong resource for the giant on purpose. It changes at most two heroes' lanes a round. It uses Glow gland only against bosses or with plenty in the bag. It plays the longest fights against the giant too safely.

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
