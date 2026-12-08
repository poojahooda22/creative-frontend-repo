import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/**
 * Marks an element `data-seen` the first time it scrolls into view, so CSS can bring it in.
 * Without JavaScript, or with reduced motion, nothing is ever hidden.
 */
export function useReveal<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    element.dataset.seen = 'no'
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        element.dataset.seen = 'yes'
        observer.disconnect()
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.08 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return ref
}
