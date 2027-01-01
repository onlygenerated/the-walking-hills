import type { nerveTest } from '../combat'

// Small line icons for creature numbers.
const marks = {
  weapon: 'M4 20 18 6M13 5l6-1-1 6M5 13l6 6',
  hit: 'M4 3l5 2 10 11-3 3L5 8zM12 19l7-7M18 18l3 3',
  burst: 'M12 2l2 6 6-3-3 6 5 3-7 1 1 7-5-5-5 4 2-7-6-2 6-2-2-6 6 4z',
  nerve: 'M2 12Q12-2 22 12Q12 26 2 12ZM12 9a3 3 0 1 0 .01 0',
  run: 'M3 5l7 7-7 7M13 5l7 7-7 7',
}

export function Mark({ name }: { name: keyof typeof marks }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={marks[name]}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  )
}

export function nerveDescription(test: ReturnType<typeof nerveTest>) {
  if (!test) return ''
  return (
    ' · ' +
    test.spare +
    ' spare damage against ' +
    test.nerve +
    ' nerve · ' +
    (test.runs ? 'Runs away' : 'Stays')
  )
}

export function Nerve({ test }: { test: ReturnType<typeof nerveTest> }) {
  if (!test) return null
  return (
    <i className="nerve" aria-hidden="true">
      <Mark name={test.runs ? 'run' : 'nerve'} />
      {test.spare}/{test.nerve}
    </i>
  )
}
