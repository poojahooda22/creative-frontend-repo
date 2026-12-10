import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { MapView } from '../map/MapView'
import type { CarPose, Insets, MapInfo, MapView as View, Phase } from '../map/scene'
import { FOUND_AT } from '../map/timeline'
import { MapOverlay, type OverlayHandle } from './MapOverlay'
import { Sheet } from './Sheet'
import { TopBar } from './TopBar'

const REDUCED = '(prefers-reduced-motion: reduce)'
const subscribeReduced = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
const reducedNow = () => window.matchMedia(REDUCED).matches

interface RideScreenProps {
  runId: number
  onRestart: () => void
}

/** Orbit's ride screens: choosing a trip, then the search for a driver, then the driver found. */
export function RideScreen({ runId, onRestart }: RideScreenProps) {
  const [phase, setPhase] = useState<Phase>('choose')
  const [run, setRun] = useState(runId)
  if (run !== runId) {
    // A replay: back to choosing a trip.
    setRun(runId)
    setPhase('choose')
  }
  const reduced = useSyncExternalStore(subscribeReduced, reducedNow)

  // With reduced motion no clock runs on the map, so the match arrives on a timer.
  useEffect(() => {
    if (!reduced || phase !== 'search') return
    const id = window.setTimeout(() => setPhase('found'), FOUND_AT * 1000)
    return () => window.clearTimeout(id)
  }, [reduced, phase])

  // The map's info (area names, the drop-off) arrives once the map is built.
  const [info, setInfo] = useState<MapInfo | null>(null)

  // Space the chrome takes, so the map frames the action between the top bar and the sheet.
  const topRef = useRef<HTMLDivElement>(null)
  const [insets, setInsets] = useState<Insets>({ top: 100, choose: 330, search: 517, found: 380 })
  useLayoutEffect(() => {
    const top = topRef.current
    if (!top) return
    const measure = () => {
      const next = top.offsetTop + top.offsetHeight
      setInsets((prev) => (prev.top === next ? prev : { ...prev, top: next }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(top)
    return () => observer.disconnect()
  }, [])
  const onHeights = useCallback((heights: Omit<Insets, 'top'>) => {
    setInsets((prev) => (prev.choose === heights.choose && prev.search === heights.search && prev.found === heights.found ? prev : { ...prev, ...heights }))
  }, [])

  // Demo notes for controls this demo does not connect.
  const [note, setNote] = useState('')
  useEffect(() => {
    if (!note) return
    const id = window.setTimeout(() => setNote(''), 2600)
    return () => window.clearTimeout(id)
  }, [note])

  const overlayRef = useRef<OverlayHandle>(null)
  const onView = useCallback((view: View) => overlayRef.current?.setView(view), [])
  const onCar = useCallback((pose: CarPose) => overlayRef.current?.setCar(pose), [])
  const onPhase = useCallback((next: Phase) => setPhase(next), [])

  return (
    <div className="screen" data-phase={phase}>
      <MapView phase={phase} insets={insets} onReady={setInfo} onPhase={onPhase} onView={onView} onCar={onCar} />
      <MapOverlay ref={overlayRef} info={info} phase={phase} insets={insets} />
      <TopBar ref={topRef} phase={phase} onNote={setNote} />
      <p className="osm" style={{ bottom: insets[phase] + 10 }}>
        © OpenStreetMap
      </p>
      <p className="note" role="status" data-shown={note !== ''} style={{ top: insets.top + 12 }}>
        {note}
      </p>
      <Sheet phase={phase} onChoose={() => setPhase('search')} onAgain={onRestart} onNote={setNote} onHeights={onHeights} />
    </div>
  )
}
