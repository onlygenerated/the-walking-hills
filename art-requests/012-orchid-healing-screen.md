# 012 · Screen: the orchid being fed

Status: draft
Type: screen

## Problem
Beating Floor, the fifth skirmish, is a strangler orchid kept alive by feeding roots. A root left standing heals the orchid at the end of the round, and the player needs to see that before committing. Today it is shown only as plain text, so Phil can test the rules. The orchid, its health and the roots that feed it are not visibly connected.

Phil has said that the game should say only what will happen, and that he dislikes text over the creatures and long explanations on screen.

## What the player needs to know, and when

| When | Fact |
| --- | --- |
| While planning | Which roots will heal the orchid this round, and by how much each |
| While planning | Only if this plan cuts that root, or the orchid is full: nothing is shown for it |
| While planning | The orchid's health after the round, healing included, also while it is waiting |
| While planning | A plan that fells the orchid wins at once, and the roots wither |
| When the turn plays | The healing arrives after the damage |
| First turn | The intro line: "Feel that through your boots? That is a pulse. Slow, and very big." |

A feeding root that will not heal says nothing. A waiting root neither feeds nor hits. In a fight's first round a creature can be asleep (`b.foes[id].stance === 'asleep'`): it does nothing, and a sleeping root does not feed.

## Values and where they are
`b` is the battle, `p` is `preview(b)` from `src/combat.ts`.

| Value | In the code |
| --- | --- |
| Which roots feed, and how much | `p.fed`, a list of `{ from, to, amount }` by creature number. Only amounts above 0 are listed |
| Orchid health after the round | `p.foes[id].hp`, healing included |
| Orchid health now | `b.foes[id].hp` |
| Is it the orchid | `kinds[b.foes[id].kind].heart` |
| A root that withers with it | `p.foes[id].withered` |

## What draws it today
- `src/screen/words.ts`: `laneThreat` says "Heals orchid 4" under a feeding root, and `foeText` describes the stance to screen readers.
- `src/screen/CreatureCard.tsx`: "Heals orchid +4" on a root's card.
- `src/screen/Creatures.tsx`: the waiting orchid reads "10→18" when it will be healed. In front, the health bar shows the health after the round.
- `src/screen/Sprite.tsx`: placeholder orchid and root. The painted art is request 011.
- `src/screen/messages.ts` and `src/Board.tsx`: the intro line.
- `src/App.tsx`: the fifth title button and the end screen. Its words are placeholders.
- `src/styles/skirmish-pages.css`: the title painting was made shorter so a third row of fight buttons fits.
- The field notes do not mention feeding.

Shared files it may touch: `src/App.tsx`, `src/Board.tsx` and `tools/touch/floor.mjs`. See [File owners](../AGENTS.md#file-owners).

## Limits
- Everything fits a 360 × 640 phone with no overflow.
- Screen reader text keeps the full details.
- `npm run touch` still passes. It reads the lane words, the card's "+4" and the waiting orchid's "10→18".
- Rules and numbers do not change.

## Done when
- [ ] Phil approved a screenshot of a working version.
- [ ] A player can read each fact above at 360 × 640.
- [ ] `npm test`, `npm run build` and `npm run touch` pass.
- [ ] `Status:` in this file is `done`.
