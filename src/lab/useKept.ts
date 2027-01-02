// State that is still there after a look at another tab, until the page closes.
import { useEffect, useState } from 'react'

const kept = new Map<string, unknown>()
export function useKept<T>(key: string, first: () => T) {
  const pair = useState<T>(() => (kept.has(key) ? (kept.get(key) as T) : first()))
  const [now] = pair
  useEffect(() => void kept.set(key, now), [key, now])
  return pair
}
