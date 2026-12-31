import { useEffect, useRef, useState, type PointerEvent } from 'react'

type Gesture = { pointer: number; x: number; y: number; moved: boolean }
type Drag = { from: number; over: number | null; dx: number; dy: number }

function destination(e: PointerEvent<HTMLButtonElement>) {
  const slot = document
    .elementFromPoint(e.clientX, e.clientY)
    ?.closest<HTMLElement>('.hero[data-hero]')
  return slot ? Number(slot.dataset.hero) : null
}

export function useFormationDrag(
  tap: (hero: number) => void,
  drop: (from: number, to: number) => void,
) {
  const team = useRef<HTMLDivElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const suppressClick = useRef(false)
  const [drag, setDrag] = useState<Drag | null>(null)

  useEffect(() => {
    const row = team.current!
    // Prevent touch flings from consuming the first tap after a quick drop.
    const preventFling = (e: TouchEvent) => {
      if (gesture.current && e.cancelable) e.preventDefault()
    }
    row.addEventListener('touchmove', preventFling, { passive: false })
    return () => row.removeEventListener('touchmove', preventFling)
  }, [])

  function cancel(e: PointerEvent<HTMLButtonElement>) {
    if (gesture.current?.pointer !== e.pointerId) return
    gesture.current = null
    setDrag(null)
  }
  function bind(from: number, movable: boolean) {
    return {
      'data-hero': from,
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (!e.isPrimary || e.button !== 0 || gesture.current) return
        suppressClick.current = false
        e.currentTarget.setPointerCapture(e.pointerId)
        gesture.current = {
          pointer: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          moved: false,
        }
      },
      onPointerMove(e: PointerEvent<HTMLButtonElement>) {
        const g = gesture.current
        if (!g || g.pointer !== e.pointerId) return
        const dx = e.clientX - g.x,
          dy = e.clientY - g.y
        if (!g.moved && Math.hypot(dx, dy) < 10) return
        g.moved = true
        suppressClick.current = true
        if (!movable) return
        const scale =
          e.currentTarget.getBoundingClientRect().width /
          e.currentTarget.offsetWidth
        setDrag({ from, over: destination(e), dx: dx / scale, dy: dy / scale })
      },
      onPointerUp(e: PointerEvent<HTMLButtonElement>) {
        const g = gesture.current
        if (!g || g.pointer !== e.pointerId) return
        const to = destination(e)
        cancel(e)
        if (
          g.moved &&
          Math.abs(e.clientX - g.x) >= 14 &&
          to !== null &&
          to !== from
        )
          drop(from, to)
      },
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
      onClick(e: React.MouseEvent<HTMLButtonElement>) {
        // Some browsers dispatch a click to the capturing button after a drop.
        if (!suppressClick.current || e.detail === 0) tap(from)
        suppressClick.current = false
      },
    }
  }
  return { team, drag, bind }
}
