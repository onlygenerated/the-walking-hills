// A labeled number that is kept once you leave the box.
export function Num({
  label,
  value,
  low = 0,
  high = 99,
  whole = true,
  name,
  set,
}: {
  label: string
  value: number
  low?: number
  high?: number
  whole?: boolean
  // What a screen reader says, when the label alone is not enough.
  name?: string
  set: (n: number) => void
}) {
  return (
    <label className="num">
      <span>{label}</span>
      <input
        key={value}
        type="number"
        inputMode={whole ? 'numeric' : 'decimal'}
        step="any"
        min={low}
        max={high}
        aria-label={name}
        defaultValue={value}
        onBlur={(e) => {
          let n = e.target.valueAsNumber
          n = Number.isFinite(n) ? Math.min(high, Math.max(low, n)) : value
          n = whole ? Math.round(n) : Math.round(n * 100) / 100
          e.target.value = String(n)
          if (n !== value) set(n)
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </label>
  )
}
export function Check({
  label,
  on,
  set,
}: {
  label: string
  on: boolean
  set: (on: boolean) => void
}) {
  return (
    <label className="check">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />
      {label}
    </label>
  )
}
export function Pick({
  label,
  name,
  value,
  from,
  set,
}: {
  label: string
  name?: string
  value: string
  from: [value: string, text: string][]
  set: (x: string) => void
}) {
  return (
    <label>
      {label}
      <select aria-label={name} value={value} onChange={(e) => set(e.target.value)}>
        {from.map(([x, text]) => (
          <option key={x} value={x}>
            {text}
          </option>
        ))}
      </select>
    </label>
  )
}
