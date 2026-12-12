import { useEffect, useRef } from 'react'
import { Stage } from '../../stage'
import { createSky } from './scene'

/** The WebGL sky behind the cards. Without WebGL the panel keeps its CSS gradient. */
export function Sky() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = ref.current
    if (!container) return
    let stage: Stage
    try {
      stage = new Stage(container)
    } catch (error: unknown) {
      console.warn('Prismo sky: WebGL is unavailable, so the panel shows its CSS gradient.', error)
      return
    }
    stage.start(createSky(stage))
    return () => stage.dispose()
  }, [])

  return <div ref={ref} className="sky" aria-hidden="true" />
}
