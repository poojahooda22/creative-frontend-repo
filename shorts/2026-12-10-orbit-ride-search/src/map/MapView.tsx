import { useEffect, useLayoutEffect, useRef } from 'react'
import type { CarPose, Insets, MapInfo, MapView as View, OrbitMap, Phase } from './scene'

interface MapViewProps {
  phase: Phase
  insets: Insets
  onReady: (info: MapInfo) => void
  onPhase: (phase: Phase) => void
  onView: (view: View) => void
  onCar: (pose: CarPose) => void
}

/**
 * The street map. three.js and the map data load in their own chunk, after the screen has
 * painted. The screen's phase drives it: choosing a ride starts the search, a replay resets it.
 */
export function MapView({ phase, insets, onReady, onPhase, onView, onCar }: MapViewProps) {
  const ref = useRef<HTMLDivElement>(null)
  const mapRef = useRef<OrbitMap | null>(null)
  const latest = useRef({ phase, insets, onReady, onPhase, onView, onCar })
  useLayoutEffect(() => {
    latest.current = { phase, insets, onReady, onPhase, onView, onCar }
  })

  useEffect(() => {
    const container = ref.current
    if (!container) return
    const controller = new AbortController()
    import('./scene')
      .then(({ mountOrbitMap }) =>
        mountOrbitMap(
          container,
          {
            onReady: (info) => latest.current.onReady(info),
            onPhase: (next) => latest.current.onPhase(next),
            onView: (view) => latest.current.onView(view),
            onCar: (pose) => latest.current.onCar(pose),
          },
          controller.signal,
        ),
      )
      .then((map) => {
        if (controller.signal.aborted) {
          map.dispose()
          return
        }
        map.setInsets(latest.current.insets)
        map.setStill(latest.current.phase)
        if (latest.current.phase !== 'choose') map.startSearch()
        mapRef.current = map
      })
      .catch((error: unknown) => {
        // Letting go mid-load (a remount) is not a failure; anything else leaves the map blank.
        if (controller.signal.aborted) return
        console.error('Orbit map: the map could not start, so the screen shows no streets.', error)
      })
    return () => {
      controller.abort()
      mapRef.current?.dispose()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (phase === 'choose') map.reset()
    else map.startSearch()
    map.setStill(phase)
  }, [phase])

  useEffect(() => {
    mapRef.current?.setInsets(insets)
  }, [insets])

  return <div ref={ref} className="map" aria-hidden="true" />
}
