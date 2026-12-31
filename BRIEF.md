# The Walking Hills

Design a small, turn-based tactics game for phones, playable in a browser. Use this working title or suggest a better one.

**The giant is the dice. The heroes are not random.**

## 1. Before you build

Your first response is a design review. Give me two or three genuinely different portrait layout sketches at 360 × 640. Use the same turn from section 6 in every sketch so I can compare how they play. Rough wireframes are fine. Show real numbers and labels at their intended sizes.

For each sketch, show the full turn and what changes when I select a hero. Walk me through swapping two heroes, choosing an action, and checking who will get stunned. Point out the hardest thing to read or do in each version.

Pick one layout and tell me why. Tell me what you'd change in this brief, which assumption you most want to test, and what you'd cut first if the screen gets crowded. Bring your own interpretation. The layout is deliberately open.

**Stop after the design review and wait for my feedback before writing game code.** The remaining sections describe the game we're designing and the build that follows.

## 2. Design philosophy

A party of five confronts a single living landscape. Every turn the giant rolls its body into a new posture. I see the whole result, decide who faces each part, and choose how each hero responds.

The question I want to keep asking is *Can I afford to put my best attacker in the place where they'll do the most good?*

Take inspiration from the short fights, visible enemy intentions, reversible planning, and between-fight choices of Slice & Dice. Develop an original visual language, spatial puzzle, abilities, names, and writing.

A good turn should leave me comparing at least two plans I actually want to play. If I can solve most turns by matching five weapon icons to five weaknesses, revisit the encounter design.

## 3. Core rules to preserve

- One giant with one shared health bar. Five heroes with individual health bars. Reduce the giant to zero to win. Lose if the whole party falls.
- Each part of the giant is a distinct place. Its threat and weapon matchups can change with each roll. Keep places recognizable as the body changes.
- Reveal every target, damage amount, status effect, and weapon matchup before I act. Once the roll is visible, nothing about this turn is random.
- I choose the formation and every hero action. Let me revise either in any order, undo one change at a time, or reset the entire plan for free until I commit.
- Stunning a hero takes away my choice of where to put them next turn.
- Keep the whole fight playable by touch in portrait at 360 × 640 CSS pixels, with no scrolling.

The following mechanics and numbers are starting proposals. Challenge them in the design review if you see a stronger solution.

## 4. How the giant rolls

Start with five places along one giant's body. Each place rolls a face that combines what it does with what it exposes. For example, a raised horn exposes a seam to a spear while threatening a stunning blow. A lowered horn might shield the seam and sweep the neighboring place instead.

Use three weapon classes initially. **Pierce** opens seams, **Crush** breaks hard growths, and **Burn** clears dry vegetation. A place can take 2x, 1x, or 0x damage from each class. Make 1x the default. Show exceptions directly and show exact damage when I select a hero.

Build the roll in two steps. Draw a weighted posture, then roll compatible faces for its parts. This lets the whole creature move with purpose while keeping individual places unpredictable.

- **Stumble.** Several openings and little retaliation. Can I spend my best moves now?
- **Charge.** Heavy, concentrated damage. Which heroes can afford to take it?
- **Sweep.** One part threatens two neighboring positions. Can I cover both?
- **Curl.** Most openings favor one weapon class. Did I save it?

Mix these freely. Avoid a repeating sequence, unavoidable chains of stuns, and rolls where the surviving party has no way to deal damage. Never change the roll in response to my plan.

## 5. Heroes and their actions

Try six faces per hero, like a die I turn by hand. Show all six choices for the selected hero together, including unavailable ones. Give each hero a reliable basic action, a reason to use their specialty, and at least one useful option when their weapon is a poor match.

| Hero | Specialty | Example decision |
| --- | --- | --- |
| Pike | Heavy Pierce attacks | Spend a big thrust on a good opening or save it for a better one |
| Warden | Crush and protection | Break a shell or shield a neighbor |
| Cinder | Burn and wider attacks | Focus on one place or scorch two adjacent places |
| Stitch | Healing and light Pierce attacks | Keep someone standing or exploit an exposed seam |
| Caller | Strengthening allies and light Crush attacks | Boost another hero's strike or deliver a blow |

Choose one action per living hero. Basic faces stay available. Stronger faces rest for one or two full turns after use. A face used on turn 3 with one turn of rest is unavailable on turn 4 and ready on turn 5. Spend faces only on commit.

Start with one hero per place. Tap a hero, then a destination to move or swap. An action travels with its hero. A targeted heal follows its recipient. An attack hits the place its user now faces. Flag any invalid choice immediately. Never silently change a target.

A stunned hero stays in place for the next turn and can still choose an action. Other heroes cannot displace them. Fallen heroes leave an empty place. A blow aimed there misses.

## 6. Use this turn in the sketches

The giant has **42 HP**. Each listed weakness takes 2x damage. Other weapons deal 1x this turn. Cinder is locked in place from a previous stun.

| Place | Weakness | Incoming | Hero and HP | Planned action |
| --- | --- | --- | --- | --- |
| Horn | Pierce | 4 + stun | Pike 4/9 | Pierce 4 |
| Jaw | Crush | None | Warden 10/12 | Crush 3 |
| Saddle | Burn | 3 | Cinder 7/8 | Burn 3 |
| Ridge | Pierce | 2 | Stitch 6/8 | Heal Pike 3 |
| Tail | Crush | None | Caller 6/8 | Add 2 to Cinder's strike |

With this plan, Pike deals 8, Warden deals 6, and Cinder deals 10. The giant goes **42 → 18**. Pike survives at 3 HP but will be stuck at the Horn next turn. Cinder ends at 4 HP, Stitch at 4 HP, and Cinder's old lock expires.

Now swap Pike and Warden without changing any faces. The giant goes **42 → 25**. Pike ends at 7 HP and stays mobile. Warden ends at 6 HP and will be stuck at the Horn. The player gives up seven damage to keep Pike healthy and free.

Make that trade easy to see in each sketch. Use the example as a test case for the eventual game.

## 7. Planning and resolution

Start each turn with the previous formation. Let me preview partial plans, treating unchosen actions as idle. Make unfinished choices obvious. Enable Commit when every living hero has a valid action.

Resolve by rule, independent of tap order.

1. Apply healing up to maximum HP, then shields and boosts.
2. Add boosts to base attacks before applying weapon multipliers. Sum all hero damage against the giant.
3. If the giant falls, end the fight immediately. The preview must show that its attacks are canceled.
4. Otherwise resolve every threatened place. Shields absorb damage first. A stunning hit locks its target next turn only if at least one damage gets through.
5. Remove fallen heroes, expire temporary effects, update locks and face availability, then reveal the next roll.

Use the same calculation for preview and commit. Animation should explain the outcome I already saw.

## 8. Phone interface

At a glance I should be able to tell what each place threatens, which weapon works there, who's facing it, what they've chosen, and what will happen to both sides.

Show current and projected HP, including healing, lethal damage, and next-turn locks. Distinguish a hero who is stuck now from one who will be stuck next turn. When I select an attacker, let me compare their actual damage across places without moving them five times.

Tapping any meaningful element should explain it in one short line, such as “Horn hits Pike for 4 and locks her here next turn.” Use plain numbers like 1.5x if fractional multipliers are introduced. Avoid a separate legend, color-only signals, hover, or required dragging. Aim for touch targets at least 44 × 44 CSS pixels.

## 9. Setting and art

People build their homes among the bodies of dead giants. The living ones are walking landscapes guided by riders. Make the first giant a hill-backed beast carrying a tiny rider's shelter, a stand of trees, and a path worn across its spine. Give me some sense of how far it would be to walk from the Horn to the Tail.

Aim for a strange, handmade old paperback cover. Use faded moss, clay, dusty teal, warm bone, soft grain, and bold silhouettes. Reserve sharper colors for decisions that need attention. Let the body visibly shift with each roll while its places stay easy to track. Keep the rider part of the illustration for now.

## 10. First playable run

Build five heroes, one giant, and three increasingly difficult encounters with that giant. Aim for 6–10 turns per fight. Start each fight with everyone healthy and all faces ready. Carry upgrades forward.

Teach direct attacks and openings first. Introduce more overlapping threats and stuns in fight two. Make fight three test how well I manage spent faces and positioning. Adjust the mix of rolls before simply increasing HP.

After fights one and two, offer three distinct upgrades and let me choose one. Show the old face beside its replacement, including rest time. Try choices such as a stronger thrust, a shield that covers a neighbor, or a new weapon class on a support hero. End the run after fight three.

Watch for an exploit where sacrificing a hero makes the fight easier by leaving a safe gap. Flag it if it becomes a reliable strategy.

Leave out shops, currencies, permanent progression, world maps, and additional giants for now.

## 11. Build and verification after design approval

Use the existing project stack if there is one. Otherwise use TypeScript, React, and Vite. Keep combat rules independent of rendering, define faces and upgrades as data, and use seeded rolls. Save the current roll and plan locally so refreshing never rerolls a turn.

First make the example turn playable. Then build one complete fight, add the three-fight run and upgrades, and finish the art and motion. Verify the game in a touch-sized browser at 360 × 640, including the action chooser and the most crowded attack pattern.

Test both example outcomes, undo and reset, swaps involving locked heroes, shielded stuns, empty places, cooldown timing, lethal attacks, and preview agreement with resolution. Play several seeded runs. Report actual fight lengths, any repetitive winning strategy, and what still needs tuning. Include short instructions for running the game and its tests.
