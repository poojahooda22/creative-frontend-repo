import { useLayoutEffect, useRef, useState, type RefObject } from 'react'

/**
 * The element's content-box width in px, kept current by a ResizeObserver. It is 0 until the first
 * layout; the first value is read in a layout effect, so a chart drawn from it appears in the first paint.
 */
export function useWidth<T extends HTMLElement>(): readonly [RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const style = getComputedStyle(element)
    const inset = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'] as const
    setWidth(element.getBoundingClientRect().width - inset.reduce((sum, side) => sum + parseFloat(style[side]), 0))
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}
