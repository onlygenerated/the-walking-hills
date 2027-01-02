// What the lab keeps in this browser.
import type { Creature } from '../creatures.ts'
import type { Hero } from '../gear.ts'
import { key } from '../run.ts'
import { mine, readCreature, readFight, type LabFight } from './creatures.ts'
import { readHero } from './heroes.ts'
import type { Summary } from './report.ts'
import { freshSetup, playing, readSetup, toText, type Setup } from './setup.ts'

export const labKey = key + '.lab'
export type Library = {
  draft: Setup
  heroes: Hero[]
  creatures: Creature[]
  fights: LabFight[]
  setups: { name: string; text: string }[]
  results: { name: string; summary: Summary }[]
}
export function load(): Library {
  const empty: Library = { draft: freshSetup(), heroes: [], creatures: [], fights: [], setups: [], results: [] }
  try {
    const x = JSON.parse(localStorage.getItem(labKey) || 'null')
    if (!x) return empty
    return {
      draft: readSetup(toText(x.draft)),
      heroes: x.heroes.flatMap((h: unknown) => readHero(h) ?? []),
      // Saved before the monster lab, there are none.
      creatures: (x.creatures ?? []).flatMap((c: unknown) => readCreature(c) ?? []),
      fights: (x.fights ?? []).flatMap((f: unknown) => readFight(f) ?? []),
      setups: x.setups,
      results: x.results,
    }
  } catch {
    return empty
  }
}
export function keep(lib: Library) {
  try {
    localStorage.setItem(labKey, JSON.stringify(lib))
    return true
  } catch {
    return false
  }
}

// Add things from a loaded setup to the saved ones. A different one under a
// name already in use gets a number. Returns the new name of each.
function merge<T extends { name: string }>(own: T[], more: T[], size: number) {
  const all = [...own],
    names = new Map<string, string>()
  for (const x of more) {
    let name = x.name
    for (let n = 2; ; n++) {
      const known = all.find((y) => y.name === name)
      if (!known) all.push({ ...x, name })
      if (!known || JSON.stringify(known) === JSON.stringify({ ...x, name })) break
      name = x.name.slice(0, size - 3) + ' ' + n
    }
    names.set(x.name, name)
  }
  return { all, now: (name: string) => names.get(name) ?? name }
}
// Take a loaded setup as the one in hand, adding what it brings to the library.
export function adopt(lib: Library, setup: Setup): Library {
  const heroes = merge(lib.heroes, setup.heroes, 16),
    creatures = merge(lib.creatures, setup.creatures, 20)
  const renamed = (who: string, now: (n: string) => string) =>
    who.startsWith('my:') ? mine(now(who.slice(3))) : who
  const fights = merge(
    lib.fights,
    setup.fights.map((f) => ({
      ...f,
      foes: f.foes.map((x) => ({ ...x, who: renamed(x.who, creatures.now) })),
    })),
    24,
  )
  const row = <T extends { fight: string }>(x: T): T => ({
    ...x,
    fight: renamed(x.fight, fights.now),
  })
  return {
    ...lib,
    heroes: heroes.all,
    creatures: creatures.all,
    fights: fights.all,
    draft: {
      ...setup,
      party: setup.party.map(heroes.now),
      giant: setup.giant.map(heroes.now),
      layout: setup.layout.map(row),
      alone: row(setup.alone),
      heroes: [],
      creatures: [],
      fights: [],
    },
  }
}
// The setup in hand with everything built that it uses.
export function full(lib: Library): Setup {
  const { draft } = lib
  const rows = [...draft.layout, draft.alone, ...playing(draft)]
  const fights = lib.fights.filter((f) => rows.some((x) => x.fight === mine(f.name)))
  return {
    ...draft,
    heroes: lib.heroes.filter(
      (h) => draft.party.includes(h.name) || draft.giant.includes(h.name),
    ),
    fights,
    creatures: lib.creatures.filter((c) =>
      fights.some((f) => f.foes.some((x) => x.who === mine(c.name))),
    ),
  }
}
