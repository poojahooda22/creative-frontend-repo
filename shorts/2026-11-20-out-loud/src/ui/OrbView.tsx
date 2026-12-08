import { useEffect, useRef, useState, type RefObject } from 'react'
import { createOrb, type Orb, type OrbMood } from '../orb/orb.ts'

interface OrbViewProps {
  mood: OrbMood
  /** Receives the running orb, so the session can pulse it when words arrive. */
  handle?: RefObject<Orb | null>
}

/** The tutor's presence. Decorative: the phase is also written out next to it for everyone. */
export function OrbView({ mood, handle }: OrbViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const orb = useRef<Orb | null>(null)
  // A lost graphics context cannot be drawn to again; a fresh canvas gets a fresh one.
  const [generation, setGeneration] = useState(0)
  const [flat, setFlat] = useState(false)

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    let created: Orb | null = null
    try {
      created = createOrb(element)
    } catch (error) {
      // A shader that fails to build is a defect in this page: report it, then fall back to the still disc.
      reportError(error)
    }
    orb.current = created
    if (handle) handle.current = created
    setFlat(created === null)

    const recolor = (): void => created?.recolor()
    const scheme = window.matchMedia('(prefers-color-scheme: dark)')
    const theme = new MutationObserver(recolor)
    const onRestored = (): void => setGeneration((n) => n + 1)
    scheme.addEventListener('change', recolor)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    element.addEventListener('webglcontextrestored', onRestored)

    return () => {
      scheme.removeEventListener('change', recolor)
      theme.disconnect()
      element.removeEventListener('webglcontextrestored', onRestored)
      created?.dispose()
      orb.current = null
      if (handle) handle.current = null
    }
  }, [generation, handle])

  useEffect(() => {
    orb.current?.setMood(mood)
  }, [mood, generation])

  return (
    <div className="orb" data-flat={flat || undefined} aria-hidden="true">
      <canvas key={generation} ref={canvas} />
    </div>
  )
}
