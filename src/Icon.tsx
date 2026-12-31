const paths = {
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
