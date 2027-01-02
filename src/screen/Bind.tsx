// Placeholder marks over a hero who cannot change lanes: a vine loop when held,
// stars when stunned. Fainter while the plan only leads there.
export function Bind({ vine, soft }: { vine: boolean; soft: boolean }) {
  return (
    <svg
      className={'bind ' + (vine ? 'held' : 'stunned') + (soft ? ' soft' : '')}
      viewBox="0 0 44 70"
      aria-hidden="true"
    >
      {vine ? (
        <path
          d="M6 32c4 10 28 12 32 2M5 44c6 10 30 8 34-4M8 55c8 6 24 4 28-5"
          fill="none"
          stroke="#3f7d2a"
          strokeWidth="4"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M8 3l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1zM35 3l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z"
          fill="#ffc83d"
          stroke="#7a2a0e"
          strokeWidth="2"
        />
      )}
    </svg>
  )
}
