import * as THREE from 'three'
import { Stage } from '../stage'
import { isMapBuild, ROAD_TIERS, SEARCH_MPP, SETS, type MapBuild } from './build'
import { pointAlong, polylineLength, type Buffers, type Place, type SegmentBuffers } from './data'
import { CAR_IN, CYCLE, FLASH_AT, FOUND_AT, LEAD_IN, LOCKED_AT, MATCH_AT, NO_PULSE, PRE_ROLL, ROUTE_START, ROUTE_TIME, SEARCH_CYCLES, STILL_PULSE, ZOOM_TIME, pulseAt, smoother, type Pulse } from './timeline'
import { SEGMENT_FRAG, SEGMENT_VERT, VIEW } from './shaders/chunks'
import fillVert from './shaders/fill.vert'
import fillFrag from './shaders/fill.frag'
import roadVert from './shaders/road.vert'
import roadFrag from './shaders/road.frag'
import lineFrag from './shaders/line.frag'
import trailVert from './shaders/trail.vert'
import trailFrag from './shaders/trail.frag'
import routeVert from './shaders/route.vert'
import routeFrag from './shaders/route.frag'
import pulseVert from './shaders/pulse.vert'
import pulseFrag from './shaders/pulse.frag'

export type Phase = 'choose' | 'search' | 'found'

/** Where the HTML car marker goes this frame: CSS px, degrees, 0 to 1 shown. */
export interface CarPose {
  x: number
  y: number
  angle: number
  shown: number
}

/** The map's view this frame: px per metre, and where the pickup (the origin) sits on screen. */
export interface MapView {
  scale: number
  x: number
  y: number
}

/** Space the screen's chrome takes: the top controls, and the sheet's height in each phase. */
export interface Insets {
  top: number
  choose: number
  search: number
  found: number
}

export interface MapInfo {
  places: Place[]
  drop: { x: number; y: number; name: string }
  pickupName: string
}

export interface OrbitMapCallbacks {
  onReady(info: MapInfo): void
  onPhase(phase: Phase): void
  onView(view: MapView): void
  onCar(pose: CarPose): void
}

export interface OrbitMap {
  /** The rider chose a ride: the search starts on the next frame. */
  startSearch(): void
  /** Back to choosing a trip. */
  reset(): void
  setInsets(insets: Insets): void
  /** With reduced motion: which still to show. */
  setStill(phase: Phase): void
  dispose(): void
}

const SEARCH_EASE = 0.9 // s from the trip view to the search view
const RESET_EASE = 0.6
const DOT_IN = 0.3 // s for the pickup to become the searching dot
const TAIL_PX = 74 // the reference's lit stretch: a bright 40 px head part and a dimmer tail
const CAR_SPEED = 30 // m/s once the driver sets off: brisk, so the move reads at the pulled-back zoom
const CAR_WAIT = 0.8 // s between the lock and the car moving
const PICKUP_ROOM = 92 // px kept clear around the pickup in the match view, for its lock ring

// Measured from the rider's Uber screenshots: slate land, roads darker than it, lighter patches.
const COLOR = {
  land: '#3e434c',
  dark: '#363b44',
  light: '#474d5a',
  water: '#525969',
  trip: '#ececec',
  tripSearch: '#727272',
}
// Minor to trunk: colour and half-width on screen (px).
const ROAD_STYLE: readonly (readonly [string, number])[] = [
  ['#353943', 0.55],
  ['#2d3139', 0.85],
  ['#282b34', 1.1],
  ['#23262e', 1.45],
  ['#1d2027', 1.8],
]

const srgb = (hex: string): THREE.Vector3 => {
  const n = Number.parseInt(hex.slice(1), 16)
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

/** Builds the map in a worker; rejects if the worker fails or the page lets go first. */
function buildInWorker(signal: AbortSignal): Promise<MapBuild> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./build.worker.ts', import.meta.url), { type: 'module' })
    const stop = () => worker.terminate()
    worker.onmessage = (event: MessageEvent<unknown>) => {
      stop()
      if (isMapBuild(event.data)) resolve(event.data)
      else reject(new Error('the map worker sent something that is not a map build'))
    }
    worker.onerror = (event) => {
      stop()
      reject(new Error(`the map worker failed: ${event.message}`))
    }
    signal.addEventListener(
      'abort',
      () => {
        stop()
        reject(signal.reason)
      },
      { once: true },
    )
  })
}

const geometryOf = (b: Buffers): THREE.BufferGeometry => {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(b.position, 2))
  geometry.setIndex(new THREE.BufferAttribute(b.index, 1))
  return geometry
}

const segmentGeometryOf = (s: SegmentBuffers): THREE.BufferGeometry => {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(s.position, 2))
  geometry.setAttribute('aEnds', new THREE.BufferAttribute(s.ends, 4))
  geometry.setAttribute('aS', new THREE.BufferAttribute(s.along, 2))
  geometry.setAttribute('aCorner', new THREE.BufferAttribute(s.corner, 2))
  geometry.setAttribute('aTrail', new THREE.BufferAttribute(s.info, 4))
  geometry.setIndex(new THREE.BufferAttribute(s.index, 1))
  return geometry
}

/** One quad, instanced once per street segment. */
const roadGeometryOf = (ends: Float32Array<ArrayBuffer>): THREE.InstancedBufferGeometry => {
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0], 2))
  geometry.setAttribute('aCorner', new THREE.Float32BufferAttribute([-1, -1, -1, 1, 1, -1, 1, 1], 2))
  geometry.setAttribute('aEnds', new THREE.InstancedBufferAttribute(ends, 4))
  geometry.setIndex([0, 1, 2, 2, 1, 3])
  geometry.instanceCount = ends.length / 4
  return geometry
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

const blend = (a: MapView, b: MapView, t: number): MapView => ({
  scale: Math.exp(lerp(Math.log(a.scale), Math.log(b.scale), t)),
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
})

interface Room {
  left: number
  right: number
  top: number
  bottom: number
}
const around = (px: number): Room => ({ left: px, right: px, top: px, bottom: px })

/** The view that fits `pts` (metres, pickup at the origin) inside a screen box, with px room around the pickup. */
function fitView(pts: Float32Array, box: Room, room: Room, maxScale: number): MapView {
  let minX = 0
  let maxX = 0
  let minY = 0
  let maxY = 0
  for (let i = 0; i + 1 < pts.length; i += 2) {
    minX = Math.min(minX, pts[i])
    maxX = Math.max(maxX, pts[i])
    minY = Math.min(minY, pts[i + 1])
    maxY = Math.max(maxY, pts[i + 1])
  }
  // The room is in px, so the scale comes from a few rounds of fitting.
  let scale = maxScale
  let x0 = minX
  let x1 = maxX
  let y0 = minY
  let y1 = maxY
  for (let round = 0; round < 4; round++) {
    x0 = Math.min(minX, -room.left / scale)
    x1 = Math.max(maxX, room.right / scale)
    y0 = Math.min(minY, -room.top / scale)
    y1 = Math.max(maxY, room.bottom / scale)
    scale = Math.min(maxScale, (box.right - box.left) / (x1 - x0), (box.bottom - box.top) / (y1 - y0))
  }
  return {
    scale,
    x: (box.left + box.right) / 2 - ((x0 + x1) / 2) * scale,
    y: (box.top + box.bottom) / 2 - ((y0 + y1) / 2) * scale,
  }
}

export async function mountOrbitMap(container: HTMLElement, callbacks: OrbitMapCallbacks, signal: AbortSignal): Promise<OrbitMap> {
  performance.mark('orbit:mount')
  const build = await buildInWorker(signal)
  performance.mark('orbit:built')

  const view = {
    uCenter: { value: new THREE.Vector2(0, 0) },
    uFocus: { value: new THREE.Vector2(195, 300) },
    uScale: { value: 1 / SEARCH_MPP },
    uRot: { value: new THREE.Vector2(1, 0) }, // north up, as on the rider's map
    uViewport: { value: new THREE.Vector2(390, 844) },
  }

  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const owned: { dispose(): void }[] = []
  // Positions are 2D, which three.js's bounding-sphere code reads as NaN; the map is never culled,
  // so a sphere that holds everything is enough for its draw-order sort.
  const everything = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1e6)
  const add = (geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial, order: number): THREE.Mesh => {
    geometry.boundingSphere = everything
    const mesh = new THREE.Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.renderOrder = order
    scene.add(mesh)
    owned.push(geometry, material)
    return mesh
  }
  const premultiplied = {
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    transparent: true,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
  } as const
  // Light is drawn with MAX blending, so overlapping segments and trails never add into hot spots.
  const lighten = {
    blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    transparent: true,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
  } as const
  const flat = (hex: string): THREE.ShaderMaterial =>
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VIEW + fillVert,
      fragmentShader: fillFrag,
      uniforms: { ...view, uColor: { value: srgb(hex) } },
      // OSM rings run either way round, and a flat map has no back to hide.
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    })

  add(geometryOf(build.dark), flat(COLOR.dark), 1)
  add(geometryOf(build.light), flat(COLOR.light), 2)
  add(geometryOf(build.water), flat(COLOR.water), 3)
  // Minor streets fade as the map pulls back, as on the rider's map, where only the main roads
  // show at the search view's zoom.
  const minorOpacity = { value: 1 }
  build.roads.forEach((ends, tier) => {
    const [hex, half] = ROAD_STYLE[tier]
    add(
      roadGeometryOf(ends),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: VIEW + roadVert,
        fragmentShader: roadFrag,
        uniforms: { ...view, uHalf: { value: half }, uColor: { value: srgb(hex) }, uOpacity: tier === 0 ? minorOpacity : { value: 1 } },
        ...premultiplied,
      }),
      4 + tier,
    )
  })
  if (ROAD_STYLE.length !== ROAD_TIERS.length) throw new Error('every road tier needs a style')

  // The trip's route: white while choosing, grey once the search starts.
  const trip = {
    uRadius: { value: 4 },
    uHalf: { value: 2 },
    uColor: { value: srgb(COLOR.trip) },
    uOpacity: { value: 1 },
  }
  const tripWhite = srgb(COLOR.trip)
  const tripGrey = srgb(COLOR.tripSearch)
  add(
    segmentGeometryOf(build.trip),
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VIEW + SEGMENT_VERT + routeVert,
      fragmentShader: SEGMENT_FRAG + lineFrag,
      uniforms: { ...view, ...trip },
      ...premultiplied,
    }),
    10,
  )

  // The pickup: a square for its tint (under the trails) and for the rings, flash and dot (over).
  const pulseGeometry = new THREE.BufferGeometry()
  pulseGeometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0], 2))
  pulseGeometry.setAttribute('aCorner', new THREE.Float32BufferAttribute([-1, -1, 1, -1, -1, 1, 1, 1], 2))
  pulseGeometry.setIndex([0, 1, 2, 2, 1, 3])
  const pulse = {
    uPickup: { value: new THREE.Vector2(0, 0) },
    uSize: { value: 140 },
    uTint: { value: 0 },
    uFlash: { value: 0 },
    uInner: { value: 0 },
    uOuter: { value: 0 },
    uRing: { value: 0 },
    uDot: { value: 0 },
  }
  const pulseMaterial = (layer: number): THREE.ShaderMaterial =>
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VIEW + pulseVert,
      fragmentShader: pulseFrag,
      uniforms: { ...view, ...pulse, uLayer: { value: layer } },
      ...premultiplied,
    })
  add(pulseGeometry, pulseMaterial(0), 11)

  const trailUniforms = {
    uRadius: { value: 14 },
    uTime: { value: -10 },
    uSet: { value: 0 },
    uTail: { value: TAIL_PX * SEARCH_MPP },
  }
  add(
    segmentGeometryOf(build.trails),
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VIEW + SEGMENT_VERT + trailVert,
      fragmentShader: SEGMENT_FRAG + trailFrag,
      uniforms: { ...view, ...trailUniforms },
      ...lighten,
    }),
    12,
  )

  // The matched driver's route, from the car (s = 0) to the pickup.
  const driverPts = build.driverPts
  const driverLength = polylineLength(driverPts)
  const route = {
    uRadius: { value: 14 },
    uDraw: { value: -1 },
    uFrom: { value: 0 },
    uLead: { value: 0 },
  }
  add(
    segmentGeometryOf(build.driver),
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VIEW + SEGMENT_VERT + routeVert,
      fragmentShader: SEGMENT_FRAG + routeFrag,
      uniforms: { ...view, ...route },
      ...lighten,
    }),
    13,
  )
  const overMaterial = pulseMaterial(1)
  owned.push(overMaterial)
  const over = new THREE.Mesh(pulseGeometry, overMaterial)
  over.frustumCulled = false
  over.renderOrder = 14
  scene.add(over)

  // ---------------------------------------------------------------- framing

  const size = { w: 390, h: 844 }
  const insets: Insets = { top: 100, choose: 330, search: 517, found: 380 }
  let chooseView: MapView = { scale: 1 / 7, x: 195, y: 300 }
  let searchView: MapView = { scale: 1 / SEARCH_MPP, x: 195, y: 240 }
  let matchView: MapView = { scale: 1 / SEARCH_MPP, x: 195, y: 240 }
  // The trip and its drop-off, as points to frame.
  const tripFrame = new Float32Array([...build.tripPts, build.drop.x, build.drop.y])
  const frame = (): void => {
    const sides = { left: 34, right: size.w - 34 }
    // Room for the pickup's ETA bubble, which sits above and to the right of it.
    chooseView = fitView(tripFrame, { ...sides, top: insets.top + 36, bottom: size.h - insets.choose - 40 }, { left: 30, right: 92, top: 58, bottom: 28 }, 1 / 4)
    const searchBottom = size.h - insets.search
    searchView = { scale: 1 / SEARCH_MPP, x: size.w / 2, y: insets.top + (searchBottom - insets.top) * 0.6 }
    matchView = fitView(driverPts, { left: 28, right: size.w - 28, top: insets.top + 24, bottom: size.h - insets.found - 28 }, around(PICKUP_ROOM), 1 / SEARCH_MPP)
  }
  frame()

  const setPulse = (p: Pulse, dot: number): void => {
    pulse.uFlash.value = p.flash
    pulse.uInner.value = p.inner
    pulse.uOuter.value = p.outer
    pulse.uRing.value = p.ring
    pulse.uDot.value = dot
    pulse.uTint.value = dot * (1 + 0.6 * p.flash)
  }

  let shownView: MapView = chooseView
  const applyView = (v: MapView): void => {
    view.uScale.value = v.scale
    view.uFocus.value.set(v.x, v.y)
    // Full at 9 m per px and closer, a quarter by 16 m per px.
    minorOpacity.value = 0.25 + 0.75 * smoother((v.scale - 1 / 16) / (1 / 9 - 1 / 16))
    if (v.scale !== shownView.scale || v.x !== shownView.x || v.y !== shownView.y) {
      shownView = v
      callbacks.onView(v)
    }
  }

  const placeCar = (s: number, shown: number): void => {
    const at = pointAlong(driverPts, s)
    const { x, y } = view.uFocus.value
    const k = view.uScale.value
    callbacks.onCar({ x: x + at.x * k, y: y + at.y * k, angle: (Math.atan2(at.dy, at.dx) * 180) / Math.PI, shown })
  }

  const setTrip = (searching: number): void => {
    trip.uColor.value.lerpVectors(tripWhite, tripGrey, searching)
    trip.uHalf.value = lerp(2, 1.65, searching)
  }

  // ---------------------------------------------------------------- the clock

  const stage = new Stage(container)
  stage.renderer.setClearColor(new THREE.Color(COLOR.land))
  performance.mark('orbit:context')
  // A pinned time from the address (?at=4.2): the search at that instant, every frame, for
  // review stills and frame-by-frame filming.
  const pinned = Number.parseFloat(new URLSearchParams(window.location.search).get('at') ?? '')
  let phase: Phase = Number.isFinite(pinned) ? 'search' : 'choose'
  let searchOrigin = -1 // stage time when the search started
  let startPending = Number.isFinite(pinned)
  let resetAt = -1 // stage time of the last reset, -1 for none
  let resetFrom: MapView = chooseView
  let now = 0
  let still: Phase = 'choose'

  const showStill = (): void => {
    const p = still
    applyView(p === 'found' ? matchView : p === 'search' ? searchView : chooseView)
    trailUniforms.uTime.value = -10
    setPulse(p === 'search' ? STILL_PULSE : NO_PULSE, p === 'choose' ? 0 : 1)
    setTrip(p === 'choose' ? 0 : 1)
    route.uDraw.value = p === 'found' ? driverLength : -1
    route.uFrom.value = 0
    route.uLead.value = 0
    placeCar(0, p === 'found' ? 1 : 0)
  }

  const handle = {
    scene,
    camera,
    update({ time }: { time: number }): void {
      now = time
      if (stage.reducedMotion) {
        showStill()
        return
      }
      if (startPending) {
        startPending = false
        searchOrigin = time
      }
      if (phase === 'choose') {
        const k = resetAt < 0 ? 1 : smoother((time - resetAt) / RESET_EASE)
        applyView(blend(resetFrom, chooseView, k))
        trailUniforms.uTime.value = -10
        setPulse(NO_PULSE, 0)
        setTrip(0)
        route.uDraw.value = -1
        placeCar(0, 0)
        return
      }
      const e = Number.isFinite(pinned) ? pinned : time - searchOrigin
      const toSearch = blend(chooseView, searchView, smoother(e / SEARCH_EASE))
      applyView(blend(toSearch, matchView, smoother((e - MATCH_AT) / ZOOM_TIME)))
      setTrip(smoother(e / 0.4))

      const dot = smoother(e / DOT_IN)
      const k = e - LEAD_IN + PRE_ROLL
      const cycle = Math.floor(k / CYCLE)
      if (k >= 0 && cycle < SEARCH_CYCLES) {
        const u = k - cycle * CYCLE - PRE_ROLL
        trailUniforms.uTime.value = u
        trailUniforms.uSet.value = cycle % SETS
        setPulse(pulseAt(u), dot)
      } else {
        trailUniforms.uTime.value = -10
        const lock = e - LOCKED_AT + FLASH_AT
        setPulse(e >= MATCH_AT && lock >= 0 ? pulseAt(lock) : NO_PULSE, dot)
      }

      const draw = (e - ROUTE_START) / ROUTE_TIME
      const eased = draw <= 0 ? 0 : draw >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * draw)
      route.uDraw.value = draw <= 0 ? -1 : driverLength * eased
      route.uLead.value = draw <= 0 ? 0 : draw < 1 ? 1 : Math.max(0, 1 - (draw - 1) * 3)
      const driven = Math.min(driverLength - 60, Math.max(0, (e - LOCKED_AT - CAR_WAIT) * CAR_SPEED))
      route.uFrom.value = driven
      placeCar(driven, smoother((e - CAR_IN) / 0.35))

      if (phase === 'search' && e >= FOUND_AT) {
        phase = 'found'
        callbacks.onPhase('found')
      }
    },
    resize(width: number, height: number): void {
      size.w = width
      size.h = height
      view.uViewport.value.set(width, height)
      frame()
      if (stage.reducedMotion) showStill()
    },
    dispose(): void {
      for (const item of owned) item.dispose()
    },
  }

  // Compile every program before the first frame, in parallel where the browser allows, so the
  // first frame does not stall on shader compilation.
  await stage.renderer.compileAsync(scene, camera)
  performance.mark('orbit:compiled')
  if (signal.aborted) {
    handle.dispose()
    stage.dispose()
    throw signal.reason
  }
  callbacks.onReady({ places: build.places, drop: build.drop, pickupName: build.pickupName })
  if (phase === 'search') callbacks.onPhase('search')
  stage.start(handle)
  performance.mark('orbit:started')

  return {
    startSearch() {
      if (phase !== 'choose') return
      phase = 'search'
      startPending = true
    },
    reset() {
      resetFrom = shownView
      resetAt = now
      phase = 'choose'
      searchOrigin = -1
      startPending = false
      placeCar(0, 0)
    },
    setInsets(next) {
      Object.assign(insets, next)
      frame()
      stage.redraw()
    },
    setStill(next) {
      still = next
      stage.redraw()
    },
    dispose() {
      stage.dispose()
    },
  }
}
