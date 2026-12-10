import { memo, useImperativeHandle, useLayoutEffect, useMemo, useRef, type Ref } from 'react'
import type { CarPose, Insets, MapInfo, MapView, Phase } from '../map/scene'
import type { Place } from '../map/data'
import { TRIP } from './trip'
import carImage from './car.webp'

export interface OverlayHandle {
  setView(view: MapView): void
  setCar(pose: CarPose): void
}

interface MapOverlayProps {
  info: MapInfo | null
  phase: Phase
  insets: Insets
  ref: Ref<OverlayHandle>
}

const PRIORITY: Record<Place['kind'], number> = { suburb: 0, quarter: 1, neighbourhood: 2 }

// Where each marker, tag and bubble sits relative to its point, px, measured on the rider's
// Uber screenshots (the boxes' top-left corners).
const OFFSET = {
  eta: { x: 10.6, y: -46.1 },
  pickupTag: { x: 7.6, y: -43.7 },
  dropTag: { x: 8, y: 4 },
}

interface Box {
  left: number
  top: number
  right: number
  bottom: number
}
/** The area names: rendered once per map, so a phase change does not re-render them. */
const AreaLabels = memo(function AreaLabels({ places }: { places: Place[] }) {
  return places.map((p) => (
    <div key={`${p.name}-${p.x}-${p.y}`} className="area" data-kind={p.kind} data-place="" data-x={p.x} data-y={p.y} data-shown="false">
      <span>{p.name}</span>
      {p.kn ? <span lang="kn">{p.kn}</span> : null}
    </div>
  ))
})

const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
const boxAt = (x: number, y: number, w: number, h: number, pad: number): Box => ({ left: x - pad, top: y - pad, right: x + w + pad, bottom: y + h + pad })

/**
 * Everything drawn over the map in HTML: area names in English and Kannada, the trip's markers and
 * tags, the pickup's ETA bubble and the car. Sizes are measured once; every frame only works out
 * positions and writes transforms. Names that would collide with each other, the markers or the
 * screen's chrome are hidden, and fade.
 */
export function MapOverlay({ info, phase, insets, ref }: MapOverlayProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const latest = useRef({ phase, insets })
  const sizes = useRef({ w: 0, h: 0, areas: [] as { el: HTMLElement; x: number; y: number; hw: number; hh: number; shown: boolean }[], eta: { w: 0, h: 0 }, pickupTag: { w: 0, h: 0 }, dropTag: { w: 0, h: 0 } })
  const lastView = useRef<MapView | null>(null)

  const places = useMemo(() => (info ? [...info.places].sort((a, b) => PRIORITY[a.kind] - PRIORITY[b.kind]) : []), [info])

  useLayoutEffect(() => {
    latest.current = { phase, insets }
    if (lastView.current) place(lastView.current)
  })

  // Measure once the names are in, after the fonts load, and whenever the screen resizes.
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const measure = () => {
      const s = sizes.current
      s.w = root.clientWidth
      s.h = root.clientHeight
      s.areas = [...root.querySelectorAll<HTMLElement>('[data-place]')].map((el) => ({
        el,
        x: Number(el.dataset.x),
        y: Number(el.dataset.y),
        hw: el.offsetWidth / 2,
        hh: el.offsetHeight / 2,
        shown: el.dataset.shown === 'true',
      }))
      const size = (sel: string) => {
        const el = root.querySelector<HTMLElement>(sel)
        return { w: el?.offsetWidth ?? 0, h: el?.offsetHeight ?? 0 }
      }
      s.eta = size('.eta')
      s.pickupTag = size('.tag--pickup')
      s.dropTag = size('.tag--drop')
      if (lastView.current) place(lastView.current)
    }
    measure()
    void document.fonts.ready.then(measure)
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    return () => observer.disconnect()
  }, [places])

  function place(view: MapView): void {
    const root = rootRef.current
    if (!root) return
    const s = sizes.current
    const { phase: now, insets: inset } = latest.current
    const choosing = now === 'choose'
    const move = (el: Element | null, x: number, y: number) => {
      if (el instanceof HTMLElement) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
    }
    const px = view.x
    const py = view.y
    const dx = info ? px + info.drop.x * view.scale : px
    const dy = info ? py + info.drop.y * view.scale : py
    move(root.querySelector('[data-anchor="pickup"]'), px, py)
    move(root.querySelector('[data-anchor="drop"]'), dx, dy)

    // What the names must stay clear of: the markers, and the bubble or tags on show.
    const blocked: Box[] = [boxAt(px - 26, py - 26, 52, 52, 0), boxAt(dx - 14, dy - 14, 28, 28, 0)]
    if (choosing) blocked.push(boxAt(px + OFFSET.eta.x, py + OFFSET.eta.y, s.eta.w, s.eta.h, 6))
    else {
      blocked.push(boxAt(px + OFFSET.pickupTag.x, py + OFFSET.pickupTag.y, s.pickupTag.w, s.pickupTag.h, 6))
      blocked.push(boxAt(dx + OFFSET.dropTag.x, dy + OFFSET.dropTag.y, s.dropTag.w, s.dropTag.h, 6))
    }
    const top = inset.top + 4
    const bottom = s.h - (choosing ? inset.choose : now === 'search' ? inset.search : inset.found) - 6
    const kept: Box[] = []
    // Only names on show, or fading out, are moved; flags are written only when they change.
    for (const a of s.areas) {
      const x = px + a.x * view.scale
      const y = py + a.y * view.scale
      const box = boxAt(x - a.hw, y - a.hh, a.hw * 2, a.hh * 2, 5)
      const fits = box.left > 6 && box.right < s.w - 6 && box.top > top && box.bottom < bottom && !blocked.some((b) => overlaps(b, box)) && !kept.some((b) => overlaps(b, box))
      if (fits) kept.push(box)
      if (fits || a.shown) move(a.el, x, y)
      if (fits !== a.shown) {
        a.shown = fits
        a.el.dataset.shown = String(fits)
      }
    }
  }

  useImperativeHandle(ref, () => ({
    setView(view) {
      lastView.current = view
      place(view)
    },
    setCar(pose) {
      const car = rootRef.current?.querySelector<HTMLElement>('.car')
      if (!car) return
      car.style.transform = `translate(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px) translate(-50%, -50%) rotate(${(pose.angle + 90).toFixed(1)}deg) scale(${(0.86 + 0.14 * pose.shown).toFixed(3)})`
      car.style.opacity = pose.shown.toFixed(3)
    },
  }))

  const choosing = phase === 'choose'
  return (
    <div className="overlay" ref={rootRef} aria-hidden="true">
      <AreaLabels places={places} />
      <div className="anchor" data-anchor="drop">
        <span className="drop-marker" />
        <span className="tag tag--drop" data-shown={String(!choosing)}>
          {info?.drop.name ?? TRIP.drop}
        </span>
      </div>
      <div className="anchor" data-anchor="pickup">
        <span className="pickup-marker" data-shown={String(choosing)} />
        <span className="eta" data-shown={String(choosing)}>
          {TRIP.pickupEta}
        </span>
        <span className="tag tag--pickup" data-shown={String(!choosing)}>
          {info?.pickupName ?? TRIP.pickup}
        </span>
      </div>
      <div className="car">
        <img src={carImage} alt="" width={25} height={50} />
      </div>
    </div>
  )
}
