const paths = {
  plus: 'M4 12h16M12 4v16',
  self: 'M12 3a9 9 0 1 1-.01 0 M12 9a3 3 0 1 1-.01 0',
  side: 'M12 21v-7L3 5m0 7V5h7M12 14l9-9m-7 0h7v7',
  ally: 'M15 10a4 4 0 1 0-.01 0M8 21v-3a7 6 0 0 1 14 0v3 M1 8h6M4 5v6',
  near: 'M3 12h18M7 7l-5 5 5 5M17 7l5 5-5 5',
  pair: 'M6 10a3 3 0 1 0-.01 0M18 10a3 3 0 1 0-.01 0M1 20v-2a5 5 0 0 1 10 0v2M13 20v-2a5 5 0 0 1 10 0v2',
  all: 'M12 9a3 3 0 1 0-.01 0M6 21v-3a6 6 0 0 1 12 0v3 M6 6a3 3 0 0 0 0 6 M18 6a3 3 0 0 1 0 6 M1 19v-2q0-3 4-3M23 19v-2q0-3-4-3',
  any: 'M12 10a4 4 0 1 0-.01 0 M4 21v-2a8 6 0 0 1 16 0v2',
  lock: 'M6 10H18V21H6Z M8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  undo: 'M9 4l-6 6 6 6M4 10h9q8 0 8 9',
  reset: 'M3 3v7h7M3 10a9 9 0 1 1 .5 6',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  Pierce: 'M2 22 16 8m-3 1 1-4 8-3-3 8-4 1Z',
  Crush: 'M13 9 3 21M5 7l6-6 12 10-6 7Z',
  Burn: 'M11 2q14 11 9 16-3 4-8 4 5-4 0-10-1 5-4 6l1 4Q-1 19 6 9l2 4Q12 8 11 2Z',
  Heal: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
  Boost: 'M4 11l8-7 8 7M4 20l8-7 8 7',
  Shield: 'M3 6l9-4 9 4v6q-1 6-9 10-8-4-9-10Z',
  check: 'M3 12l6 6L21 5',
  close: 'M5 5l14 14M19 5 5 19',
  mask: 'M2 9q-1-6 5-6h10q6 0 5 6l-2 8-4 4H8l-4-4Z M2 9l5 1q3 1 3 4v2h4v-2q0-3 3-4l5-1M8 13h-1m10 0h-1M10 19h4M15 3v3q0 3-3 3-3 0-3-3h3',
  menu: 'M3 6h18M3 12h18M3 18h13',
  sound: 'M2 9h5l6-5v16l-6-5H2Z M16 8q4 4 0 8M19 5q6 7 0 14',
  mute: 'M2 9h5l6-5v16l-6-5H2Z M16 9l6 6M16 15l6-6',
  book: 'M2 5q5-3 10 0 5-3 10 0v15q-5-3-10 0-5-3-10 0Z M12 5v15',
  rest: 'M6 3h12M6 21h12M7 3q0 6 5 9-5 3-5 9M17 3q0 6-5 9 5 3 5 9',
}
export function Icon({ id }: { id: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[id]} />
    </svg>
  )
}
