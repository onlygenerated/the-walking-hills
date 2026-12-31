import {
  setup,
  swap,
  choose,
  undo,
  preview,
  attack,
  targets,
} from '../../src/combat.ts'
import {
  heroes as names,
  kits,
  hpMax,
  places,
  isAttack,
  description,
} from '../../src/faces.ts'

const designs = [
  [
    'Field plate',
    'Read up from each traveler.',
    'One small mark per effect sits under the person who receives it. The move above the portrait shows what they do. The six actions share a single sheet of paper.',
    'The small marks take a little learning. Tap a hero to name the effects.',
  ],
  [
    'Match ledger',
    'Follow one line across the page.',
    'Each row takes you from body part to incoming blow, planned response and hero. At the right, each effect has its own symbol and amount.',
    'More room for numbers, less room for the landscape. Drag vertically to exchange rows.',
  ],
  [
    'Lifelines',
    'Follow the help back to its source.',
    'Fine colored lines connect each helper to the person they protect. The arrow end points to the recipient. Each line shows one source and its amount.',
    'It is easy to see who depends on whom. Crossing lines take longer to follow.',
  ],
  [
    'Close-up',
    'Read the selected hero in detail.',
    'The center panel names each source helping the selected traveler. Small symbols on the other four travelers let you spot a stack before you open it.',
    'The easiest way to understand one outcome. Exact totals for the others take a tap.',
  ],
  [
    'Opposite banks',
    'Put the two sides face to face.',
    'The giant runs down the left, the party down the right. A continuous column of six commands sits between them. Each traveler carries an independent set of effect marks.',
    'The command column belongs to the selected hero. Its six choices do not correspond to the five rows.',
  ],
]
const $ = (q) => document.querySelector(q)
const all = (a, fn) => a.map(fn).join('')
const icon = (id, n = 15) =>
  `<svg aria-hidden="true" class="ico ${id}" width="${n}" height="${n}" viewBox="0 0 24 24"><path d="${paths[id]}"/></svg>`
const tag = (effect, txt = '') =>
  `<i class="sig ${effect}">${icon(effect)}${txt}</i>`
const art = (h) => `<span class="traveler" style="--who:${h * 25}%"></span>`
const labels = { Heal: 'Heal', Shield: 'Shield', Boost: 'Boost' }
let which = 0,
  who = 0,
  pending = null,
  note = '',
  overlay = '',
  overview = false,
  preset = 0
const scenarios = [
  'Stacked effects',
  'No choices',
  'After swap',
  'Original turn',
]
const weak = ['Pierce', 'Crush', 'Burn', 'Pierce', 'Crush']
function make(id) {
  const b = setup(
    {
      posture: 'Charge',
      parts: weak.map((weak, j) => ({
        weak,
        hit: [4, 0, 3, 2, 0][j],
        stun: j === 0,
      })),
    },
    157,
  )
  b.turn = 4
  b.giant = 42
  b.hp = [4, 10, 7, 6, 6]
  b.locked[2] = true
  b.wait[0][5] = 1
  if (id !== 1)
    b.plan.choices = [
      { slot: 1 },
      id === 3 ? { slot: 1 } : { slot: 3, target: 0 },
      { slot: 1 },
      { slot: 1, target: 0 },
      { slot: 1, target: id === 3 ? 2 : 0 },
    ]
  if (id === 2) b.plan.order = [1, 0, 2, 3, 4]
  b.start = b.plan
  return b
}
let b = make(0),
  p,
  order,
  at,
  face,
  aiming,
  options
function update() {
  p = preview(b)
  order = b.plan.order
  at = p.pos[who]
  face = p.faces[who]
  aiming = pending == null ? null : kits[who][pending]
  options = !aiming
    ? []
    : aiming.aim === 'side'
      ? order.filter((h) => Math.abs(p.pos[h] - at) === 1)
      : targets(aiming, who, b, at)
}
function supports() {
  return order.flatMap((h) => {
    const f = p.faces[h],
      t = b.plan.choices[h]?.target
    if (!f || isAttack(f) || p.errors[h]) return []
    const recipients =
      f.aim === 'all' ? order : f.aim === 'pair' ? [h, t] : [t ?? h]
    return [{ from: h, to: recipients, e: f.effect, n: f.power }]
  })
}
const received = (h) => supports().filter((s) => s.to.includes(h))
const stats = (h) =>
  [
    ['Heal', p.heals[h]],
    ['Shield', p.shield[h]],
    ['Boost', p.boost[h]],
  ].filter((x) => x[1])
function effects(h, amount = true) {
  return `<span class="effects" aria-label="${all(stats(h), ([e, v]) => e + ' ' + v + ' ')}">${all(stats(h), ([e, v]) => tag(e, amount ? v : ''))}</span>`
}
function reason(h) {
  const j = p.pos[h],
    parts = b.parts[j]
  if (p.errors[h] && b.plan.choices[h]) return p.errors[h]
  const action = isAttack(p.faces[h])
    ? p.damage[h] + ' damage'
    : p.faces[h]
      ? description(p.faces[h])
      : 'no action'
  return (
    names[h] +
    ' · ' +
    action +
    ' · ' +
    (p.left
      ? parts.hit
        ? p.loss[h] + ' HP lost' + (p.locked[h] ? ' · locked next' : '')
        : 'safe'
      : 'giant falls')
  )
}
function bar() {
  return `<button class="hpbar" data-do="hp" aria-label="Giant health"><i style="width:${(b.giant / b.max) * 100}%"></i><b style="width:${(p.left / b.max) * 100}%"></b><span>${p.left} <small>/ ${b.max} HP</small></span></button>`
}
function vista(k) {
  return `<section class="vista"><div class="art" role="img" aria-label="Longbarrow charges, carrying the forest and a tiny shelter."></div><div class="giant"><div class="caption"><small>2 / 3 &nbsp;·&nbsp; CHARGE &nbsp;·&nbsp; T4</small><strong>Longbarrow</strong></div>${bar()}</div></section>`
}
function compare(j) {
  const h = order[j]
  if (aiming)
    return options.includes(h)
      ? tag(aiming.effect, aiming.aim === 'side' ? 'Hit' : 'Tap')
      : ''
  if (!face) return ''
  if (!isAttack(face))
    return received(h).some((s) => s.from === who)
      ? tag(face.effect, face.power)
      : ''
  const side = b.plan.choices[who]?.side
  const blocked = face.aim === 'side' && !b.parts[j + side]
  return (
    (b.locked[h] ? icon('lock', 11) : '') +
    tag(
      face.effect,
      blocked ? '–' : attack(b.parts, j, face, p.boost[who], side),
    )
  )
}
function threat(j) {
  const { hit, stun } = b.parts[j]
  return `<span class="risk ${hit && p.left ? 'danger' : ''}">${!p.left ? 'Canceled' : !hit ? 'Safe' : stun ? hit + ' + stun' : 'Hits ' + hit}</span>`
}
function part(j) {
  return `<button data-part="${j}" class="part ${j === at ? 'on' : ''}"><strong>${places[j]}</strong><span class="weak">${weak[j]} ×2</span>${threat(j)}<span class="comparison">${compare(j)}</span></button>`
}
const parts = () =>
  `<div class="parts five">${all(order, (_, j) => part(j))}</div>`
function move(h, full = false) {
  const f = p.faces[h],
    c = b.plan.choices[h]
  if (!f) return '<span class="empty">+ Pick</span>'
  if (p.errors[h]) return '<span class="danger">Revise</span>'
  let result = isAttack(f)
    ? p.damage[h] + (full ? ' dmg' : '')
    : f.aim === 'all'
      ? 'All'
      : f.aim === 'self'
        ? 'Self'
        : (f.aim === 'pair' ? '+ ' : '') + names[c.target]
  if (c.side) result += c.side === 1 ? ' →' : ' ←'
  return `<span class="out">${full ? '<b>' + f.name + '</b>' : ''}${tag(f.effect, result)}</span>`
}
function life(h) {
  return `<span class="life" style="--end:${(100 * p.hp[h]) / hpMax[h]}%;--begin:${(100 * b.hp[h]) / hpMax[h]}%;--delta:${p.hp[h] > b.hp[h] ? 'var(--green)' : 'var(--rust)'}">${b.hp[h]}<small>/${hpMax[h]}</small>${icon('arrow', 11)}<b class="${!p.hp[h] ? 'danger' : ''}">${p.hp[h]}</b></span>`
}
function lock(h) {
  return !p.hp[h]
    ? '<span class="status danger">Falls</span>'
    : b.locked[h] || p.locked[h]
      ? `<span class="status ${p.locked[h] ? 'danger' : ''}">${icon('lock', 11)}${b.locked[h] ? 'Now' : 'Next'}</span>`
      : ''
}
function member(h, inside) {
  return `<button data-hero="${h}" aria-label="${names[h]}" aria-pressed="${who === h}" class="hero ${h === who ? 'on' : ''} ${options.includes(h) ? 'eligible' : ''}">${inside}</button>`
}
function acts(k) {
  return `<div class="acts">${all(kits[who], (f, n) => {
    const rest = b.wait[who][n],
      chosen = (pending ?? b.plan.choices[who]?.slot) === n
    const sub = rest
      ? 'Back T' + (b.turn + rest)
      : k === 2
        ? f.power
        : description(f).replace('neighbor', 'near').replace('anyone', 'any')
    return `<button data-act="${n}" aria-label="${f.name}" aria-description="${description(f)}" aria-pressed="${chosen}" aria-disabled="${!!rest}" class="choice ${chosen ? 'chosen' : ''} ${rest ? 'off' : ''}"><span class="title">${chosen && k !== 2 ? icon('check', 12) : ''}${f.name}</span><span class="power">${tag(f.effect)}${sub}${f.rest && !rest ? '<small>' + icon('rest', 11) + f.rest + '</small>' : ''}</span></button>`
  })}</div>`
}
function info() {
  const left = order.filter((h) => !p.faces[h]).length
  return (
    note ||
    (aiming
      ? aiming.name +
        ' · tap ' +
        (aiming.aim === 'side'
          ? 'a neighboring place'
          : 'a highlighted recipient')
      : left
        ? left + ' left · tap to choose, drag to swap'
        : !p.left
          ? 'Longbarrow falls · incoming hits canceled'
          : p.errors.find(Boolean) ||
            p.total +
              ' damage · ' +
              (p.locked.some(Boolean)
                ? names[p.locked.indexOf(true)] + ' locked next turn'
                : 'no new locks'))
  )
}
function footer() {
  return `<div class="msg" role="status">${info()}</div><footer><button data-do="undo" ${!b.history.length ? 'disabled' : ''}>${icon('undo')}Undo</button><button data-do="reset">${icon('reset')}Reset</button><button class="commit" data-do="${aiming ? 'cancel' : 'commit'}" ${!aiming && !p.valid ? 'disabled' : ''}>${aiming ? 'Cancel' : p.valid ? 'Commit' : order.some((h) => !p.faces[h]) ? order.filter((h) => !p.faces[h]).length + ' left' : 'Revise'} ${icon('arrow', 18)}</button></footer>`
}
function name(h) {
  return '<strong>' + names[h] + '</strong>'
}
function focusTitle() {
  return '<div class="rule"><i></i>' + names[who] + '’s actions<i></i></div>'
}
function plate() {
  return (
    parts() +
    focusTitle() +
    acts(0) +
    '<div class="party five">' +
    all(order, (h) =>
      member(h, move(h) + art(h) + name(h) + life(h) + effects(h) + lock(h)),
    ) +
    '</div>'
  )
}
function ledger() {
  return (
    acts(1) +
    '<div class="columns"><span>GIANT</span><span>EXCHANGE</span><span>PLAN</span><span>PARTY</span><span>RECEIVES</span></div>' +
    all(
      order,
      (h, j) =>
        `<div class="entry ${who === h ? 'current' : ''}"><button data-part="${j}"><span>${'<strong>' + places[j] + '</strong>'}<small>${weak[j]} ×2</small></span><span>${threat(j)}<span class="comparison">${compare(j)}</span></span></button>${member(h, move(h, true) + art(h) + '<span class="vitals">' + name(h) + life(h) + lock(h) + '</span>' + effects(h))}</div>`,
    )
  )
}
function threads() {
  const lines = supports(),
    x = (h) => p.pos[h] * 72 + 36
  if (!lines.length)
    return '<div class="threads quiet">Support lines appear when you help a traveler.</div>'
  return (
    '<div class="threads">' +
    all(lines, (s, i) => {
      const sx = x(s.from),
        y = lines.length === 1 ? 35 : 18 + i * (51 / (lines.length - 1)),
        width = s.to.map(x)
      const left = Math.min(sx, ...width),
        right = Math.max(sx, ...width)
      const label = right === left ? sx : (left + right) / 2
      return `<svg class="wire ${s.e}" viewBox="0 0 360 80"><path d="M${sx} 3 V${y} M${left} ${y}H${right}"/><circle cx="${sx}" cy="3" r="2.5"/>${all(
        s.to,
        (t, n) => {
          const a = x(t) + (t === s.from ? 8 : (i - 1) * 9)
          return `<path d="M${x(t)} ${y}H${a}V7m-3 4 3-5 3 5"/>`
        },
      )}</svg><div style="left:${label}px;top:${y}px">${tag(s.e, s.n)}</div>`
    }) +
    '</div>'
  )
}
function lines() {
  return (
    parts() +
    acts(2) +
    '<div class="party five">' +
    all(order, (h) =>
      member(h, move(h) + art(h) + name(h) + life(h) + lock(h)),
    ) +
    '</div>' +
    threads()
  )
}
function lens() {
  let help = received(who)
  if (help.length > 3) help = stats(who).map(([e, n]) => ({ e, n }))
  return (
    parts() +
    '<div class="lens"><div class="subject">' +
    art(who) +
    name(who) +
    '<div class="sources">' +
    (help.length
      ? all(
          help,
          (s) =>
            '<div>' +
            tag(s.e, s.n) +
            ' ' +
            (names[s.from] || labels[s.e]) +
            '</div>',
        )
      : '<small>No support</small>') +
    '</div></div>' +
    acts(3) +
    '</div><div class="party five">' +
    all(order, (h) =>
      member(
        h,
        move(h, true) + name(h) + life(h) + effects(h, false) + lock(h),
      ),
    ) +
    '</div>'
  )
}
function banks() {
  return (
    '<div class="columns"><span>BODY PART</span><span>' +
    names[who].toUpperCase() +
    '’S MOVES</span><span>TRAVELERS</span></div><div class="banks"><div class="parts">' +
    all(order, (_, j) => part(j)) +
    '</div>' +
    acts(4) +
    '<div class="party">' +
    all(order, (h) =>
      member(
        h,
        art(h) +
          '<span class="vitals">' +
          name(h) +
          life(h) +
          effects(h) +
          '</span><span class="edge">' +
          move(h) +
          lock(h) +
          '</span>',
      ),
    ) +
    '</div></div>'
  )
}
function board(k) {
  return `<article class="board d${k}">${vista(k)}${[plate, ledger, lines, lens, banks][k]()}${footer()}</article>`
}
const letter = (i) => String.fromCharCode(65 + i)
function details() {
  const help = received(who)
  return (
    '<h3>' +
    names[who] +
    ' at the ' +
    places[at] +
    '</h3><p>' +
    reason(who) +
    '</p>' +
    all(
      help,
      (s) =>
        '<div class="origin">' +
        tag(s.e, labels[s.e] + ' ' + s.n) +
        '<span>from ' +
        names[s.from] +
        '</span></div>',
    ) +
    (help.length ? '' : '<p>No support assigned.</p>')
  )
}
function refresh() {
  update()
  const d = designs[which]
  $('#tabs').innerHTML = all(
    designs,
    ([name], i) =>
      `<button data-design="${i}" aria-pressed="${which === i && !overview}"><b>${letter(i)}</b><span>${name}</span></button>`,
  )
  $('#overview').textContent = overview ? 'Back to turn' : 'Compare all'
  $('#review').hidden = overview
  $('#gallery').hidden = !overview
  const controls = all(
    scenarios,
    (s, i) =>
      `<button data-preset="${i}" aria-pressed="${preset === i && !b.history.length}">${s}</button>`,
  )
  if (overview) {
    $('#gallery').innerHTML =
      '<div class="gallery-controls">' +
      controls +
      '</div><div class="spread">' +
      all(
        designs,
        ([name, lead], i) =>
          `<section><h2>${letter(i)} &nbsp; ${name}</h2><div class="frame" inert>${board(i)}</div><button data-design="${i}" aria-label="Try ${name}"></button><p>${lead}</p></section>`,
      ) +
      '</div>'
  } else {
    $('#gallery').innerHTML = ''
    $('#demo').innerHTML = board(which)
    $('#notes').innerHTML =
      '<small>STUDY &nbsp; ' +
      letter(which) +
      ' &nbsp; / &nbsp; 360 × 640</small><h2>' +
      d[0] +
      '</h2><h3>' +
      d[1] +
      '</h3><p>' +
      d[2] +
      '</p><p class="trade">' +
      d[3] +
      '</p>'
    $('#states').innerHTML = controls
    $('#explain').innerHTML = details()
    if (overlay)
      $('#demo article').insertAdjacentHTML(
        'beforeend',
        '<div class="shade"><div class="result"><small>TURN FOUR &nbsp; / &nbsp; PREVIEW</small><h2>Longbarrow · ' +
          p.left +
          ' HP</h2>' +
          all(order, (h) => '<div>' + name(h) + life(h) + lock(h) + '</div>') +
          '<p>This study ends after one turn.</p><button data-do="back">Return to plan</button></div></div>',
      )
  }
  fit()
}
function fit() {
  const w = $('#demo').clientWidth
  if (w) $('#demo').style.setProperty('--scale', w / 360)
  for (const el of document.querySelectorAll('.frame'))
    el.style.setProperty('--scale', el.clientWidth / 360)
}
window.addEventListener('resize', fit)
function clear() {
  pending = null
  note = ''
  overlay = ''
}
function returnToBoard() {
  if (!overview && innerWidth <= 680)
    window.scrollTo(
      0,
      innerHeight < $('#demo').getBoundingClientRect().bottom + scrollY
        ? $('#demo').getBoundingClientRect().top + scrollY
        : 0,
    )
}
function loadScenario(n) {
  preset = n
  b = make(n)
  who = 0
  clear()
  refresh()
  returnToBoard()
}
function announce(msg) {
  note = msg
  refresh()
}
function assign(slot, extra = {}) {
  b = choose(b, who, { slot, ...extra })
  clear()
  update()
  announce(reason(who))
}
function hero(h) {
  if (aiming) {
    if (!options.includes(h))
      return announce('Tap a highlighted target or Cancel.')
    return assign(
      pending,
      aiming.aim === 'side' ? { side: p.pos[h] - at } : { target: h },
    )
  }
  who = h
  clear()
  const help = stats(h)
  announce(
    help.length
      ? names[h] + ' · ' + help.map(([e, n]) => e + ' ' + n).join(' · ')
      : reason(h),
  )
}
function action(n) {
  const f = kits[who][n]
  if (b.wait[who][n])
    return announce(
      f.name + ' returns on turn ' + (b.turn + b.wait[who][n]) + '.',
    )
  if (['self', 'all', 'here'].includes(f.aim)) return assign(n)
  clear()
  pending = n
  refresh()
}
let drag = null,
  block = false
document.addEventListener('pointerdown', (e) => {
  block = false
  const el = e.target.closest('[data-hero]')
  if (!el || overview || !e.isPrimary || e.button !== 0 || aiming) return
  el.setPointerCapture(e.pointerId)
  drag = {
    el,
    id: e.pointerId,
    h: +el.dataset.hero,
    x: e.clientX,
    y: e.clientY,
  }
})
const under = (e) =>
  document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-hero]')
document.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  if (!block && Math.hypot(dx, dy) < 10) return
  block = true
  const dst = under(e)
  drag.el.classList.add('lift')
  document
    .querySelectorAll('.drop')
    .forEach((el) => el.classList.remove('drop'))
  if (dst && dst !== drag.el) dst.classList.add('drop')
  $('.msg').textContent = b.locked[drag.h]
    ? 'Cinder is locked now.'
    : dst && dst !== drag.el
      ? b.locked[+dst.dataset.hero]
        ? 'Cinder is locked now.'
        : 'Swap ' + names[drag.h] + ' and ' + names[+dst.dataset.hero]
      : 'Drop on another traveler'
})
document.addEventListener('pointercancel', () => {
  if (drag) {
    drag = null
    refresh()
  }
})
document.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.id) return
  const { h } = drag
  drag = null
  if (!block) return
  const dst = under(e)
  if (!dst || +dst.dataset.hero === h) return refresh()
  const prev = p.total,
    next = swap(b, h, +dst.dataset.hero)
  if (next === b) return announce('Cinder is locked now.')
  b = next
  who = h
  clear()
  update()
  const diff = p.total - prev
  announce(
    (diff > 0 ? '+' : '') +
      diff +
      ' damage · ' +
      names[h] +
      ' at ' +
      p.hp[h] +
      ' HP' +
      (p.locked.some(Boolean)
        ? ' · ' + names[p.locked.indexOf(true)] + ' locks'
        : ''),
  )
})
document.addEventListener('click', (e) => {
  if (block && e.detail) {
    block = false
    return
  }
  const el = e.target.closest('button')
  if (!el) return
  const d = el.dataset
  if (d.design != null) {
    which = +d.design
    overview = false
    refresh()
    window.scrollTo(0, 0)
    returnToBoard()
    return
  }
  if (el.id === 'overview') {
    overview = !overview
    overlay = ''
    refresh()
    return
  }
  if (d.preset != null) return loadScenario(+d.preset)
  if (overlay && d.do !== 'back') return
  if (d.hero != null) return hero(+d.hero)
  if (d.act != null) return action(+d.act)
  if (d.part != null) {
    const j = +d.part,
      h = order[j]
    if (aiming?.aim === 'side') return hero(h)
    const hit = b.parts[j].hit
    return announce(
      !p.left
        ? 'Giant falls first. All attacks cancel.'
        : !hit
          ? places[j] + ' is safe · ' + weak[j] + ' deals double damage.'
          : places[j] +
            ' hits ' +
            names[h] +
            ' for ' +
            hit +
            ' · ' +
            p.shield[h] +
            ' shield · ' +
            p.loss[h] +
            ' lost',
    )
  }
  if (d.do === 'hp')
    return announce(
      b.giant +
        ' HP now · ' +
        p.total +
        ' planned damage · ' +
        p.left +
        ' left',
    )
  clear()
  if (d.do === 'undo') {
    b = undo(b)
    note = 'Last edit undone'
  }
  if (d.do === 'reset') return loadScenario(preset)
  if (d.do === 'commit') overlay = 'result'
  refresh()
})
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    clear()
    overview = false
    refresh()
  }
})
refresh()
