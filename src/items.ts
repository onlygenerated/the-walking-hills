// Every item as plain data: what it does, where it comes from and its numbers.
// src/gear.ts applies them by effect name, never by item, so a number changed
// here or in a tuning changes the game, the forecast and the simulator alike.
import type { Kind } from './foes.ts'
import type { Weapon } from './faces.ts'

// Numbers an item can carry. Each one means the same thing on every item.
export type Amount =
  // On a strike. Anything added goes on before the weakness, the same as Boost.
  | 'power' // added power
  | 'times' // the strike's damage is multiplied by this
  | 'after' // added power for every later strike this round
  | 'splash' // share of spare damage dealt to the lanes beside
  | 'beside' // share of the strike dealt to one more lane
  | 'scare' // spare damage counts this many times for scaring
  | 'drain' // share of the damage dealt that heals
  | 'mend' // health back when the strike fells something
  | 'restOnWeak' // rest after hitting a weak spot, instead of the usual
  // On any action
  | 'store' // share of unused shield added to the hero's next strike
  | 'shield'
  | 'boost'
  | 'carry' // share of unused shield kept for next round
  | 'rest' // extra rounds of rest
  | 'cost' // health a hero loses
  // Boss pieces
  | 'lane' // damage to one lane
  | 'reflect' // share of the damage a hero takes, dealt back
  | 'takes' // share of a hit that reaches the hero
  | 'bleed' // health a creature loses at the end of each round
  | 'hitLess' // taken off every hit
  | 'hitTimes' // share of its hit one creature keeps
  | 'shields' // share of every shield that holds
  | 'bind' // rounds a hero cannot act
  | 'foesHeal' // health every creature gets back
  // Artifacts on one action
  | 'repeat' // times the action happens
  | 'pearl' // boosts count this many times
  | 'weaker' // taken off the action's power
  | 'grow' // added power for each earlier use this fight
  | 'moved' // added power if the hero changed lanes
  | 'claw' // weak spots take this many times damage
  | 'hurt' // added power at half health or less
  // Artifacts on one hero or the whole party
  | 'hp' // maximum health
  | 'neighbors' // shield for each neighbor
  | 'stayed' // added power for a hero who kept their lane
  | 'first' // the first strike of a fight is multiplied by this
  | 'asleep' // creatures start asleep 1 time in this many
  | 'nerve' // taken off every creature's nerve
  | 'bag' // extra room in the bag
  | 'loot' // extra resources from each fight
  | 'hpTimes' // maximum health is multiplied by this
  | 'hpFight' // maximum health lost for each fight
  | 'perBoss' // added power for each boss beaten
  | 'fallen' // damage is multiplied by this once a hero has fallen
  | 'heals' // share of healing that works
  // Uses each fight, for a multiplier or a repeat. Nothing brings more back. On an artifact
  // it counts strikes by each hero. 0 is no limit.
  | 'limit'
// What an item does that has no number.
export type Trait =
  | 'free' // the hero can change lanes while held
  | 'glimpse' // shows what the creature it hits will do next
  | 'keep' // the creature keeps its stance next round
  | 'sleep' // the creature is asleep next round
  | 'trade' // two creatures trade lanes
  | 'daze' // a fully blocked creature is dazed next round
  | 'weapon' // sets a creature's weakness
  | 'pull' // a waiting creature trades with one in front
  | 'saved' // resources spent this round are kept
  | 'extra' // a hero uses a second action
  | 'echo' // repeats the last boss piece used
  | 'ready' // every other boss piece is ready now
  | 'tireless' // the action never rests
  | 'gone' // Seed pod cannot keep it
  | 'split' // the strike hits two lanes instead of one
export type Amounts = Partial<Record<Amount, number>>
export type Category = 'resource' | 'piece' | 'artifact'
export type Temper = 'good' | 'mixed' | 'cursed'
// What the player points at when using a boss piece.
export type Target =
  | 'none'
  | 'lane'
  | 'creature'
  | 'creatures'
  | 'weapon'
  | 'waiting'
  | 'hero'
  | 'heroes'
  | 'action'
// Which actions a resource can be spent on.
export type Fits = 'strike' | 'Shield' | 'Boost' | 'any'
// Where an artifact goes.
export type Home = 'action' | 'strike' | 'single' | 'resting' | 'hero' | 'party'
export type Item = {
  // The number in the design list, such as R1.
  code: string
  name: string
  category: Category
  temper: Temper
  // Who carries a resource, or which boss leaves a piece. None means anyone.
  from?: Kind[]
  // {power} and the like are filled in from the numbers. A part in square
  // brackets is left out while its number is 1.
  text: string
  good: Amounts
  bad: Amounts
  does?: Trait[]
  // The strike also counts as this weapon.
  as?: Weapon
  fits?: Fits
  target?: Target
  home?: Home
  // Rounds a boss piece rests after use.
  recharge?: number
  // Left out unless it is switched on. HANDOFF.md says why for each.
  off?: boolean
}
type Extra = Partial<Item>
const resource = (
  code: string,
  name: string,
  from: Kind[],
  fits: Fits,
  text: string,
  good: Amounts = {},
  extra: Extra = {},
): Item => ({
  code,
  name,
  category: 'resource',
  temper: 'good',
  from,
  fits,
  text,
  good,
  bad: {},
  ...extra,
})
const piece = (
  code: string,
  name: string,
  from: Kind[] | undefined,
  recharge: number,
  target: Target,
  text: string,
  good: Amounts = {},
  extra: Extra = {},
): Item => ({
  code,
  name,
  category: 'piece',
  temper: 'good',
  from,
  recharge,
  target,
  text,
  good,
  bad: {},
  ...extra,
})
const artifact = (
  code: string,
  name: string,
  home: Home,
  text: string,
  good: Amounts = {},
  extra: Extra = {},
): Item => ({
  code,
  name,
  category: 'artifact',
  temper: 'good',
  home,
  text,
  good,
  bad: {},
  ...extra,
})
const mixed = (bad: Amounts, extra: Extra = {}): Extra => ({
  temper: 'mixed',
  bad,
  ...extra,
})
const cursed = (bad: Amounts): Extra => ({ temper: 'cursed', bad })
const boar: Kind[] = ['boar'],
  vine: Kind[] = ['vine'],
  orchid: Kind[] = ['orchid']

export const items = {
  // Resources. One action, one strike, then gone.
  resin: resource('R1', 'Resin', ['beetle'], 'strike',
    'If the strike hits a weak spot, the action rests {restOnWeak}.',
    { restOnWeak: 0 }),
  sporeSac: resource('R2', 'Spore sac', ['puffcap'], 'strike',
    'Spare damage also hits the lanes beside it[ for {splash}x].',
    { splash: 1 }),
  bone: resource('R3', 'Bone', ['boar', 'vine'], 'strike',
    'Every strike after this one deals +{after} this round, left lane to right.',
    { after: 2 }),
  moss: resource('R4', 'Moss', ['boar', 'puffcap'], 'any',
    'Shield this hero has left over is added to their next strike[ for {store}x].',
    { store: 1 }),
  sinew: resource('R5', 'Sinew', ['boar', 'vine'], 'strike',
    'The strike also hits one more lane beside it for {beside}x.',
    { beside: 0.5 }),
  fiber: resource('R6', 'Fiber', ['vine', 'root'], 'any',
    'This hero can change lanes this round while held. A strike deals +{power}.',
    { power: 1 },
    { does: ['free'] }),
  heartwood: resource('R7', 'Heartwood', ['root'], 'Shield',
    'The shield gives +{shield}. What is left carries to next round[ for {carry}x].',
    { shield: 2, carry: 1 }),
  chippedStone: resource('R8', 'Chipped stone', ['beetle'], 'strike',
    'The strike also counts as Crush.', {}, { as: 'Crush' }),
  thorn: resource('R9', 'Thorn', ['vine', 'root'], 'strike',
    'The strike also counts as Pierce.', {}, { as: 'Pierce' }),
  fireSap: resource('R10', 'Fire sap', ['beetle'], 'strike',
    'The strike also counts as Burn.', {}, { as: 'Burn' }),
  glowGland: resource('R11', 'Glow gland', ['beetle'], 'strike',
    'Next round you also see the stance after it, for the creature it hits.',
    {}, { does: ['glimpse'] }),
  petal: resource('R12', 'Petal', ['orchid', 'beetle'], 'strike',
    'If the strike fells something, this hero heals {mend}.', { mend: 5 }),
  nectar: resource('R13', 'Nectar', ['orchid', 'beetle'], 'Boost',
    'The boost gives +{boost}.', { boost: 3 }),
  rootTip: resource('R14', 'Root tip', ['root'], 'strike',
    'This hero heals for {drain}x the damage dealt.', { drain: 0.5 }),
  vineTwine: resource('R15', 'Vine twine', ['vine'], 'strike',
    'The creature it hits keeps its stance next round.', {},
    { does: ['keep'] }),
  puffcapSkin: resource('R16', 'Puffcap skin', ['puffcap'], 'strike',
    'Spare damage counts {scare}x for scaring.', { scare: 3 }),
  tuskChip: resource('R17', 'Tusk chip', ['boar'], 'strike',
    'The strike deals +{power}.', { power: 6 }),
  blackSap: resource('R18', 'Black sap', ['orchid'], 'strike',
    'The strike deals {times}x. The action rests {rest} extra rounds. Seed pod cannot keep it.',
    { times: 2 }, mixed({ rest: 3 }, { does: ['gone'] })),
  blisterMoss: resource('R19', 'Blister moss', ['puffcap'], 'strike',
    'The strike deals +{power}. This hero loses {cost} health.',
    { power: 6 }, mixed({ cost: 2 })),
  sleepPollen: resource('R20', 'Sleep pollen', ['puffcap', 'orchid'], 'strike',
    'The creature it hits is asleep next round. The strike deals {times}x.',
    {}, mixed({ times: 0 }, { does: ['sleep'] })),

  // Boss pieces. A party move beside the heroes' actions, then a recharge.
  tusk: piece('B1', 'Tusk', boar, 3, 'lane',
    'Deals {lane} Pierce to one lane.', { lane: 6 }, { as: 'Pierce' }),
  mossyHide: piece('B2', 'Mossy hide', boar, 3, 'none',
    'Every hero gets {shield} shield.', { shield: 2 }),
  hoof: piece('B3', 'Hoof', boar, 2, 'creatures',
    'Two creatures trade lanes. Every creature hits for {hitLess} less this round.',
    { hitLess: 1 }, { does: ['trade'] }),
  skull: piece('B4', 'Skull', boar, 4, 'none',
    'A creature whose hit is fully blocked is dazed next round.', {},
    { does: ['daze'] }),
  bristle: piece('B5', 'Bristle', boar, 2, 'hero',
    'The damage one hero takes is dealt back to their attacker[ for {reflect}x].',
    { reflect: 2 }),
  hotBlood: piece('B6', 'Hot blood', boar, 3, 'none',
    'Every strike deals +{power} this round. Shields give {shields}x.',
    { power: 2 }, mixed({ shields: 0 })),
  vine: piece('B7', 'Vine', vine, 2, 'creature',
    'One creature keeps its stance next round.', {}, { does: ['keep'] }),
  shedSkin: piece('B8', 'Shed skin', vine, 5, 'hero',
    'One hero takes {takes}x damage this round.', { takes: 0 }),
  fang: piece('B9', 'Fang', vine, 4, 'creature',
    'One creature loses {bleed} health at the end of every round this fight.',
    { bleed: 3 }),
  slitEye: piece('B10', 'Slit eye', vine, 2, 'weapon',
    'Choose what one creature is weak to this round.', {},
    { does: ['weapon'] }),
  longTail: piece('B11', 'Long tail', vine, 2, 'waiting',
    'A waiting creature trades places with one in front and hits for {hitTimes}x this round.',
    { hitTimes: 0 }, { does: ['pull'], off: true }),
  tightCoil: piece('B12', 'Tight coil', vine, 3, 'creature',
    'One creature hits for {hitTimes}x this round. The hero facing it cannot act for {bind} round after.',
    { hitTimes: 0 }, mixed({ bind: 1 })),
  root: piece('B13', 'Root', orchid, 4, 'hero',
    'One hero heals for[ {drain}x] the damage they deal.', { drain: 1 }),
  bloom: piece('B14', 'Bloom', orchid, 4, 'creature',
    'One creature is asleep next round.', {}, { does: ['sleep'] }),
  seedPod: piece('B15', 'Seed pod', orchid, 3, 'none',
    'Resources spent this round stay in the bag.', {}, { does: ['saved'] }),
  tendril: piece('B16', 'Tendril', orchid, 4, 'action',
    'One hero uses a second action this round.', {}, { does: ['extra'] }),
  pollen: piece('B17', 'Pollen', orchid, 3, 'none',
    'Every creature hits for {hitLess} less this round.', { hitLess: 2 }),
  drinkingSeed: piece('B18', 'Drinking seed', orchid, 3, 'heroes',
    'One hero loses {cost} health. Another hero’s strikes deal {times}x. Works {limit}.',
    { times: 2 }, mixed({ cost: 3, limit: 1 })),
  emptyShell: piece('B19', 'Empty shell', undefined, 2, 'none',
    'Repeats the last boss piece used.', {}, { does: ['echo'] }),
  looseHeartstring: piece('B20', 'Loose heartstring', undefined, 4, 'none',
    'Every other boss piece is ready now. Every creature heals {foesHeal}.',
    {}, mixed({ foesHeal: 3 }, { does: ['ready'] })),

  // Artifacts. They last for the rest of the run.
  curledQuill: artifact('A1', 'Curled quill', 'action',
    'The action happens {repeat} times, {limit}.',
    { repeat: 2, limit: 1 }),
  bogPearl: artifact('A2', 'Bog pearl', 'strike',
    'Boosts on the action count {pearl}x.', { pearl: 2 }),
  amberBead: artifact('A3', 'Amber bead', 'resting',
    'The action never rests. It is {weaker} weaker.', {},
    mixed({ weaker: 1 }, { does: ['tireless'] })),
  splitStone: artifact('A4', 'Split stone', 'single',
    'The strike hits two lanes instead of one. It is {weaker} weaker.', {},
    mixed({ weaker: 2 }, { does: ['split'] })),
  growthRing: artifact('A5', 'Growth ring', 'action',
    'The action gains +{grow} each time it is used, until the fight ends.',
    { grow: 1 }),
  beetleWing: artifact('A6', 'Beetle wing', 'action',
    'The action gets +{moved} if this hero changed lanes this round.',
    { moved: 2 }),
  hookedClaw: artifact('A7', 'Hooked claw', 'strike',
    'Weak spots take {claw}x from the strike.', { claw: 3 }),
  dryHusk: artifact('A8', 'Dry husk', 'action',
    'The action gets +{hurt} while this hero is at half health or less.',
    { hurt: 3 }),
  thickBark: artifact('A9', 'Thick bark', 'hero',
    '+{hp} maximum health.', { hp: 5 }),
  antler: artifact('A10', 'Antler', 'hero',
    'Their shield actions also give {neighbors} shield to each neighbor.',
    { neighbors: 1 }),
  deepRoot: artifact('A11', 'Deep root', 'hero',
    'Their strikes deal +{stayed} if they stayed in their lane.',
    { stayed: 2 }),
  longTooth: artifact('A12', 'Long tooth', 'hero',
    'Their first strike each fight deals {first}x.', { first: 1.5 }),
  packedMoss: artifact('A13', 'Packed moss', 'party',
    'Unused shield carries to next round for {carry}x.', { carry: 0.5 }),
  softStep: artifact('A14', 'Soft step', 'party',
    'Creatures start a fight asleep 1 time in {asleep}.', { asleep: 2 }),
  stampede: artifact('A15', 'Stampede', 'party',
    'Creatures run from {nerve} less spare damage.', { nerve: 3 }),
  seedPouch: artifact('A16', 'Seed pouch', 'party',
    'The bag holds {bag} more. Each fight gives {loot} extra resource.',
    { bag: 3, loot: 1 }),
  waspNest: artifact('A17', 'Wasp nest', 'party',
    'Every strike deals +{power}. Every hero loses {cost} health each round.',
    { power: 3 }, cursed({ cost: 1 })),
  hollowBone: artifact('A18', 'Hollow bone', 'party',
    'Every strike deals +{power}. Maximum health is {hpTimes}x.',
    { power: 2 }, cursed({ hpTimes: 0.6 })),
  hungrySeed: artifact('A19', 'Hungry seed', 'party',
    'Each boss beaten gives every strike +{perBoss}. Each fight costs every hero {hpFight} maximum health.',
    { perBoss: 1 }, cursed({ hpFight: 1 })),
  knottedRoot: artifact('A20', 'Knotted root', 'party',
    'Once a hero has fallen, each other hero’s strike deals {fallen}x, {limit}. Healing works {heals}x.',
    { fallen: 2 }, cursed({ heals: 0.5, limit: 1 })),
} satisfies Record<string, Item>

export type ItemId = keyof typeof items
export const itemIds = Object.keys(items) as ItemId[]
export const inCategory = (category: Category) =>
  itemIds.filter((id) => items[id].category === category)

export const usuallyOff = itemIds.filter((id) => (items[id] as Item).off)

// Numbers changed from their defaults. The good side, the bad side and the
// recharge are separate, and anything left out keeps its default.
export type Tuning = Partial<
  Record<ItemId, { good?: Amounts; bad?: Amounts; recharge?: number }>
>
// An item with its tuning applied. `n` holds both sides together.
export type Tuned = Item & { id: ItemId; n: Amounts }
const plain: Tuning = {}
const tables = new WeakMap<Tuning, Record<ItemId, Tuned>>()
export function tuned(tuning: Tuning = plain) {
  let table = tables.get(tuning)
  if (!table) {
    table = Object.fromEntries(
      itemIds.map((id) => {
        const item: Item = items[id],
          change = tuning[id]
        const good = { ...item.good, ...change?.good },
          bad = { ...item.bad, ...change?.bad }
        const recharge = change?.recharge ?? item.recharge
        return [id, { ...item, id, good, bad, recharge, n: { ...good, ...bad } }]
      }),
    ) as Record<ItemId, Tuned>
    tables.set(tuning, table)
  }
  return table
}
// The item's sentence with its numbers filled in.
export const itemText = ({ text, n }: Tuned) =>
  text
    .replace(/\[([^\]]*\{(\w+)\}[^\]]*)\]/g, (_, part, k: Amount) =>
      n[k] === 1 ? '' : part,
    )
    .replace('{limit}', !n.limit ? 'any number of times' : n.limit === 1 ? 'once a fight' : n.limit + ' times a fight')
    .replace(/\{(\w+)\}/g, (_, k: Amount) => String(n[k] ?? 0))
