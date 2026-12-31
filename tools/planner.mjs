// Deterministic one-turn search for balance testing. No future rolls are read.
import { kitFor, isAttack } from '../src/faces.ts'
import { preview, attack, targets } from '../src/combat.ts'
function* orders(b, strategy) {
  const order = b.plan.order
  yield order
  if (strategy === 'fixed' || strategy === 'basic') return
  for (let i = 0; i < 4; i++)
    for (let j = i + 1; j < 5; j++) {
      if (
        b.locked[order[i]] ||
        b.locked[order[j]] ||
        (!b.hp[order[i]] && !b.hp[order[j]])
      )
        continue
      const row = [...order]
      ;[row[i], row[j]] = [row[j], row[i]]
      yield row
    }
}
function options(b, kit, h) {
  if (!b.hp[h]) return [null]
  const pos = b.plan.order.indexOf(h),
    here = b.parts[pos],
    result = []
  kit[h].forEach((f, slot) => {
    if (b.wait[h][slot]) return
    if (isAttack(f)) {
      if (here.hidden) return
      if (f.aim === 'side') {
        for (const side of [-1, 1])
          if (b.parts[pos + side] && !b.parts[pos + side].hidden)
            result.push({ slot, side })
      } else result.push({ slot })
    } else if (['self', 'all'].includes(f.aim)) result.push({ slot })
    else
      for (const target of targets(f, h, b, pos)) result.push({ slot, target })
  })
  return result
}
export function plan(b, strategy = 'balanced') {
  const kit = kitFor(b.taken)
  let best = -Infinity,
    winner
  const offense = ['rush', 'match', 'basic'].includes(strategy)
  const match = ['basic', 'match'].includes(strategy)
  for (const order of orders(b, strategy)) {
    const s = { ...b, plan: { order, choices: [] } }
    const opts = b.hp.map((_, h) => options(s, kit, h))
    const choices = opts.map((options, h) => {
      if (!b.hp[h]) return null
      if (match) return options[0]
      const pos = order.indexOf(h)
      let best = -1,
        pick
      for (const c of options) {
        const f = kit[h][c.slot]
        const val = isAttack(f)
          ? attack(s.parts, pos, f, 0, c.side)
          : f.aim === 'self'
            ? -0.1
            : -0.2
        if (val > best) {
          best = val
          pick = c
        }
      }
      return pick
    })
    s.plan.choices = choices
    function score() {
      const p = preview(s)
      if (!p.valid) return -1e6
      let val = p.total
      if (!p.left) val += 500
      for (let h = 0; h < 5; h++) {
        if (!b.hp[h]) continue
        if (strategy === 'gap' && h === 4) val += 2 * p.loss[h]
        else if (!offense)
          val +=
            0.8 * (p.hp[h] - b.hp[h]) -
            (p.locked[h] ? 1 : 0) -
            (!p.hp[h] ? 10 : p.hp[h] < 3 ? 2 : 0)
        val -= 0.01 * p.faces[h].rest
      }
      return val
    }
    let local = score()
    if (!match)
      for (const h of [4, 3, 1, 2, 0]) {
        let taken = choices[h]
        for (const c of opts[h]) {
          choices[h] = c
          const val = score()
          if (val > local) {
            local = val
            taken = c
          }
        }
        choices[h] = taken
      }
    if (local > best) {
      best = local
      winner = s.plan
    }
  }
  if (best < -10000) throw Error('no legal plan')
  return winner
}
