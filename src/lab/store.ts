// What the lab keeps in this browser.
import type { Hero } from '../gear.ts'
import { key } from '../run.ts'
import { readHero } from './heroes.ts'
import type { Summary } from './report.ts'
import { freshSetup, readSetup, toText, type Setup } from './setup.ts'

export const labKey = key + '.lab'
export type Library = {
  draft: Setup
  heroes: Hero[]
  setups: { name: string; text: string }[]
  results: { name: string; summary: Summary }[]
}
export function load(): Library {
  const empty: Library = { draft: freshSetup(), heroes: [], setups: [], results: [] }
  try {
    const x = JSON.parse(localStorage.getItem(labKey) || 'null')
    if (!x) return empty
    return {
      draft: readSetup(toText(x.draft)),
      heroes: x.heroes.flatMap((h: unknown) => readHero(h) ?? []),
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

const same = (a: Hero, b: Hero) => JSON.stringify(a) === JSON.stringify(b)
// Take a loaded setup as the one in hand, adding its heroes to the saved ones.
// A different hero under a name already in use gets a number.
export function adopt(lib: Library, setup: Setup): Library {
  const heroes = [...lib.heroes]
  let { party, giant } = setup
  for (const hero of setup.heroes) {
    let name = hero.name
    for (let n = 2; ; n++) {
      const known = heroes.find((h) => h.name === name)
      if (!known) {
        heroes.push({ ...hero, name })
        break
      }
      if (same(known, { ...hero, name })) break
      name = hero.name.slice(0, 13) + ' ' + n
    }
    const renamed = (row: string[]) => row.map((x) => (x === hero.name ? name : x))
    if (name !== hero.name) [party, giant] = [renamed(party), renamed(giant)]
  }
  return { ...lib, heroes, draft: { ...setup, party, giant, heroes: [] } }
}
// The setup in hand with the built heroes its parties use.
export const full = (lib: Library): Setup => ({
  ...lib.draft,
  heroes: lib.heroes.filter(
    (h) => lib.draft.party.includes(h.name) || lib.draft.giant.includes(h.name),
  ),
})
